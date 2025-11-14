from datetime import datetime, timedelta
from django.utils import timezone
from django.db.models import Count, Q


class TaskPrioritizationEngine:
    """Extract features from task data for prioritization"""

    def __init__(self, task):
        self.task = task

    def extract_features(self):
        """Extract all features for task prioritization"""
        features = {}

        # Due date features
        features.update(self._get_due_date_features())

        # Related deal/lead features
        features.update(self._get_related_value_features())

        # Task dependencies
        features.update(self._get_dependency_features())

        # Owner workload
        features.update(self._get_workload_features())

        # Task type/importance
        features.update(self._get_task_type_features())

        return features

    def _get_due_date_features(self):
        """Extract due date related features"""
        if not self.task.next_step_date:
            return {
                'days_until_due': 999,
                'is_overdue': 0,
                'is_due_soon': 0,
            }

        today = timezone.now().date()
        days_until_due = (self.task.next_step_date - today).days
        is_overdue = 1 if days_until_due < 0 else 0
        is_due_soon = 1 if 0 <= days_until_due <= 3 else 0

        return {
            'days_until_due': days_until_due,
            'is_overdue': is_overdue,
            'is_due_soon': is_due_soon,
        }

    def _get_related_value_features(self):
        """Extract value from related deal or lead"""
        deal_value = 0
        lead_score = 0

        # Check if task is related to a deal
        # Tasks can be related to deals through various relationships
        # This is simplified - in real implementation, check task relationships
        if hasattr(self.task, 'deal'):
            deal = getattr(self.task, 'deal', None)
            if deal and deal.amount:
                deal_value = float(deal.amount)

        # Check if task is related to a lead
        if hasattr(self.task, 'lead'):
            lead = getattr(self.task, 'lead', None)
            if lead:
                try:
                    lead_score = lead.ai_score.score if lead.ai_score else 0
                except:
                    lead_score = 0

        # Also check through project relationships
        if self.task.project:
            # Projects might be related to deals/leads
            # This is simplified
            pass

        return {
            'related_deal_value': deal_value,
            'related_lead_score': lead_score,
        }

    def _get_dependency_features(self):
        """Extract task dependency features"""
        # Check if this is a subtask
        is_subtask = 1 if self.task.task else 0

        # Count subtasks
        subtask_count = 0
        if self.task.id:
            from tasks.models.task import Task
            subtask_count = Task.objects.filter(task=self.task).count()

        # Check if main task is blocked by this
        blocks_main = 0
        if is_subtask and self.task.task:
            # If main task has other active subtasks, this might block it
            from tasks.models.task import Task
            other_active_subtasks = Task.objects.filter(
                task=self.task.task,
                active=True
            ).exclude(id=self.task.id).count()
            if other_active_subtasks == 0:
                blocks_main = 1

        return {
            'is_subtask': is_subtask,
            'subtask_count': subtask_count,
            'blocks_main_task': blocks_main,
        }

    def _get_workload_features(self):
        """Extract owner workload features"""
        if not self.task.owner:
            return {
                'owner_task_count': 0,
                'owner_urgent_tasks': 0,
            }

        from tasks.models.task import Task
        today = timezone.now().date()

        # Count owner's active tasks
        owner_tasks = Task.objects.filter(
            owner=self.task.owner,
            active=True
        )
        owner_task_count = owner_tasks.count()

        # Count owner's urgent tasks (due soon or overdue)
        owner_urgent_tasks = owner_tasks.filter(
            Q(next_step_date__lte=today + timedelta(days=3)) |
            Q(next_step_date__lt=today)
        ).exclude(id=self.task.id).count()

        return {
            'owner_task_count': owner_task_count,
            'owner_urgent_tasks': owner_urgent_tasks,
        }

    def _get_task_type_features(self):
        """Extract task type and importance features"""
        # Check if task is important
        is_important = 1 if getattr(self.task, 'important', False) else 0

        # Check task stage (active tasks are more urgent)
        is_active = 1 if getattr(self.task, 'active', True) else 0

        # Check if task has reminders
        has_reminders = 0
        if hasattr(self.task, 'reminders'):
            has_reminders = 1 if self.task.reminders.exists() else 0

        return {
            'is_important': is_important,
            'is_active': is_active,
            'has_reminders': has_reminders,
        }


