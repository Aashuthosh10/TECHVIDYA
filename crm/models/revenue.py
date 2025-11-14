"""
Revenue Model for CRM
Tracks daily/monthly revenue for analytics
"""

from django.db import models
from django.utils.translation import gettext_lazy as _
from django.urls import reverse


class Revenue(models.Model):
    """
    Daily/Monthly revenue tracking
    """
    class Meta:
        verbose_name = _("Revenue")
        verbose_name_plural = _("Revenue")
        ordering = ['-date']
        unique_together = [['date']]
        indexes = [
            models.Index(fields=['-date']),
        ]
    
    date = models.DateField(
        unique=True,
        verbose_name=_("Date")
    )
    amount = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        default=0,
        verbose_name=_("Amount")
    )
    deals_closed = models.IntegerField(
        default=0,
        verbose_name=_("Deals Closed")
    )
    
    # Additional tracking
    total_deals = models.IntegerField(
        default=0,
        verbose_name=_("Total Deals")
    )
    won_deals = models.IntegerField(
        default=0,
        verbose_name=_("Won Deals")
    )
    lost_deals = models.IntegerField(
        default=0,
        verbose_name=_("Lost Deals")
    )
    
    def __str__(self):
        return f"{self.date}: ${self.amount}"
    
    def get_absolute_url(self):
        return reverse('revenue_detail', args=[self.id])
    
    @property
    def conversion_rate(self):
        """Calculate conversion rate"""
        if self.total_deals > 0:
            return (self.won_deals / self.total_deals) * 100
        return 0

