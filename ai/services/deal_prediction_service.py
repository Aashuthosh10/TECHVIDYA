from datetime import timedelta
from django.utils import timezone
from django.conf import settings
from ai.models import DealPrediction
from ai.utils.deal_prediction import DealPredictionEngine
from ai.utils.ml_models import DealPredictionModel


class DealPredictionService:
    """Service for predicting deal outcomes"""

    def __init__(self):
        self.model = DealPredictionModel()

    def predict(self, deal):
        """Predict deal outcome: probability, close date, value"""
        # Extract features
        engine = DealPredictionEngine(deal)
        features = engine.extract_features()

        # Predict probability
        if self.model.prob_model_path.exists():
            self.model.probability_model = None  # Force reload
            probability = self.model.predict_probability(features)
        else:
            # Fallback to rule-based
            probability = self._rule_based_probability(features)

        # Predict value
        predicted_value = None
        if self.model.value_model_path.exists() and deal.amount:
            self.model.value_model = None  # Force reload
            predicted_value = self.model.predict_value(features)

        # Predict close date (simplified - based on deal age and stage)
        predicted_close_date = self._predict_close_date(deal, features, probability)

        # Calculate confidence (simplified)
        confidence = self._calculate_confidence(features, probability)

        # Save or update prediction
        prediction, created = DealPrediction.objects.update_or_create(
            deal=deal,
            defaults={
                'probability': probability,
                'predicted_close_date': predicted_close_date,
                'predicted_value': predicted_value,
                'confidence': confidence,
                'model_version': self.model.MODEL_VERSION,
                'calculated_at': timezone.now(),
            }
        )

        return prediction

    def _rule_based_probability(self, features):
        """Rule-based probability as fallback"""
        probability = 0.5  # Base probability

        # Manual probability is a strong indicator
        manual_prob = features.get('probability_manual', 0.5)
        probability = (probability * 0.3) + (manual_prob * 0.7)

        # Owner win rate
        owner_win_rate = features.get('owner_win_rate', 0.5)
        probability = (probability * 0.7) + (owner_win_rate * 0.3)

        # Engagement score
        engagement = features.get('engagement_score', 0)
        probability += engagement * 0.1

        # Similar deals win rate
        similar_win_rate = features.get('similar_deals_win_rate', 0.5)
        probability = (probability * 0.8) + (similar_win_rate * 0.2)

        # Penalties
        days_since_interaction = features.get('days_since_interaction', 0)
        if days_since_interaction > 30:
            probability -= 0.2  # Penalty for no recent interaction

        return max(0.0, min(1.0, probability))

    def _predict_close_date(self, deal, features, probability):
        """Predict when deal will close"""
        if not deal.creation_date:
            return None

        deal_age_days = features.get('deal_age_days', 0)

        # Average sales cycle (simplified - could use historical data)
        avg_sales_cycle_days = 90

        # Adjust based on probability and current progress
        if probability > 0.7:
            # High probability - likely to close soon
            remaining_days = max(7, avg_sales_cycle_days - deal_age_days)
        elif probability > 0.4:
            # Medium probability
            remaining_days = avg_sales_cycle_days - deal_age_days
        else:
            # Low probability - longer cycle
            remaining_days = (avg_sales_cycle_days * 1.5) - deal_age_days

        # Use next_step_date if available and reasonable
        if deal.next_step_date:
            days_to_next_step = (deal.next_step_date - timezone.now().date()).days
            if 0 <= days_to_next_step <= 90:
                remaining_days = days_to_next_step + 14  # Add buffer

        predicted_date = timezone.now().date() + timedelta(days=int(remaining_days))
        return predicted_date

    def _calculate_confidence(self, features, probability):
        """Calculate confidence in prediction (0.0-1.0)"""
        confidence = 0.5  # Base confidence

        # More data = higher confidence
        email_count = features.get('email_count', 0)
        if email_count > 5:
            confidence += 0.2
        elif email_count > 2:
            confidence += 0.1

        # Owner history
        owner_total_deals = features.get('owner_total_deals', 0)
        if owner_total_deals > 10:
            confidence += 0.2
        elif owner_total_deals > 5:
            confidence += 0.1

        # Similar deals data
        similar_win_rate = features.get('similar_deals_win_rate', 0)
        if similar_win_rate > 0:
            confidence += 0.1

        # Extreme probabilities are less confident
        if probability < 0.2 or probability > 0.8:
            confidence -= 0.1

        return max(0.0, min(1.0, confidence))

    def batch_predict(self, deals=None):
        """Predict outcomes for multiple deals"""
        from crm.models.deal import Deal

        if deals is None:
            deals = Deal.objects.filter(active=True, closing_date__isnull=True)

        results = []
        for deal in deals:
            try:
                prediction = self.predict(deal)
                results.append({
                    'deal': deal,
                    'probability': prediction.probability,
                    'success': True
                })
            except Exception as e:
                results.append({
                    'deal': deal,
                    'probability': None,
                    'success': False,
                    'error': str(e)
                })

        return results


