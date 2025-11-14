from django.db import models
from django.utils.translation import gettext_lazy as _
from django.contrib.contenttypes.fields import GenericForeignKey
from django.contrib.contenttypes.models import ContentType
from django.conf import settings


class LeadScore(models.Model):
    """Store calculated lead scores"""
    lead = models.OneToOneField(
        'crm.Lead',
        on_delete=models.CASCADE,
        related_name='ai_score',
        verbose_name=_("Lead")
    )
    score = models.IntegerField(
        default=0,
        verbose_name=_("Score"),
        help_text=_("Lead score from 0-100")
    )
    features = models.JSONField(
        default=dict,
        blank=True,
        verbose_name=_("Features"),
        help_text=_("Features used to calculate the score")
    )
    calculated_at = models.DateTimeField(
        auto_now=True,
        verbose_name=_("Calculated at")
    )
    model_version = models.CharField(
        max_length=50,
        default='1.0',
        verbose_name=_("Model Version")
    )

    class Meta:
        verbose_name = _("Lead Score")
        verbose_name_plural = _("Lead Scores")
        ordering = ['-score', '-calculated_at']

    def __str__(self):
        return f"{self.lead} - Score: {self.score}"

    @property
    def score_category(self):
        """Return score category: hot, warm, cold"""
        if self.score >= 70:
            return 'hot'
        elif self.score >= 40:
            return 'warm'
        else:
            return 'cold'


class DealPrediction(models.Model):
    """Store deal predictions"""
    deal = models.OneToOneField(
        'crm.Deal',
        on_delete=models.CASCADE,
        related_name='ai_prediction',
        verbose_name=_("Deal")
    )
    probability = models.FloatField(
        default=0.0,
        verbose_name=_("Probability"),
        help_text=_("Predicted probability to close (0.0-1.0)")
    )
    predicted_close_date = models.DateField(
        null=True,
        blank=True,
        verbose_name=_("Predicted Close Date")
    )
    predicted_value = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        null=True,
        blank=True,
        verbose_name=_("Predicted Value")
    )
    confidence = models.FloatField(
        default=0.0,
        verbose_name=_("Confidence"),
        help_text=_("Model confidence in prediction (0.0-1.0)")
    )
    calculated_at = models.DateTimeField(
        auto_now=True,
        verbose_name=_("Calculated at")
    )
    model_version = models.CharField(
        max_length=50,
        default='1.0',
        verbose_name=_("Model Version")
    )

    class Meta:
        verbose_name = _("Deal Prediction")
        verbose_name_plural = _("Deal Predictions")
        ordering = ['-probability', '-calculated_at']

    def __str__(self):
        return f"{self.deal} - {self.probability:.0%}"


class EmailInteraction(models.Model):
    """Track email engagement metrics"""
    email = models.ForeignKey(
        'crm.CrmEmail',
        on_delete=models.CASCADE,
        related_name='interactions',
        verbose_name=_("Email")
    )
    opened = models.BooleanField(
        default=False,
        verbose_name=_("Opened")
    )
    clicked = models.BooleanField(
        default=False,
        verbose_name=_("Clicked")
    )
    opened_at = models.DateTimeField(
        null=True,
        blank=True,
        verbose_name=_("Opened At")
    )
    clicked_at = models.DateTimeField(
        null=True,
        blank=True,
        verbose_name=_("Clicked At")
    )
    created_at = models.DateTimeField(
        auto_now_add=True,
        verbose_name=_("Created At")
    )

    class Meta:
        verbose_name = _("Email Interaction")
        verbose_name_plural = _("Email Interactions")
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.email.subject} - Opened: {self.opened}, Clicked: {self.clicked}"


class AIGeneratedEmail(models.Model):
    """Store AI-generated email drafts"""
    EMAIL_TYPES = [
        ('follow_up', _('Follow Up')),
        ('proposal', _('Proposal')),
        ('cold_outreach', _('Cold Outreach')),
        ('meeting_request', _('Meeting Request')),
    ]

    # Generic foreign key to support Lead, Deal, Contact, Company
    content_type = models.ForeignKey(
        ContentType,
        on_delete=models.CASCADE,
        limit_choices_to={'model__in': ['lead', 'deal', 'contact', 'company']}
    )
    object_id = models.PositiveIntegerField()
    content_object = GenericForeignKey('content_type', 'object_id')

    email_type = models.CharField(
        max_length=20,
        choices=EMAIL_TYPES,
        verbose_name=_("Email Type")
    )
    context = models.JSONField(
        default=dict,
        blank=True,
        verbose_name=_("Context"),
        help_text=_("Context data used for generation")
    )
    subject = models.CharField(
        max_length=500,
        blank=True,
        verbose_name=_("Subject")
    )
    generated_content = models.TextField(
        verbose_name=_("Generated Content")
    )
    provider_used = models.CharField(
        max_length=50,
        verbose_name=_("AI Provider Used")
    )
    created_at = models.DateTimeField(
        auto_now_add=True,
        verbose_name=_("Created At")
    )
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        verbose_name=_("Created By")
    )

    class Meta:
        verbose_name = _("AI Generated Email")
        verbose_name_plural = _("AI Generated Emails")
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.get_email_type_display()} - {self.subject}"


class TaskPriority(models.Model):
    """Store AI-calculated task priorities"""
    task = models.OneToOneField(
        'tasks.Task',
        on_delete=models.CASCADE,
        related_name='ai_priority',
        verbose_name=_("Task")
    )
    priority_score = models.FloatField(
        default=0.0,
        verbose_name=_("Priority Score"),
        help_text=_("Overall priority score (0.0-1.0)")
    )
    urgency_score = models.FloatField(
        default=0.0,
        verbose_name=_("Urgency Score"),
        help_text=_("Urgency based on deadline (0.0-1.0)")
    )
    value_score = models.FloatField(
        default=0.0,
        verbose_name=_("Value Score"),
        help_text=_("Value based on related deal/lead (0.0-1.0)")
    )
    calculated_at = models.DateTimeField(
        auto_now=True,
        verbose_name=_("Calculated At")
    )

    class Meta:
        verbose_name = _("Task Priority")
        verbose_name_plural = _("Task Priorities")
        ordering = ['-priority_score', '-calculated_at']

    def __str__(self):
        return f"{self.task} - Priority: {self.priority_score:.2f}"


