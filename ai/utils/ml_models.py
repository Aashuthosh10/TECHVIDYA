import os
import joblib
import numpy as np
from pathlib import Path
from sklearn.ensemble import RandomForestClassifier, RandomForestRegressor
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler
from django.conf import settings
from django.utils import timezone


class LeadScoringModel:
    """ML model for lead scoring using Random Forest"""

    MODEL_VERSION = '1.0'
    MODEL_FILE = 'lead_scoring_model.pkl'
    SCALER_FILE = 'lead_scoring_scaler.pkl'

    def __init__(self):
        self.model = None
        self.scaler = None
        self.model_path = settings.AI_MODEL_STORAGE_PATH / self.MODEL_FILE
        self.scaler_path = settings.AI_MODEL_STORAGE_PATH / self.SCALER_FILE

    def train(self, X, y):
        """
        Train the lead scoring model
        X: feature matrix (numpy array or list of feature dicts)
        y: target labels (0 = not converted, 1 = converted)
        """
        # Convert feature dicts to array if needed
        if isinstance(X[0], dict):
            X = self._dicts_to_array(X)

        # Scale features
        self.scaler = StandardScaler()
        X_scaled = self.scaler.fit_transform(X)

        # Split data
        X_train, X_test, y_train, y_test = train_test_split(
            X_scaled, y, test_size=0.2, random_state=42
        )

        # Train Random Forest
        self.model = RandomForestClassifier(
            n_estimators=100,
            max_depth=10,
            random_state=42,
            n_jobs=-1
        )
        self.model.fit(X_train, y_train)

        # Save model and scaler
        self.save()

        # Return accuracy
        accuracy = self.model.score(X_test, y_test)
        return accuracy

    def predict(self, features):
        """
        Predict lead score (0-100)
        features: dict of features or numpy array
        """
        if self.model is None:
            self.load()

        if self.model is None:
            # Return default score if model not trained
            return 50

        # Convert dict to array if needed
        if isinstance(features, dict):
            features = self._dict_to_array(features)

        # Scale features
        if self.scaler:
            features = self.scaler.transform([features])[0]
        else:
            features = np.array([features])

        # Predict probability
        probability = self.model.predict_proba(features)[0][1]

        # Convert to score (0-100)
        score = int(probability * 100)
        return score

    def _dict_to_array(self, features_dict):
        """Convert feature dict to numpy array in consistent order"""
        feature_order = [
            'email_open_rate', 'email_click_rate', 'email_response_rate',
            'total_emails', 'sent_emails', 'received_emails',
            'days_since_last_email', 'total_deals', 'active_deals',
            'won_deals', 'lost_deals', 'win_rate',
            'total_deal_value', 'avg_deal_value', 'number_of_touchpoints',
            'days_since_last_contact', 'days_since_creation',
            'industry_count', 'has_company_name', 'has_website',
            'has_company_email', 'company_size_score',
            'lead_source_quality', 'lead_source_conversion_rate',
        ]

        return np.array([features_dict.get(key, 0) for key in feature_order])

    def _dicts_to_array(self, features_list):
        """Convert list of feature dicts to numpy array"""
        return np.array([self._dict_to_array(f) for f in features_list])

    def save(self):
        """Save model and scaler to disk"""
        if self.model:
            joblib.dump(self.model, self.model_path)
        if self.scaler:
            joblib.dump(self.scaler, self.scaler_path)

    def load(self):
        """Load model and scaler from disk"""
        if self.model_path.exists():
            self.model = joblib.load(self.model_path)
        if self.scaler_path.exists():
            self.scaler = joblib.load(self.scaler_path)

    def exists(self):
        """Check if trained model exists"""
        return self.model_path.exists()


class DealPredictionModel:
    """ML model for deal prediction"""

    MODEL_VERSION = '1.0'
    PROBABILITY_MODEL_FILE = 'deal_probability_model.pkl'
    VALUE_MODEL_FILE = 'deal_value_model.pkl'

    def __init__(self):
        self.probability_model = None
        self.value_model = None
        self.prob_model_path = settings.AI_MODEL_STORAGE_PATH / self.PROBABILITY_MODEL_FILE
        self.value_model_path = settings.AI_MODEL_STORAGE_PATH / self.VALUE_MODEL_FILE

    def train_probability(self, X, y):
        """Train model to predict win/loss probability"""
        # Convert feature dicts to array if needed
        if isinstance(X[0], dict):
            X = self._dicts_to_array(X)

        X_train, X_test, y_train, y_test = train_test_split(
            X, y, test_size=0.2, random_state=42
        )

        self.probability_model = RandomForestClassifier(
            n_estimators=100,
            max_depth=10,
            random_state=42
        )
        self.probability_model.fit(X_train, y_train)

        joblib.dump(self.probability_model, self.prob_model_path)
        return self.probability_model.score(X_test, y_test)

    def train_value(self, X, y):
        """Train model to predict deal value"""
        if isinstance(X[0], dict):
            X = self._dicts_to_array(X)

        X_train, X_test, y_train, y_test = train_test_split(
            X, y, test_size=0.2, random_state=42
        )

        self.value_model = RandomForestRegressor(
            n_estimators=100,
            max_depth=10,
            random_state=42
        )
        self.value_model.fit(X_train, y_train)

        joblib.dump(self.value_model, self.value_model_path)
        return self.value_model.score(X_test, y_test)

    def predict_probability(self, features):
        """Predict probability to close (0.0-1.0)"""
        if self.probability_model is None:
            if self.prob_model_path.exists():
                self.probability_model = joblib.load(self.prob_model_path)
            else:
                return 0.5  # Default

        if isinstance(features, dict):
            features = self._dict_to_array(features)

        probability = self.probability_model.predict_proba([features])[0][1]
        return float(probability)

    def predict_value(self, features):
        """Predict final deal value"""
        if self.value_model is None:
            if self.value_model_path.exists():
                self.value_model = joblib.load(self.value_model_path)
            else:
                return None

        if isinstance(features, dict):
            features = self._dict_to_array(features)

        value = self.value_model.predict([features])[0]
        return float(value)

    def _dict_to_array(self, features_dict):
        """Convert feature dict to numpy array"""
        feature_order = [
            'deal_age_days', 'stage_progression_speed', 'engagement_score',
            'deal_value', 'owner_win_rate', 'similar_deals_win_rate',
            'probability_manual', 'number_of_decision_makers',
        ]
        return np.array([features_dict.get(key, 0) for key in feature_order])

    def _dicts_to_array(self, features_list):
        """Convert list of feature dicts to numpy array"""
        return np.array([self._dict_to_array(f) for f in features_list])


