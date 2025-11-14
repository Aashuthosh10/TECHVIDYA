"""
Dashboard View for CRM
Main dashboard with stats, pipeline, and recent activity
"""

from django.shortcuts import render
from django.contrib.auth.decorators import login_required
from django.db.models import Sum, Count, Avg, Q
from django.utils import timezone
from django.core.cache import cache
from datetime import timedelta
from decimal import Decimal

from crm.models import Contact, Deal, Activity, Company

# Import Revenue model safely (table might not exist)
try:
    from crm.models import Revenue
    REVENUE_MODEL_AVAILABLE = True
except (ImportError, AttributeError):
    REVENUE_MODEL_AVAILABLE = False
    Revenue = None
from crm.models.others import Stage


@login_required
def dashboard(request):
    """
    Main dashboard view with stats, pipeline, and recent activity
    """
    
    # Try to get cached data first (cache for 5 minutes)
    cache_key = f'dashboard_data_{request.user.id}'
    cached_data = cache.get(cache_key)
    
    if cached_data:
        context = cached_data
    else:
        # Calculate stats
        stats = calculate_dashboard_stats(request.user)
        
        # Get pipeline data
        pipeline = get_pipeline_data(request.user)
        
        # Get recent activity
        recent_activity = get_recent_activity(request.user, limit=10)
        
        # Get hot leads (contacts with high potential)
        hot_leads = get_hot_leads(request.user, limit=5)
        
        # Get revenue trend data
        revenue_trend = get_revenue_trend(days=30)
        
        context = {
            'page_title': 'Dashboard',
            'stats': stats,
            'pipeline': pipeline,
            'recent_activity': recent_activity,
            'hot_leads': hot_leads,
            'revenue_trend': revenue_trend,
        }
        
        # Cache for 5 minutes
        cache.set(cache_key, context, 300)
    
    # If we got cached data, use it, otherwise use the context we just created
    if cached_data:
        context = cached_data
    
    return render(request, 'crm/dashboard.html', context)


def calculate_dashboard_stats(user):
    """Calculate key dashboard statistics"""
    
    # Date ranges
    now = timezone.now()
    this_month_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    last_month_start = (this_month_start - timedelta(days=1)).replace(day=1)
    
    # Get won deals (using win_closing_date for won deals)
    won_deals_this_month = Deal.objects.filter(
        owner=user,
        win_closing_date__isnull=False,
        win_closing_date__gte=this_month_start
    )
    
    # Total revenue (this month)
    revenue_this_month = won_deals_this_month.aggregate(
        total=Sum('amount')
    )['total'] or Decimal('0')
    
    won_deals_last_month = Deal.objects.filter(
        owner=user,
        win_closing_date__isnull=False,
        win_closing_date__gte=last_month_start,
        win_closing_date__lt=this_month_start
    )
    
    revenue_last_month = won_deals_last_month.aggregate(
        total=Sum('amount')
    )['total'] or Decimal('0')
    
    revenue_change = calculate_percentage_change(
        float(revenue_this_month),
        float(revenue_last_month)
    )
    
    # Active deals count (deals that are not closed won/lost)
    active_deals = Deal.objects.filter(
        owner=user
    ).exclude(
        win_closing_date__isnull=False
    ).exclude(
        closing_date__isnull=False
    ).count()
    
    deals_last_month = Deal.objects.filter(
        owner=user,
        creation_date__gte=last_month_start,
        creation_date__lt=this_month_start
    ).count()
    
    deals_change = active_deals - deals_last_month
    
    # Total contacts (customers)
    total_customers = Contact.objects.filter(owner=user).count()
    
    customers_last_month = Contact.objects.filter(
        owner=user,
        creation_date__lt=this_month_start
    ).count()
    
    customers_change = total_customers - customers_last_month
    
    # Conversion rate
    total_deals = Deal.objects.filter(owner=user).count()
    won_deals_count = Deal.objects.filter(
        owner=user,
        win_closing_date__isnull=False
    ).count()
    conversion_rate = (won_deals_count / total_deals * 100) if total_deals > 0 else 0
    
    # Calculate previous conversion rate
    prev_total = Deal.objects.filter(
        owner=user,
        creation_date__lt=this_month_start
    ).count()
    prev_won = Deal.objects.filter(
        owner=user,
        win_closing_date__isnull=False,
        win_closing_date__lt=this_month_start
    ).count()
    prev_conversion_rate = (prev_won / prev_total * 100) if prev_total > 0 else 0
    
    conversion_change = conversion_rate - prev_conversion_rate
    
    return {
        'revenue': {
            'value': float(revenue_this_month),
            'change': revenue_change,
            'trend': 'up' if revenue_change > 0 else 'down' if revenue_change < 0 else 'neutral'
        },
        'active_deals': {
            'value': active_deals,
            'change': deals_change,
            'trend': 'up' if deals_change > 0 else 'down' if deals_change < 0 else 'neutral'
        },
        'customers': {
            'value': total_customers,
            'change': customers_change,
            'trend': 'up' if customers_change > 0 else 'down' if customers_change < 0 else 'neutral'
        },
        'conversion_rate': {
            'value': round(conversion_rate, 1),
            'change': round(conversion_change, 1),
            'trend': 'up' if conversion_change > 0 else 'down' if conversion_change < 0 else 'neutral'
        }
    }


