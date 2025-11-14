from django.conf import settings
from django.utils import timezone
from ai.models import LeadScore
from ai.utils.lead_scoring import LeadScoringEngine
from ai.utils.ml_models import LeadScoringModel


class LeadScoringService:
    """Service for calculating and managing lead scores"""

    def __init__(self):
        self.model = LeadScoringModel()

    def calculate_score(self, lead, use_model=True):
        """
        Calculate lead score
        use_model: If True, use ML model. If False, use rule-based scoring
        """
        # Extract features
        engine = LeadScoringEngine(lead)
        features = engine.extract_features()

        if use_model and self.model.exists():
            # Use ML model
            self.model.load()
            score = self.model.predict(features)
        else:
            # Use rule-based scoring as fallback
            score = self._rule_based_score(features)

        # Save or update LeadScore
        lead_score, created = LeadScore.objects.update_or_create(
            lead=lead,
            defaults={
                'score': score,
                'features': features,
                'model_version': self.model.MODEL_VERSION,
                'calculated_at': timezone.now(),
            }
        )

        return lead_score

    def _rule_based_score(self, features):
        """
        Rule-based scoring as fallback when ML model is not available
        Score ranges from 0-100
        """
        score = 50  # Base score

        # Email engagement (0-25 points)
        email_score = (
            (features.get('email_open_rate', 0) / 100 * 10) +
            (features.get('email_click_rate', 0) / 100 * 10) +
            (features.get('email_response_rate', 0) / 100 * 5)
        )
        score += min(email_score, 25)

        # Deal history (0-30 points)
        win_rate = features.get('win_rate', 0)
        total_deals = features.get('total_deals', 0)
        deal_score = (win_rate / 100 * 20) + min(total_deals * 2, 10)
        score += min(deal_score, 30)

        # Interaction frequency (0-20 points)
        touchpoints = features.get('number_of_touchpoints', 0)
        days_since_contact = features.get('days_since_last_contact', 999)
        interaction_score = min(touchpoints * 2, 10)
        if days_since_contact < 7:
            interaction_score += 10
        elif days_since_contact < 30:
            interaction_score += 5
        score += min(interaction_score, 20)

        # Company data (0-15 points)
        company_score = (
            features.get('has_company_name', 0) * 3 +
            features.get('has_website', 0) * 5 +
            features.get('has_company_email', 0) * 3 +
            features.get('industry_count', 0) * 1
        )
        score += min(company_score, 15)

        # Lead source quality (0-10 points)
        source_quality = features.get('lead_source_quality', 0)
        score += source_quality * 10

        # Penalties
        if days_since_contact > 90:
            score -= 20  # Penalty for no recent contact
        if features.get('disqualified', False):
            score = 0  # Disqualified leads get 0

        return max(0, min(100, int(score)))

    def batch_calculate_scores(self, leads=None):
        """Calculate scores for multiple leads"""
        from crm.models.lead import Lead

        if leads is None:
            leads = Lead.objects.filter(disqualified=False)

        results = []
        for lead in leads:
            try:
                score_obj = self.calculate_score(lead)
                results.append({
                    'lead': lead,
                    'score': score_obj.score,
                    'success': True
                })
            except Exception as e:
                results.append({
                    'lead': lead,
                    'score': None,
                    'success': False,
                    'error': str(e)
                })

        return results

    def train_model(self, min_samples=50):
        """
        Train the ML model using historical data
        min_samples: Minimum number of samples needed to train
        """
        from crm.models.lead import Lead
        from crm.models.deal import Deal

        # Get leads that have been converted (have won deals)
        converted_lead_ids = Deal.objects.filter(
            closing_reason__isnull=False
        ).exclude(
            closing_reason__name__icontains='lost'
        ).values_list('lead_id', flat=True).distinct()

        converted_leads = Lead.objects.filter(id__in=converted_lead_ids)
        non_converted_leads = Lead.objects.exclude(id__in=converted_lead_ids).exclude(disqualified=True)

        # Need at least min_samples of each class
        if converted_leads.count() < min_samples or non_converted_leads.count() < min_samples:
            return False, "Not enough training data"

        # Sample equal numbers from each class
        sample_size = min(converted_leads.count(), non_converted_leads.count(), 1000)
        converted_sample = converted_leads[:sample_size]
        non_converted_sample = non_converted_leads[:sample_size]

        # Extract features
        X = []
        y = []

        engine = LeadScoringEngine(None)
        for lead in list(converted_sample) + list(non_converted_sample):
            engine.lead = lead
            features = engine.extract_features()
            X.append(features)
            y.append(1 if lead in converted_sample else 0)

        # Train model
        accuracy = self.model.train(X, y)
        return True, f"Model trained with accuracy: {accuracy:.2%}"


