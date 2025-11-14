"""
Modern Leads View with Threat Detection and Visualizations
"""
from django.shortcuts import render
from django.contrib.auth.decorators import login_required
from django.db.models import Count, Q, Avg
from django.utils import timezone
from django.conf import settings
from django.utils.translation import get_language

from crm.models import Lead
from crm.threat_detection import ThreatDetector

try:
    from ai.models import LeadScore
    AI_ENABLED = True
except ImportError:
    AI_ENABLED = False
    LeadScore = None


@login_required
def modern_leads_view(request):
    """
    Enhanced leads view with threat detection, filtering, and visualizations
    """
    language_code = get_language()
    crm_prefix = settings.SECRET_CRM_PREFIX
    
    # Base queryset
    leads = Lead.objects.filter(disqualified=False).select_related('company', 'contact', 'country', 'city')
    
    # Apply filters
    status_filter = request.GET.get('status', 'all')
    score_filter = request.GET.get('score', 'all')
    threat_filter = request.GET.get('threat', 'all')
    search = request.GET.get('search', '')
    sort_by = request.GET.get('sort', '-creation_date')
    
    # Search filter
    if search:
        leads = leads.filter(
            Q(first_name__icontains=search) |
            Q(last_name__icontains=search) |
            Q(company_name__icontains=search) |
            Q(email__icontains=search)
        )
    
    # Score filter (if AI enabled)
    if AI_ENABLED and LeadScore:
        if score_filter == 'hot':
            lead_ids = LeadScore.objects.filter(score__gte=80).values_list('lead_id', flat=True)
            leads = leads.filter(id__in=lead_ids)
        elif score_filter == 'warm':
            lead_ids = LeadScore.objects.filter(score__gte=50, score__lt=80).values_list('lead_id', flat=True)
            leads = leads.filter(id__in=lead_ids)
        elif score_filter == 'cold':
            lead_ids = LeadScore.objects.filter(score__lt=50).values_list('lead_id', flat=True)
            leads = leads.filter(id__in=lead_ids)
    
    # Sort
    if sort_by:
        leads = leads.order_by(sort_by)
    
    # Get all leads first (before filtering)
    all_leads = list(leads[:100])  # Limit for performance
    
    # Analyze threats for each lead
    leads_list = []
    for lead in all_leads:
        # Get AI score if available
        lead_score = None
        if AI_ENABLED and LeadScore:
            try:
                lead_score_obj = LeadScore.objects.get(lead=lead)
                lead_score = lead_score_obj.score
            except (LeadScore.DoesNotExist, AttributeError):
                pass
        
        # Analyze threats
        try:
            threat_analysis = ThreatDetector.analyze_lead(lead)
            lead.threat_level = threat_analysis['threat_level']
            lead.threats = threat_analysis['threats']
            lead.recommendations = threat_analysis['recommendations']
        except Exception:
            lead.threat_level = 'low'
            lead.threats = []
            lead.recommendations = []
        
        lead.ai_score = lead_score
        
        leads_list.append(lead)
    
    # Apply threat filter after analysis
    if threat_filter != 'all':
        leads_list = [l for l in leads_list if getattr(l, 'threat_level', 'low') == threat_filter]
    
    # Calculate stats
    total_leads = Lead.objects.filter(disqualified=False).count()
    
    # Hot leads count
    if AI_ENABLED and LeadScore:
        try:
            hot_leads_count = LeadScore.objects.filter(score__gte=80).count()
            warm_count = LeadScore.objects.filter(score__gte=50, score__lt=80).count()
            cold_count = LeadScore.objects.filter(score__lt=50).count()
        except Exception:
            hot_leads_count = 0
            warm_count = 0
            cold_count = total_leads
    else:
        hot_leads_count = 0
        warm_count = 0
        cold_count = total_leads
    
    # Threat count
    try:
        all_leads_sample = Lead.objects.filter(disqualified=False)[:50]
        threat_count = 0
        for lead in all_leads_sample:
            try:
                analysis = ThreatDetector.analyze_lead(lead)
                if analysis['threat_level'] in ['high', 'medium']:
                    threat_count += 1
            except Exception:
                pass
    except Exception:
        threat_count = 0
    
    # Conversion rate (mock for now - would calculate from actual data)
    conversion_rate = 34.2
    
    # Status counts for funnel
    new_count = len([l for l in leads_list if not hasattr(l, 'status') or getattr(l, 'status', None) == 'new'])
    contacted_count = len([l for l in leads_list if hasattr(l, 'status') and getattr(l, 'status', None) == 'contacted'])
    qualified_count = len([l for l in leads_list if hasattr(l, 'status') and getattr(l, 'status', None) == 'qualified'])
    won_count = len([l for l in leads_list if hasattr(l, 'status') and getattr(l, 'status', None) == 'won'])
    
    context = {
        'leads': leads_list,
        'total_leads': total_leads,
        'hot_leads_count': hot_leads_count,
        'threat_count': threat_count,
        'conversion_rate': conversion_rate,
        'hot_count': hot_leads_count,
        'warm_count': warm_count,
        'cold_count': cold_count,
        'new_count': new_count,
        'contacted_count': contacted_count,
        'qualified_count': qualified_count,
        'won_count': won_count,
        'language_code': language_code,
        'crm_prefix': crm_prefix,
        'search': search,
        'status_filter': status_filter,
        'score_filter': score_filter,
        'threat_filter': threat_filter,
        'sort_by': sort_by,
    }
    
    return render(request, 'crm/modern_leads.html', context)

