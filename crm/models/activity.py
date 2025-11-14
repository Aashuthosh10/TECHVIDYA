"""
Activity Model for CRM
Tracks all activities related to customers, deals, and interactions
"""

from django.db import models
from django.contrib.auth.models import User
from django.utils import timezone
from django.utils.translation import gettext_lazy as _
from django.urls import reverse

from common.models import Base1


class Activity(Base1):
    """
    Activity model to track all CRM activities
    """
    ACTIVITY_TYPES = [
        ('email', _('Email')),
        ('call', _('Phone Call')),
        ('meeting', _('Meeting')),
        ('note', _('Note')),
        ('task', _('Task')),
        ('deal_created', _('Deal Created')),
        ('deal_updated', _('Deal Updated')),
        ('customer_created', _('Customer Created')),
        ('customer_updated', _('Customer Updated')),
        ('company_created', _('Company Created')),
        ('company_updated', _('Company Updated')),
        ('contact_created', _('Contact Created')),
        ('contact_updated', _('Contact Updated')),
    ]
    
    class Meta:
        verbose_name = _("Activity")
        verbose_name_plural = _("Activities")
        ordering = ['-creation_date']
        indexes = [
            models.Index(fields=['customer', '-creation_date']),
            models.Index(fields=['deal', '-creation_date']),
            models.Index(fields=['user', '-creation_date']),
            models.Index(fields=['activity_type', '-creation_date']),
        ]
    
    activity_type = models.CharField(
        max_length=20,
        choices=ACTIVITY_TYPES,
        verbose_name=_("Activity Type")
    )
    title = models.CharField(
        max_length=200,
        verbose_name=_("Title")
    )
    description = models.TextField(
        blank=True,
        default='',
        verbose_name=_("Description")
    )
    
    # Relationships
    customer = models.ForeignKey(
        'Contact',
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name='activities',
        verbose_name=_("Customer/Contact")
    )
    company = models.ForeignKey(
        'Company',
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name='activities',
        verbose_name=_("Company")
    )
    deal = models.ForeignKey(
        'Deal',
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name='activities',
        verbose_name=_("Deal")
    )
    user = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='activities',
        verbose_name=_("User")
    )
    
    # Dates
    activity_date = models.DateTimeField(
        default=timezone.now,
        verbose_name=_("Activity Date")
    )
    
    def __str__(self):
        return f"{self.get_activity_type_display()}: {self.title}"
    
    def get_absolute_url(self):
        return reverse('activity_detail', args=[self.id])
    
    @property
    def icon(self):
        """Return emoji icon based on activity type"""
        icons = {
            'email': '📧',
            'call': '📞',
            'meeting': '📅',
            'note': '📝',
            'task': '✅',
            'deal_created': '💼',
            'deal_updated': '💼',
            'customer_created': '👤',
            'customer_updated': '👤',
            'company_created': '🏢',
            'company_updated': '🏢',
            'contact_created': '👥',
            'contact_updated': '👥',
        }
        return icons.get(self.activity_type, '📌')

