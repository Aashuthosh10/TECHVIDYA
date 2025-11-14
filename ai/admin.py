from django.contrib import admin
from django.utils.translation import gettext_lazy as _
from .models import LeadScore, DealPrediction, EmailInteraction, AIGeneratedEmail, TaskPriority


@admin.register(LeadScore)
class LeadScoreAdmin(admin.ModelAdmin):
    list_display = ['lead', 'score', 'score_category', 'calculated_at', 'model_version']
    list_filter = ['model_version', 'calculated_at']
    search_fields = ['lead__first_name', 'lead__last_name', 'lead__company_name']
    readonly_fields = ['calculated_at', 'model_version', 'score_category']
    ordering = ['-score']


@admin.register(DealPrediction)
class DealPredictionAdmin(admin.ModelAdmin):
    list_display = ['deal', 'probability', 'predicted_close_date', 'predicted_value', 'confidence', 'calculated_at']
    list_filter = ['calculated_at', 'model_version']
    search_fields = ['deal__name']
    readonly_fields = ['calculated_at', 'model_version']
    ordering = ['-probability']


@admin.register(EmailInteraction)
class EmailInteractionAdmin(admin.ModelAdmin):
    list_display = ['email', 'opened', 'clicked', 'opened_at', 'clicked_at', 'created_at']
    list_filter = ['opened', 'clicked', 'created_at']
    search_fields = ['email__subject']
    readonly_fields = ['created_at']
    ordering = ['-created_at']


@admin.register(AIGeneratedEmail)
class AIGeneratedEmailAdmin(admin.ModelAdmin):
    list_display = ['subject', 'email_type', 'content_object', 'provider_used', 'created_by', 'created_at']
    list_filter = ['email_type', 'provider_used', 'created_at']
    search_fields = ['subject', 'generated_content']
    readonly_fields = ['created_at', 'created_by']
    ordering = ['-created_at']


@admin.register(TaskPriority)
class TaskPriorityAdmin(admin.ModelAdmin):
    list_display = ['task', 'priority_score', 'urgency_score', 'value_score', 'calculated_at']
    list_filter = ['calculated_at']
    search_fields = ['task__name']
    readonly_fields = ['calculated_at']
    ordering = ['-priority_score']

