from datetime import datetime, timedelta
from django.utils import timezone
from django.db.models import Count, Q, Avg, Sum
from django.db.models.functions import Coalesce


class LeadScoringEngine:
    """Extract features from CRM data for lead scoring"""

    def __init__(self, lead):
        self.lead = lead

    def extract_features(self):
        """Extract all features for lead scoring"""
        features = {}

        # Email engagement features
        features.update(self._get_email_features())

        # Deal history features
        features.update(self._get_deal_features())

        # Interaction frequency features
        features.update(self._get_interaction_features())

        # Company data features
        features.update(self._get_company_features())

        # Lead source features
        features.update(self._get_lead_source_features())

        return features

    def _get_email_features(self):
        """Extract email engagement features"""
        from crm.models.crmemail import CrmEmail
        from ai.models import EmailInteraction

        # Get emails related to this lead
        emails = CrmEmail.objects.filter(
            Q(lead=self.lead) | Q(contact=self.lead.contact) | Q(company=self.lead.company)
        )

        total_emails = emails.count()
        sent_emails = emails.filter(sent=True, incoming=False).count()
        received_emails = emails.filter(incoming=True).count()

        # Get email interactions (opened/clicked)
        email_interactions = EmailInteraction.objects.filter(email__in=emails)
        opened_count = email_interactions.filter(opened=True).count()
        clicked_count = email_interactions.filter(clicked=True).count()

        # Calculate rates
        email_open_rate = (opened_count / sent_emails * 100) if sent_emails > 0 else 0
        email_click_rate = (clicked_count / sent_emails * 100) if sent_emails > 0 else 0
        response_rate = (received_emails / sent_emails * 100) if sent_emails > 0 else 0

        # Days since last email
        last_email = emails.order_by('-creation_date').first()
        days_since_last_email = 0
        if last_email:
            days_since_last_email = (timezone.now() - last_email.creation_date).days

        return {
            'email_open_rate': min(email_open_rate, 100),  # Cap at 100
            'email_click_rate': min(email_click_rate, 100),
            'email_response_rate': min(response_rate, 100),
            'total_emails': total_emails,
            'sent_emails': sent_emails,
            'received_emails': received_emails,
            'days_since_last_email': days_since_last_email,
        }

    def _get_deal_features(self):
        """Extract deal history features"""
        from crm.models.deal import Deal

        deals = Deal.objects.filter(lead=self.lead)

        total_deals = deals.count()
        active_deals = deals.filter(active=True).count()
        won_deals = deals.filter(closing_reason__isnull=False, active=False).exclude(
            closing_reason__name__icontains='lost'
        ).count()
        lost_deals = deals.filter(active=False).filter(
            closing_reason__name__icontains='lost'
        ).count()

        # Calculate win rate
        closed_deals = won_deals + lost_deals
        win_rate = (won_deals / closed_deals * 100) if closed_deals > 0 else 0

        # Total deal value
        total_value = deals.aggregate(
            total=Coalesce(Sum('amount'), 0)
        )['total'] or 0

        # Average deal value
        avg_value = deals.aggregate(
            avg=Coalesce(Avg('amount'), 0)
        )['avg'] or 0

        return {
            'total_deals': total_deals,
            'active_deals': active_deals,
            'won_deals': won_deals,
            'lost_deals': lost_deals,
            'win_rate': min(win_rate, 100),
            'total_deal_value': float(total_value),
            'avg_deal_value': float(avg_value),
        }

    def _get_interaction_features(self):
        """Extract interaction frequency features"""
        from crm.models.crmemail import CrmEmail
        from crm.models.request import Request

        # Count touchpoints (emails, requests, etc.)
        emails_count = CrmEmail.objects.filter(
            Q(lead=self.lead) | Q(contact=self.lead.contact) | Q(company=self.lead.company)
        ).count()

        requests_count = Request.objects.filter(
            Q(email__icontains=self.lead.email) | Q(first_name__icontains=self.lead.first_name)
        ).count()

        total_touchpoints = emails_count + requests_count

        # Days since last contact
        last_contact_date = self.lead.was_in_touch
        days_since_last_contact = 999  # Default to high number
        if last_contact_date:
            days_since_last_contact = (timezone.now().date() - last_contact_date).days
        elif self.lead.creation_date:
            days_since_last_contact = (timezone.now().date() - self.lead.creation_date.date()).days

        # Days since lead creation
        days_since_creation = 0
        if self.lead.creation_date:
            days_since_creation = (timezone.now() - self.lead.creation_date).days

        return {
            'number_of_touchpoints': total_touchpoints,
            'days_since_last_contact': days_since_last_contact,
            'days_since_creation': days_since_creation,
        }

    def _get_company_features(self):
        """Extract company-related features"""
        # Industry match (simplified - could be enhanced)
        industry_count = self.lead.industry.count()
        has_company_name = bool(self.lead.company_name)
        has_website = bool(self.lead.website)
        has_company_email = bool(self.lead.company_email)

        # Company size indicator (simplified)
        # In a real implementation, this could use external APIs or more sophisticated logic
        company_size_score = 0
        if has_company_name:
            company_size_score += 1
        if has_website:
            company_size_score += 1
        if has_company_email:
            company_size_score += 1

        return {
            'industry_count': industry_count,
            'has_company_name': 1 if has_company_name else 0,
            'has_website': 1 if has_website else 0,
            'has_company_email': 1 if has_company_email else 0,
            'company_size_score': company_size_score,
        }

    def _get_lead_source_features(self):
        """Extract lead source quality features"""
        from crm.models.others import LeadSource
        from crm.models.lead import Lead
        from crm.models.deal import Deal

        if not self.lead.lead_source:
            return {
                'lead_source_quality': 0,
                'lead_source_conversion_rate': 0,
            }

        # Calculate conversion rate for this lead source
        source_leads = Lead.objects.filter(lead_source=self.lead.lead_source)
        source_deals = Deal.objects.filter(lead__lead_source=self.lead.lead_source)
        source_won_deals = source_deals.filter(
            closing_reason__isnull=False
        ).exclude(closing_reason__name__icontains='lost').count()

        total_source_leads = source_leads.count()
        conversion_rate = (source_won_deals / total_source_leads * 100) if total_source_leads > 0 else 0

        # Lead source quality score (0-1)
        # Higher conversion rate = higher quality
        lead_source_quality = min(conversion_rate / 100, 1.0)

        return {
            'lead_source_quality': lead_source_quality,
            'lead_source_conversion_rate': min(conversion_rate, 100),
        }


