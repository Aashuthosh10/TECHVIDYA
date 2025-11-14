from django.shortcuts import render
from django.contrib.admin.views.decorators import staff_member_required
from django.db.models import Count, Sum, Avg, Q
from django.utils import timezone
from django.utils.translation import get_language
from django.urls import reverse
from django.conf import settings
from datetime import timedelta

# CRM Models
from crm.models import Lead, Deal, Company, Contact, Request, Payment

# Tasks Models
from tasks.models import Task, Project, Memo

# Massmail Models
try:
    from massmail.models import MailingOut, EmlMessage
except ImportError:
    MailingOut = None
    EmlMessage = None

# AI Models
try:
    from ai.models import LeadScore, DealPrediction, TaskPriority
except ImportError:
    LeadScore = None
    DealPrediction = None
    TaskPriority = None

# Analytics Models
try:
    from analytics.models import IncomeStat, RequestStat
except ImportError:
    IncomeStat = None
    RequestStat = None


@staff_member_required
def unified_dashboard(request):
    """Unified dashboard showing all CRM features in one page"""
    
    language_code = get_language()
    crm_prefix = settings.SECRET_CRM_PREFIX
    
    # === CRM STATISTICS ===
    total_leads = Lead.objects.filter(disqualified=False).count()
    active_deals = Deal.objects.filter(active=True).count()
    total_companies = Company.objects.count()
    total_contacts = Contact.objects.count()
    pending_requests = Request.objects.filter(pending=True).count()
    
    # Recent deals value
    recent_deals = Deal.objects.filter(
        active=True,
        creation_date__gte=timezone.now() - timedelta(days=30)
    ).aggregate(
        total_value=Sum('amount'),
        avg_value=Avg('amount')
    )
    
    # Total deals value for display
    deals_value = Deal.objects.filter(active=True).aggregate(
        total_value=Sum('amount')
    )
    deals_value_k = int((deals_value.get('total_value', 0) or 0) / 1000)
    
    # === TASKS STATISTICS ===
    user_tasks = Task.objects.filter(
        owner=request.user,
        stage__active=True
    )
    today = timezone.now().date()
    today_tasks = user_tasks.filter(next_step_date=today).count()
    overdue_tasks = user_tasks.filter(
        next_step_date__lt=today,
        next_step_date__isnull=False
    ).count()
    total_user_tasks = user_tasks.count()
    
    # Projects
    user_projects = Project.objects.filter(owner=request.user).count()
    pending_memos = Memo.objects.filter(
        stage=Memo.PENDING,
        to=request.user
    ).count()
    
    # === AI INSIGHTS ===
    ai_insights = {}
    try:
        if LeadScore and DealPrediction and TaskPriority:
            # Top scored leads
            top_leads = LeadScore.objects.select_related('lead').order_by('-score')[:5]
            ai_insights['top_leads'] = top_leads
            
            # High probability deals
            high_prob_deals = DealPrediction.objects.filter(
                probability__gte=0.7
            ).select_related('deal').order_by('-probability')[:5]
            ai_insights['high_prob_deals'] = high_prob_deals
            
            # AI prioritized tasks
            prioritized_tasks = TaskPriority.objects.filter(
                task__owner=request.user,
                task__stage__active=True
            ).select_related('task').order_by('-priority_score')[:5]
            ai_insights['prioritized_tasks'] = prioritized_tasks
            
            # AI stats
            hot_leads_count = LeadScore.objects.filter(score__gte=70).count()
            warm_leads_count = LeadScore.objects.filter(score__gte=40, score__lt=70).count()
            ai_insights['hot_leads_count'] = hot_leads_count
            ai_insights['warm_leads_count'] = warm_leads_count
            ai_insights['enabled'] = True
        else:
            ai_insights['enabled'] = False
    except Exception:
        ai_insights['enabled'] = False
    
    # === ANALYTICS SUMMARY ===
    analytics_summary = {}
    try:
        if IncomeStat and RequestStat:
            # Income stats (last 30 days)
            thirty_days_ago = timezone.now() - timedelta(days=30)
            income_stats = IncomeStat.objects.filter(
                receipt_date__gte=thirty_days_ago
            ).aggregate(
                total_income=Sum('amount'),
                avg_payment=Avg('amount')
            )
            analytics_summary['recent_income'] = income_stats.get('total_income', 0) or 0
            analytics_summary['avg_payment'] = income_stats.get('avg_payment', 0) or 0
            
            # Request conversion
            total_requests = RequestStat.objects.filter(
                creation_date__gte=thirty_days_ago
            ).count()
            converted_requests = RequestStat.objects.filter(
                creation_date__gte=thirty_days_ago,
                deal__isnull=False
            ).count()
            analytics_summary['conversion_rate'] = (
                (converted_requests / total_requests * 100) if total_requests > 0 else 0
            )
            analytics_summary['enabled'] = True
        else:
            analytics_summary['enabled'] = False
    except Exception:
        analytics_summary['enabled'] = False
    
    # === MASSMAIL STATISTICS ===
    massmail_stats = {}
    try:
        if MailingOut and EmlMessage:
            active_mailings = MailingOut.objects.filter(active=True).count()
            total_emails = EmlMessage.objects.count()
            sent_emails = EmlMessage.objects.filter(sent=True).count()
            massmail_stats = {
                'active_mailings': active_mailings,
                'total_emails': total_emails,
                'sent_emails': sent_emails,
                'enabled': True
            }
        else:
            massmail_stats['enabled'] = False
    except Exception:
        massmail_stats['enabled'] = False
    
    # === RECENT ACTIVITY ===
    recent_leads = Lead.objects.filter(disqualified=False).order_by('-creation_date')[:5]
    recent_deals_list = Deal.objects.filter(active=True).order_by('-creation_date')[:5]
    recent_tasks = Task.objects.filter(
        owner=request.user,
        stage__active=True
    ).order_by('-creation_date')[:5]
    
    # === HOT LEADS (AI) ===
    hot_leads = []
    if ai_insights.get('enabled') and LeadScore:
        hot_leads = LeadScore.objects.filter(
            score__gte=70
        ).select_related('lead').order_by('-score')[:3]
    
    # === ACTIVITY FEED ===
    recent_activities = []
    # Add recent deals
    for deal in recent_deals_list[:3]:
        amount_str = f'${int(deal.amount)}' if deal.amount else '$0'
        recent_activities.append({
            'icon': '💼',
            'title': f'Deal: {deal.name}',
            'subtitle': amount_str,
            'created_at': deal.creation_date,
            'url': f'/{language_code}/{crm_prefix}crm/deal/{deal.id}/change/'
        })
    # Add recent leads
    for lead in recent_leads[:2]:
        recent_activities.append({
            'icon': '👤',
            'title': f'New lead: {lead.full_name}',
            'subtitle': lead.company_name or '—',
            'created_at': lead.creation_date,
            'url': f'/{language_code}/{crm_prefix}crm/lead/{lead.id}/change/'
        })
    # Add recent tasks
    for task in recent_tasks[:2]:
        recent_activities.append({
            'icon': '✅',
            'title': f'Task: {task.name}',
            'subtitle': task.stage.name if task.stage else '—',
            'created_at': task.creation_date,
            'url': f'/{language_code}/{crm_prefix}tasks/task/{task.id}/change/'
        })
    # Sort by date
    recent_activities.sort(key=lambda x: x['created_at'], reverse=True)
    recent_activities = recent_activities[:5]
    
    # === QUICK ACTIONS (Only 4) ===
    base_url = f'/{language_code}/{crm_prefix}'
    quick_actions = [
        {
            'name': '+ New Lead',
            'url': f'{base_url}crm/lead/add/',
        },
        {
            'name': '+ New Deal',
            'url': f'{base_url}crm/deal/add/',
        },
        {
            'name': '+ New Task',
            'url': f'{base_url}tasks/task/add/',
        },
        {
            'name': '✨ AI Insights',
            'url': f'{base_url}ai/dashboard/',
        },
    ]
    
    context = {
        'title': 'Unified CRM Dashboard',
        'language_code': language_code,
        'crm_prefix': crm_prefix,
        
        # CRM Stats
        'total_leads': total_leads,
        'active_deals': active_deals,
        'total_companies': total_companies,
        'total_contacts': total_contacts,
        'pending_requests': pending_requests,
        'recent_deals_value': recent_deals.get('total_value', 0) or 0,
        'avg_deal_value': recent_deals.get('avg_value', 0) or 0,
        'deals_value_k': deals_value_k,
        'my_tasks_count': today_tasks,
        
        # Tasks Stats
        'today_tasks': today_tasks,
        'overdue_tasks': overdue_tasks,
        'total_user_tasks': total_user_tasks,
        'user_projects': user_projects,
        'pending_memos': pending_memos,
        
        # AI Insights
        'ai_insights': ai_insights,
        
        # Analytics
        'analytics_summary': analytics_summary,
        
        # Massmail
        'massmail_stats': massmail_stats,
        
        # Recent Activity
        'recent_leads': recent_leads,
        'recent_deals': recent_deals_list,
        'recent_tasks': recent_tasks,
        'recent_activities': recent_activities,
        'hot_leads': hot_leads,
        
        # Quick Actions
        'quick_actions': quick_actions,
    }
    
    return render(request, 'common/unified_dashboard.html', context)

