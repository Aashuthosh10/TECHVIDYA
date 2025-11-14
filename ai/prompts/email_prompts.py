"""Email generation prompts for different email types"""


def get_follow_up_prompt(lead_name, company_name, last_interaction, context=""):
    """Generate prompt for follow-up email"""
    prompt = f"""Generate a professional follow-up sales email with the following details:

Lead Name: {lead_name}
Company: {company_name}
Last Interaction: {last_interaction}
Additional Context: {context}

Requirements:
- Professional but friendly tone
- Reference the last interaction naturally
- Include a clear call-to-action
- Keep it concise (2-3 short paragraphs)
- Personalize based on the company and context

Generate the email body only (no subject line yet)."""
    return prompt


def get_proposal_prompt(deal_name, company_name, deal_value, proposal_details, context=""):
    """Generate prompt for proposal email"""
    prompt = f"""Generate a professional proposal email with the following details:

Deal Name: {deal_name}
Company: {company_name}
Deal Value: {deal_value}
Proposal Details: {proposal_details}
Additional Context: {context}

Requirements:
- Professional and confident tone
- Highlight key value propositions
- Reference the proposal details
- Include next steps
- Keep it structured and clear
- 3-4 paragraphs

Generate the email body only (no subject line yet)."""
    return prompt


def get_cold_outreach_prompt(lead_name, company_name, industry, pain_point, context=""):
    """Generate prompt for cold outreach email"""
    prompt = f"""Generate a professional cold outreach email with the following details:

Lead Name: {lead_name}
Company: {company_name}
Industry: {industry}
Pain Point: {pain_point}
Additional Context: {context}

Requirements:
- Professional and engaging tone
- Start with a hook related to their industry/pain point
- Be concise (2 paragraphs max)
- Include a soft call-to-action
- Avoid being too salesy
- Personalize based on company and industry

Generate the email body only (no subject line yet)."""
    return prompt


def get_meeting_request_prompt(lead_name, company_name, meeting_purpose, suggested_times, context=""):
    """Generate prompt for meeting request email"""
    prompt = f"""Generate a professional meeting request email with the following details:

Lead Name: {lead_name}
Company: {company_name}
Meeting Purpose: {meeting_purpose}
Suggested Times: {suggested_times}
Additional Context: {context}

Requirements:
- Professional and respectful tone
- Clearly state the meeting purpose
- Provide specific time options
- Keep it brief and to the point
- Make it easy to respond

Generate the email body only (no subject line yet)."""
    return prompt


def get_subject_line_prompt(email_body, email_type):
    """Generate a subject line for an email"""
    prompt = f"""Generate a professional email subject line for a {email_type} email.

Email Body:
{email_body}

Requirements:
- Concise (5-8 words)
- Attention-grabbing but professional
- Relevant to the email content
- Avoid spam trigger words

Generate only the subject line, nothing else."""
    return prompt


