from django.utils import timezone
from ai.models import AIGeneratedEmail
from ai.utils.ai_providers import AIProviderManager
from ai.prompts.email_prompts import (
    get_follow_up_prompt,
    get_proposal_prompt,
    get_cold_outreach_prompt,
    get_meeting_request_prompt,
    get_subject_line_prompt,
)


class EmailGenerationService:
    """Service for generating emails using AI"""

    def __init__(self):
        self.provider_manager = AIProviderManager()

    def generate_follow_up(self, lead, context="", user=None):
        """Generate follow-up email for a lead"""
        from crm.models.crmemail import CrmEmail

        # Get last interaction
        last_email = CrmEmail.objects.filter(
            lead=lead
        ).order_by('-creation_date').first()

        last_interaction = "No previous interaction"
        if last_email:
            last_interaction = f"Last email on {last_email.creation_date.strftime('%Y-%m-%d')}: {last_email.subject}"

        # Build prompt
        prompt = get_follow_up_prompt(
            lead_name=lead.full_name,
            company_name=lead.company_name or "their company",
            last_interaction=last_interaction,
            context=context
        )

        # Generate email
        email_body, provider = self.provider_manager.generate_text(prompt, max_tokens=500)

        # Generate subject line
        subject_prompt = get_subject_line_prompt(email_body, "follow-up")
        subject, _ = self.provider_manager.generate_text(subject_prompt, max_tokens=50)

        # Save generated email
        generated_email = AIGeneratedEmail.objects.create(
            content_object=lead,
            email_type='follow_up',
            subject=subject.strip(),
            generated_content=email_body,
            provider_used=provider,
            context={'additional_context': context, 'last_interaction': last_interaction},
            created_by=user,
        )

        return generated_email

    def generate_proposal_email(self, deal, context="", user=None):
        """Generate proposal email for a deal"""
        company_name = "the company"
        if deal.company:
            company_name = deal.company.full_name
        elif deal.lead:
            company_name = deal.lead.company_name or "the company"

        # Build prompt
        prompt = get_proposal_prompt(
            deal_name=deal.name,
            company_name=company_name,
            deal_value=str(deal.amount or "TBD"),
            proposal_details=deal.description or "Standard proposal",
            context=context
        )

        # Generate email
        email_body, provider = self.provider_manager.generate_text(prompt, max_tokens=600)

        # Generate subject line
        subject_prompt = get_subject_line_prompt(email_body, "proposal")
        subject, _ = self.provider_manager.generate_text(subject_prompt, max_tokens=50)

        # Save generated email
        generated_email = AIGeneratedEmail.objects.create(
            content_object=deal,
            email_type='proposal',
            subject=subject.strip(),
            generated_content=email_body,
            provider_used=provider,
            context={'additional_context': context, 'deal_value': str(deal.amount)},
            created_by=user,
        )

        return generated_email

    def generate_cold_outreach(self, lead, pain_point="", context="", user=None):
        """Generate cold outreach email for a lead"""
        industry = "their industry"
        if lead.industry.exists():
            industry = ", ".join([ind.name for ind in lead.industry.all()[:2]])

        # Build prompt
        prompt = get_cold_outreach_prompt(
            lead_name=lead.full_name,
            company_name=lead.company_name or "their company",
            industry=industry,
            pain_point=pain_point or "business challenges",
            context=context
        )

        # Generate email
        email_body, provider = self.provider_manager.generate_text(prompt, max_tokens=400)

        # Generate subject line
        subject_prompt = get_subject_line_prompt(email_body, "cold outreach")
        subject, _ = self.provider_manager.generate_text(subject_prompt, max_tokens=50)

        # Save generated email
        generated_email = AIGeneratedEmail.objects.create(
            content_object=lead,
            email_type='cold_outreach',
            subject=subject.strip(),
            generated_content=email_body,
            provider_used=provider,
            context={'additional_context': context, 'pain_point': pain_point},
            created_by=user,
        )

        return generated_email

    def generate_meeting_request(self, lead_or_deal, meeting_purpose, suggested_times, context="", user=None):
        """Generate meeting request email"""
        if hasattr(lead_or_deal, 'full_name'):
            # It's a lead
            name = lead_or_deal.full_name
            company = lead_or_deal.company_name or "their company"
        else:
            # It's a deal
            name = "the team"
            if deal.company:
                company = deal.company.full_name
            else:
                company = "the company"

        # Build prompt
        prompt = get_meeting_request_prompt(
            lead_name=name,
            company_name=company,
            meeting_purpose=meeting_purpose,
            suggested_times=suggested_times,
            context=context
        )

        # Generate email
        email_body, provider = self.provider_manager.generate_text(prompt, max_tokens=400)

        # Generate subject line
        subject_prompt = get_subject_line_prompt(email_body, "meeting request")
        subject, _ = self.provider_manager.generate_text(subject_prompt, max_tokens=50)

        # Save generated email
        generated_email = AIGeneratedEmail.objects.create(
            content_object=lead_or_deal,
            email_type='meeting_request',
            subject=subject.strip(),
            generated_content=email_body,
            provider_used=provider,
            context={
                'additional_context': context,
                'meeting_purpose': meeting_purpose,
                'suggested_times': suggested_times
            },
            created_by=user,
        )

        return generated_email

    def regenerate_email(self, generated_email_id, modifications=""):
        """Regenerate an email with modifications"""
        try:
            generated_email = AIGeneratedEmail.objects.get(id=generated_email_id)
        except AIGeneratedEmail.DoesNotExist:
            raise ValueError("Generated email not found")

        # Get original prompt context
        original_content = generated_email.generated_content
        prompt = f"""Regenerate the following email with these modifications: {modifications}

Original email:
{original_content}

Generate an improved version that incorporates the requested changes while maintaining a professional tone."""
        email_body, provider = self.provider_manager.generate_text(prompt, max_tokens=500)

        # Update the generated email
        generated_email.generated_content = email_body
        generated_email.provider_used = provider
        generated_email.save()

        return generated_email


