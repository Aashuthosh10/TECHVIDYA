from django.utils import timezone
from ai.models import TaskPriority
from ai.utils.task_prioritization import TaskPrioritizationEngine


class TaskPriorityService:
    """Service for calculating task priorities"""

    def calculate_priority(self, task):
        """Calculate priority scores for a task"""
        # Extract features
        engine = TaskPrioritizationEngine(task)
        features = engine.extract_features()

        # Calculate urgency score (0.0-1.0)
        urgency_score = self._calculate_urgency(features)

        # Calculate value score (0.0-1.0)
        value_score = self._calculate_value(features)

        # Calculate overall priority score (weighted combination)
        priority_score = (urgency_score * 0.6) + (value_score * 0.4)

        # Save or update priority
        task_priority, created = TaskPriority.objects.update_or_create(
            task=task,
            defaults={
                'priority_score': priority_score,
                'urgency_score': urgency_score,
                'value_score': value_score,
                'calculated_at': timezone.now(),
            }
        )

        return task_priority

    def _calculate_urgency(self, features):
        """Calculate urgency score based on due date and dependencies"""
        urgency = 0.0

        # Due date urgency
        days_until_due = features.get('days_until_due', 999)
        is_overdue = features.get('is_overdue', 0)
        is_due_soon = features.get('is_due_soon', 0)

        if is_overdue:
            urgency = 1.0  # Maximum urgency for overdue
        elif is_due_soon:
            urgency = 0.8  # High urgency for due soon
        elif days_until_due <= 7:
            urgency = 0.6  # Medium-high urgency
        elif days_until_due <= 14:
            urgency = 0.4  # Medium urgency
        elif days_until_due <= 30:
            urgency = 0.2  # Low urgency
        else:
            urgency = 0.1  # Very low urgency

        # Boost if blocks main task
        if features.get('blocks_main_task', 0):
            urgency = min(1.0, urgency + 0.2)

        # Boost if has reminders
        if features.get('has_reminders', 0):
            urgency = min(1.0, urgency + 0.1)

        return min(1.0, urgency)

    def _calculate_value(self, features):
        """Calculate value score based on related deal/lead"""
        value = 0.0

        # Deal value contribution
        deal_value = features.get('related_deal_value', 0)
        if deal_value > 0:
            # Normalize deal value (assuming max deal value of 1M)
            normalized_deal_value = min(deal_value / 1000000, 1.0)
            value += normalized_deal_value * 0.6

        # Lead score contribution
        lead_score = features.get('related_lead_score', 0)
        if lead_score > 0:
            # Normalize lead score (0-100 to 0-1)
            normalized_lead_score = lead_score / 100.0
            value += normalized_lead_score * 0.4

        # Boost for important tasks
        if features.get('is_important', 0):
            value = min(1.0, value + 0.2)

        # Boost for active tasks
        if features.get('is_active', 1):
            value = min(1.0, value + 0.1)

        return min(1.0, value)

    def batch_calculate_priorities(self, tasks=None):
        """Calculate priorities for multiple tasks"""
        from tasks.models.task import Task

        if tasks is None:
            tasks = Task.objects.filter(active=True)

        results = []
        for task in tasks:
            try:
                priority = self.calculate_priority(task)
                results.append({
                    'task': task,
                    'priority_score': priority.priority_score,
                    'success': True
                })
            except Exception as e:
                results.append({
                    'task': task,
                    'priority_score': None,
                    'success': False,
                    'error': str(e)
                })

        return results

    def get_prioritized_tasks(self, user=None, limit=10):
        """Get tasks sorted by AI priority"""
        from tasks.models.task import Task
        from django.db.models import F

        tasks = Task.objects.filter(active=True)
        if user:
            tasks = tasks.filter(owner=user)

        # Join with TaskPriority and sort
        tasks = tasks.select_related('ai_priority').order_by(
            '-ai_priority__priority_score',
            'next_step_date'
        )[:limit]

        return tasks


