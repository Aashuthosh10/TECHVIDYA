from django.shortcuts import render, redirect, get_object_or_404
from django.contrib.auth.decorators import login_required
from django.contrib.admin.views.decorators import staff_member_required
from django.contrib import messages
from django.db.models import Count, Avg, Sum
from django.utils import timezone
from datetime import timedelta

from ai.models import LeadScore, DealPrediction, AIGeneratedEmail, TaskPriority
from ai.services.lead_scoring_service import LeadScoringService
from ai.services.deal_prediction_service import DealPredictionService
from ai.services.email_generation_service import EmailGenerationService
from ai.services.task_priority_service import TaskPriorityService


@staff_member_required
def ai_dashboard(request):
    """AI Dashboard showing overview of AI features"""
    from crm.models.lead import Lead
    from crm.models.deal import Deal
    from tasks.models.task import Task

    # Top scored leads
    top_leads = LeadScore.objects.select_related('lead').order_by('-score')[:5]

    # Pipeline predictions
    recent_predictions = DealPrediction.objects.select_related('deal').order_by('-calculated_at')[:5]

    # AI-suggested actions
    suggested_actions = []
    
    # High-scoring leads that need follow-up
    hot_leads = LeadScore.objects.filter(score__gte=70).select_related('lead')
    for score in hot_leads[:3]:
        suggested_actions.append({
            'type': 'follow_up',
            'title': f'Follow up with {score.lead.full_name}',
            'description': f'Hot lead (Score: {score.score}) - High conversion probability',
            'priority': 'high',
        })

    # Deals with high probability
    high_prob_deals = DealPrediction.objects.filter(probability__gte=0.7).select_related('deal')
    for pred in high_prob_deals[:2]:
        suggested_actions.append({
            'type': 'deal',
            'title': f'Close deal: {pred.deal.name}',
            'description': f'{pred.probability:.0%} probability - Predicted value: {pred.predicted_value}',
            'priority': 'high',
        })

    context = {
        'title': 'AI Dashboard',
        'top_leads': top_leads,
        'recent_predictions': recent_predictions,
        'suggested_actions': suggested_actions,
    }
    return render(request, 'ai/dashboard.html', context)


@staff_member_required
def lead_scores(request):
    """Lead scoring page"""
    from crm.models.lead import Lead
    from ai.models import LeadScore

    # Get all leads with scores
    lead_scores = LeadScore.objects.select_related('lead').order_by('-score')

    # Filter by score category if requested
    category = request.GET.get('category')
    if category:
        if category == 'hot':
            lead_scores = lead_scores.filter(score__gte=70)
        elif category == 'warm':
            lead_scores = lead_scores.filter(score__gte=40, score__lt=70)
        elif category == 'cold':
            lead_scores = lead_scores.filter(score__lt=40)

    # Search
    search = request.GET.get('search')
    if search:
        lead_scores = lead_scores.filter(
            lead__first_name__icontains=search
        ) | lead_scores.filter(
            lead__last_name__icontains=search
        ) | lead_scores.filter(
            lead__company_name__icontains=search
        )

    context = {
        'title': 'Lead Scores',
        'lead_scores': lead_scores,
        'category': category,
        'search': search,
    }
    return render(request, 'ai/lead_scores.html', context)


@staff_member_required
def predictive_pipeline(request):
    """Predictive pipeline page"""
    from crm.models.deal import Deal
    from ai.models import DealPrediction

    # Get all active deals with predictions
    predictions = DealPrediction.objects.select_related('deal').filter(
        deal__active=True
    ).order_by('-probability')

    # Calculate revenue forecast
    total_predicted_value = sum(
        float(pred.predicted_value or 0) * pred.probability
        for pred in predictions
        if pred.predicted_value
    )

    # Group by probability ranges
    high_prob = predictions.filter(probability__gte=0.7).count()
    medium_prob = predictions.filter(probability__gte=0.4, probability__lt=0.7).count()
    low_prob = predictions.filter(probability__lt=0.4).count()

    context = {
        'title': 'Predictive Pipeline',
        'predictions': predictions,
        'total_predicted_value': total_predicted_value,
        'high_prob_count': high_prob,
        'medium_prob_count': medium_prob,
        'low_prob_count': low_prob,
    }
    return render(request, 'ai/predictive_pipeline.html', context)


@staff_member_required
def generate_email(request):
    """Email generation interface"""
    from crm.models.lead import Lead
    from crm.models.deal import Deal

    if request.method == 'POST':
        email_type = request.POST.get('email_type')
        object_type = request.POST.get('object_type')
        object_id = request.POST.get('object_id')
        context_text = request.POST.get('context', '')

        service = EmailGenerationService()

        try:
            if object_type == 'lead':
                lead = get_object_or_404(Lead, id=object_id)
                if email_type == 'follow_up':
                    generated = service.generate_follow_up(lead, context_text, request.user)
                elif email_type == 'cold_outreach':
                    pain_point = request.POST.get('pain_point', '')
                    generated = service.generate_cold_outreach(lead, pain_point, context_text, request.user)
                else:
                    messages.error(request, 'Invalid email type for lead')
                    return redirect('ai:generate_email')
            elif object_type == 'deal':
                deal = get_object_or_404(Deal, id=object_id)
                if email_type == 'proposal':
                    generated = service.generate_proposal_email(deal, context_text, request.user)
                else:
                    messages.error(request, 'Invalid email type for deal')
                    return redirect('ai:generate_email')
            else:
                messages.error(request, 'Invalid object type')
                return redirect('ai:generate_email')

            messages.success(request, 'Email generated successfully!')
            return redirect('ai:view_generated_email', email_id=generated.id)

        except Exception as e:
            messages.error(request, f'Error generating email: {str(e)}')

    # Get leads and deals for dropdowns
    leads = Lead.objects.filter(disqualified=False)[:100]
    deals = Deal.objects.filter(active=True)[:100]

    context = {
        'title': 'Generate Email with AI',
        'leads': leads,
        'deals': deals,
    }
    return render(request, 'ai/generate_email.html', context)


@staff_member_required
def smart_tasks(request):
    """Smart task manager"""
    from tasks.models.task import Task
    from ai.services.task_priority_service import TaskPriorityService

    service = TaskPriorityService()

    # Get prioritized tasks for current user
    user = request.user
    prioritized_tasks = service.get_prioritized_tasks(user=user, limit=20)

    # Daily briefing
    today = timezone.now().date()
    today_tasks = Task.objects.filter(
        owner=user,
        active=True,
        next_step_date=today
    )

    # Overdue tasks
    overdue_tasks = Task.objects.filter(
        owner=user,
        active=True,
        next_step_date__lt=today
    )

    context = {
        'title': 'Smart Task Manager',
        'prioritized_tasks': prioritized_tasks,
        'today_tasks': today_tasks,
        'overdue_tasks': overdue_tasks,
    }
    return render(request, 'ai/smart_tasks.html', context)


@staff_member_required
def view_generated_email(request, email_id):
    """View a generated email"""
    generated_email = get_object_or_404(AIGeneratedEmail, id=email_id)
    
    context = {
        'title': 'Generated Email',
        'generated_email': generated_email,
    }
    return render(request, 'ai/view_generated_email.html', context)

