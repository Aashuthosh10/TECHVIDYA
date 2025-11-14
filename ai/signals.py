from django.db.models.signals import post_save, post_delete
from django.dispatch import receiver
from django.conf import settings

from ai.services.lead_scoring_service import LeadScoringService
from ai.services.deal_prediction_service import DealPredictionService
from ai.services.task_priority_service import TaskPriorityService


@receiver(post_save, sender='crm.Lead')
def update_lead_score(sender, instance, created, **kwargs):
    """Recalculate lead score when lead is saved"""
    if not settings.AI_FEATURES.get('lead_scoring_enabled', True):
        return
    
    # Skip if disqualified
    if instance.disqualified:
        return
    
    try:
        service = LeadScoringService()
        service.calculate_score(instance, use_model=True)
    except Exception:
        # Silently fail to avoid breaking save operations
        pass


@receiver(post_save, sender='crm.Deal')
def update_deal_prediction(sender, instance, created, **kwargs):
    """Recalculate deal prediction when deal is saved"""
    if not settings.AI_FEATURES.get('sales_prediction_enabled', True):
        return
    
    # Only predict for active deals
    if not instance.active or instance.closing_date:
        return
    
    try:
        service = DealPredictionService()
        service.predict(instance)
    except Exception:
        # Silently fail to avoid breaking save operations
        pass


@receiver(post_save, sender='tasks.Task')
def update_task_priority(sender, instance, created, **kwargs):
    """Recalculate task priority when task is saved"""
    if not settings.AI_FEATURES.get('task_prioritization_enabled', True):
        return
    
    # Only prioritize active tasks
    if not instance.active:
        return
    
    try:
        service = TaskPriorityService()
        service.calculate_priority(instance)
    except Exception:
        # Silently fail to avoid breaking save operations
        pass


@receiver(post_save, sender='crm.CrmEmail')
def track_email_interaction(sender, instance, created, **kwargs):
    """Track email interactions for engagement metrics"""
    if not settings.AI_FEATURES.get('lead_scoring_enabled', True):
        return
    
    # This is a placeholder - actual email tracking would require
    # integration with email service providers or webhook endpoints
    # For now, we'll just ensure the EmailInteraction model exists
    pass


