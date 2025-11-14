"""
Threat Detection System for CRM
Analyzes leads for potential risks and relationship health
"""

from datetime import timedelta
from django.utils import timezone
from django.db.models import Count, Avg, Q


class ThreatDetector:
    """
    Detects threats in customer relationships
    """
    
    @staticmethod
    def analyze_lead(lead):
        """
        Analyze a lead for threat indicators
        Returns: dict with threat_level and reasons
        """
        threats = []
        threat_score = 0
        
        # 1. No contact in long time
        if hasattr(lead, 'last_contact') and lead.last_contact:
            days_since_contact = (timezone.now().date() - lead.last_contact).days
            if days_since_contact > 30:
                threats.append(f"No contact in {days_since_contact} days")
                threat_score += 30
        else:
            if hasattr(lead, 'creation_date'):
                days_since_created = (timezone.now().date() - lead.creation_date.date()).days
                if days_since_created > 7:
                    threats.append("Never contacted")
                    threat_score += 50
        
        # 2. Low engagement score (if AI scoring exists)
        if hasattr(lead, 'score') and lead.score:
            if lead.score < 30:
                threats.append(f"Low engagement score ({lead.score})")
                threat_score += 20
        
        # 3. Check if disqualified
        if hasattr(lead, 'disqualified') and lead.disqualified:
            threats.append("Lead disqualified")
            threat_score += 40
        
        # 4. No company information
        if hasattr(lead, 'company_name') and not lead.company_name:
            if hasattr(lead, 'company') and not lead.company:
                threats.append("Missing company information")
                threat_score += 15
        
        # 5. No email or phone
        if hasattr(lead, 'email') and not lead.email:
            if hasattr(lead, 'phone') and not lead.phone:
                threats.append("No contact information")
                threat_score += 25
        
        # Determine threat level
        if threat_score >= 70:
            threat_level = 'high'
        elif threat_score >= 40:
            threat_level = 'medium'
        else:
            threat_level = 'low'
        
        return {
            'threat_level': threat_level,
            'threat_score': threat_score,
            'threats': threats,
            'recommendations': ThreatDetector.get_recommendations(threat_level, threats)
        }
    
    @staticmethod
    def get_recommendations(threat_level, threats):
        """
        Get action recommendations based on threats
        """
        recommendations = []
        
        if threat_level == 'high':
            recommendations.append("🚨 URGENT: Schedule call with decision maker immediately")
            recommendations.append("📧 Send personalized re-engagement email")
            recommendations.append("🎁 Consider special offer or incentive")
        
        if any('Never contacted' in str(t) or 'No contact' in str(t) for t in threats):
            recommendations.append("📞 Make first contact within 24 hours")
        
        if any('Low engagement' in str(t) for t in threats):
            recommendations.append("📊 Review and update lead information")
            recommendations.append("🎯 Adjust outreach strategy")
        
        if any('Missing company' in str(t) for t in threats):
            recommendations.append("🏢 Research and add company information")
        
        if any('No contact information' in str(t) for t in threats):
            recommendations.append("📇 Collect email or phone number")
        
        if not recommendations:
            recommendations.append("✅ Lead looks healthy - continue nurturing")
        
        return recommendations


class RelationshipScorer:
    """
    Scores and manages customer relationships
    """
    
    @staticmethod
    def calculate_relationship_health(customer):
        """
        Calculate overall relationship health score (0-100)
        """
        score = 50  # Start at neutral
        
        # Positive factors
        if hasattr(customer, 'deals'):
            if customer.deals.filter(active=True).exists():
                score += 20  # Has active deals
            
            active_deals_count = customer.deals.filter(active=True).count()
            score += min(active_deals_count * 5, 20)  # Up to 20 points for active deals
        
        # Recent contact
        if hasattr(customer, 'last_contact') and customer.last_contact:
            days_since = (timezone.now().date() - customer.last_contact).days
            if days_since < 7:
                score += 15
            elif days_since < 30:
                score += 10
        
        # Negative factors
        if hasattr(customer, 'disqualified') and customer.disqualified:
            score -= 30
        
        # Keep within bounds
        return max(0, min(100, score))
    
    @staticmethod
    def get_relationship_status(score):
        """
        Convert score to status
        """
        if score >= 80:
            return 'excellent', '🌟'
        elif score >= 60:
            return 'good', '✅'
        elif score >= 40:
            return 'fair', '⚠️'
        else:
            return 'poor', '🚨'

