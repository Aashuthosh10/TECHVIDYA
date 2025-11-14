from datetime import datetime, timedelta
from django.utils import timezone
from django.db.models import Count, Q, Avg, Sum
from django.db.models.functions import Coalesce


class DealPredictionEngine:
    """Extract features from CRM data for deal prediction"""

    def __init__(self, deal):
        self.deal = deal

    def extract_features(self):
        """Extract all features for deal prediction"""
        features = {}

        # Deal age and progression
        features.update(self._get_deal_age_features())

        # Engagement metrics
        features.update(self._get_engagement_features())

        # Deal value features
        features.update(self._get_value_features())

        # Owner performance features
        features.update(self._get_owner_features())

        # Similar deals features
        features.update(self._get_similar_deals_features())

        return features

    def _get_deal_age_features(self):
        """Extract deal age and stage progression features"""
        if not self.deal.creation_date:
            return {
                'deal_age_days': 0,
                'stage_progression_speed': 0,
            }

        # Deal age in days
        deal_age_days = (timezone.now() - self.deal.creation_date).days

        # Stage progression speed (stages per day)
        # Parse stages_dates to count stages
        stages_count = 0
        if self.deal.stages_dates:
            stages_count = len(self.deal.stages_dates.strip().split('\n'))

        stage_progression_speed = stages_count / deal_age_days if deal_age_days > 0 else 0

        return {
            'deal_age_days': deal_age_days,
            'stage_progression_speed': stage_progression_speed,
        }

    def _get_engagement_features(self):
        """Extract engagement metrics"""
        from crm.models.crmemail import CrmEmail
        from ai.models import EmailInteraction

        # Count emails related to this deal
        emails = CrmEmail.objects.filter(deal=self.deal)
        email_count = emails.count()

        # Count email interactions
        interactions = EmailInteraction.objects.filter(email__in=emails)
        opened_count = interactions.filter(opened=True).count()
        clicked_count = interactions.filter(clicked=True).count()

        # Engagement score (0-1)
        engagement_score = 0
        if email_count > 0:
            engagement_score = (
                (opened_count / email_count * 0.5) +
                (clicked_count / email_count * 0.5)
            )

        # Days since last interaction
        last_email = emails.order_by('-creation_date').first()
        days_since_interaction = 999
        if last_email:
            days_since_interaction = (timezone.now() - last_email.creation_date).days

        return {
            'engagement_score': min(engagement_score, 1.0),
            'email_count': email_count,
            'days_since_interaction': days_since_interaction,
        }

    def _get_value_features(self):
        """Extract deal value features"""
        deal_value = float(self.deal.amount or 0)

        # Manual probability as a feature
        probability_manual = (self.deal.probability or 0) / 100.0

        return {
            'deal_value': deal_value,
            'probability_manual': probability_manual,
        }

    def _get_owner_features(self):
        """Extract owner performance features"""
        from crm.models.deal import Deal

        if not self.deal.owner:
            return {
                'owner_win_rate': 0,
                'owner_total_deals': 0,
            }

        # Get owner's historical deals
        owner_deals = Deal.objects.filter(owner=self.deal.owner)
        total_deals = owner_deals.count()

        # Calculate win rate
        won_deals = owner_deals.filter(
            closing_reason__isnull=False
        ).exclude(closing_reason__name__icontains='lost').count()

        lost_deals = owner_deals.filter(
            closing_reason__name__icontains='lost'
        ).count()

        closed_deals = won_deals + lost_deals
        owner_win_rate = (won_deals / closed_deals) if closed_deals > 0 else 0

        return {
            'owner_win_rate': owner_win_rate,
            'owner_total_deals': total_deals,
        }

    def _get_similar_deals_features(self):
        """Extract features from similar deals"""
        from crm.models.deal import Deal

        # Find similar deals (same stage, similar value range)
        similar_deals = Deal.objects.filter(
            stage=self.deal.stage,
            active=False,
            closing_reason__isnull=False
        )

        if self.deal.amount:
            # Filter by similar value range (±50%)
            value_min = self.deal.amount * 0.5
            value_max = self.deal.amount * 1.5
            similar_deals = similar_deals.filter(
                amount__gte=value_min,
                amount__lte=value_max
            )

        total_similar = similar_deals.count()
        won_similar = similar_deals.exclude(
            closing_reason__name__icontains='lost'
        ).count()

        similar_deals_win_rate = (won_similar / total_similar) if total_similar > 0 else 0

        # Number of decision makers (simplified - could be enhanced)
        # For now, we'll use a default value
        number_of_decision_makers = 1  # Default

        return {
            'similar_deals_win_rate': similar_deals_win_rate,
            'number_of_decision_makers': number_of_decision_makers,
        }