def get_pipeline_data(user):
    """Get deals pipeline by stage"""
    
    # Get all stages
    stages = Stage.objects.all().order_by('id')
    pipeline = []
    
    for stage in stages:
        deals = Deal.objects.filter(owner=user, stage=stage)
        total_value = deals.aggregate(total=Sum('amount'))['total'] or Decimal('0')
        count = deals.count()
        
        pipeline.append({
            'stage': stage.name if hasattr(stage, 'name') else str(stage),
            'stage_display': str(stage),
            'value': float(total_value),
            'count': count
        })
    
    return pipeline


def get_recent_activity(user, limit=10):
    """Get recent activity feed"""
    
    activities = Activity.objects.filter(
        Q(user=user) | 
        Q(customer__owner=user) | 
        Q(company__owner=user) |
        Q(deal__owner=user)
    ).select_related('user', 'customer', 'company', 'deal')[:limit]
    
    return activities


def get_hot_leads(user, limit=5):
    """Get top hot leads (contacts with companies)"""
    
    # Get contacts with recent activity or high-value deals
    # Deal model has contact ForeignKey, so we need to filter deals by contact
    from crm.models import Deal
    
    # Get contacts that have deals
    # Deal model has contact ForeignKey without related_name, so Django uses deal_set
    # But we'll filter deals directly and get unique contacts
    
    # Get deals owned by user with contacts
    user_deals = Deal.objects.filter(
        owner=user,
        contact__isnull=False
    ).values('contact').annotate(
        deal_count=Count('id'),
        total_value=Sum('amount')
    ).order_by('-total_value')[:limit]
    
    # Get the actual contact objects
    contact_ids = [item['contact'] for item in user_deals if item['contact']]
    contacts = Contact.objects.filter(id__in=contact_ids).select_related('company')
    
    # Add deal_count and total_value to each contact
    for contact in contacts:
        deal_info = next((d for d in user_deals if d['contact'] == contact.id), {})
        contact.deal_count = deal_info.get('deal_count', 0)
        contact.total_value = deal_info.get('total_value', 0)
    
    # Sort by total_value
    contacts = sorted(contacts, key=lambda c: getattr(c, 'total_value', 0), reverse=True)[:limit]
    
    return contacts


def get_revenue_trend(days=30):
    """Get revenue trend for last N days"""
    import json
    
    end_date = timezone.now().date()
    start_date = end_date - timedelta(days=days)
    
    labels = []
    values = []
    
    # Try to get from Revenue model (if table exists)
    if REVENUE_MODEL_AVAILABLE and Revenue:
        try:
            revenue_data = Revenue.objects.filter(
                date__gte=start_date,
                date__lte=end_date
            ).order_by('date')
            
            if revenue_data.exists():
                # Format for Chart.js
                labels = [r.date.strftime('%b %d') for r in revenue_data]
                values = [float(r.amount) for r in revenue_data]
        except Exception:
            # Revenue table doesn't exist or other error - calculate from deals
            pass
    
    # Calculate from deals if Revenue model is empty or doesn't exist
    if not labels:
        # Group deals by date
        deals = Deal.objects.filter(
            win_closing_date__isnull=False,
            win_closing_date__date__gte=start_date,
            win_closing_date__date__lte=end_date
        ).values('win_closing_date__date').annotate(
            total=Sum('amount')
        ).order_by('win_closing_date__date')
        
        for deal in deals:
            labels.append(deal['win_closing_date__date'].strftime('%b %d'))
            values.append(float(deal['total'] or 0))
        
        # If still no data, generate placeholder data
        if not labels:
            for i in range(days):
                date = start_date + timedelta(days=i)
                labels.append(date.strftime('%b %d'))
                values.append(0.0)
    
    # Return as JSON strings for template
    return {
        'labels': json.dumps(labels),
        'values': json.dumps(values)
    }


def calculate_percentage_change(current, previous):
    """Calculate percentage change between two values"""
    if previous == 0:
        return 100.0 if current > 0 else 0.0
    return round(((current - previous) / previous) * 100, 1)

