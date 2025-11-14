"""
Customer Views for CRM
Customer list, detail, create, update, delete views
Note: Using Contact model as "Customer"
"""

from django.shortcuts import render, redirect, get_object_or_404
from django.contrib.auth.decorators import login_required
from django.contrib import messages
from django.core.paginator import Paginator, EmptyPage, PageNotAnInteger
from django.db.models import Q, Sum, Count
from django.http import JsonResponse
from django.template.loader import render_to_string

from crm.models import Contact, Deal, Activity, Company


@login_required
def customer_list(request):
    """Customer list with advanced filtering, sorting, and pagination"""
    
    # Check if AJAX request
    is_ajax = request.headers.get('X-Requested-With') == 'XMLHttpRequest'
    
    # Get all filter parameters
    filters = {
        'search': request.GET.get('search', ''),
        'status': request.GET.get('status', ''),
        'industry': request.GET.get('industry', ''),
        'source': request.GET.get('source', ''),
        'sort': request.GET.get('sort', '-creation_date'),
        'view': request.GET.get('view', 'grid'),  # grid or list
        'per_page': int(request.GET.get('per_page', 25)),
    }
    
    # Base queryset
    customers = Contact.objects.filter(owner=request.user).select_related('owner', 'company', 'country')
    
    # Apply filters
    if filters['search']:
        customers = customers.filter(
            Q(first_name__icontains=filters['search']) |
            Q(last_name__icontains=filters['search']) |
            Q(email__icontains=filters['search']) |
            Q(phone__icontains=filters['search']) |
            Q(company__full_name__icontains=filters['search'])
        )
    
    # Status filter (using company active field or deal status)
    if filters['status']:
        if filters['status'] == 'active':
            # Filter by company active status
            customers = customers.filter(company__active=True)
        elif filters['status'] == 'inactive':
            customers = customers.filter(company__active=False)
        elif filters['status'] == 'hot':
            # Contacts with high-value deals
            customers = customers.annotate(
                deal_value=Sum('deal__amount')
            ).filter(deal_value__gte=10000)
    
    # Sorting
    customers = customers.order_by(filters['sort'])
    
    # Get filter options for dropdowns
    filter_options = get_filter_options(request.user)
    
    # Get counts for badges
    filter_counts = get_filter_counts(request.user)
    
    # Pagination
    paginator = Paginator(customers, filters['per_page'])
    page = request.GET.get('page', 1)
    
    try:
        customers_page = paginator.get_page(page)
    except PageNotAnInteger:
        customers_page = paginator.get_page(1)
    except EmptyPage:
        customers_page = paginator.get_page(paginator.num_pages)
    
    # AJAX response
    if is_ajax:
        html = render_to_string(
            'crm/_customer_cards.html' if filters['view'] == 'grid' else 'crm/_customer_rows.html',
            {'customers': customers_page, 'view': filters['view']},
            request=request
        )
        
        return JsonResponse({
            'html': html,
            'pagination': {
                'current_page': customers_page.number,
                'total_pages': paginator.num_pages,
                'total_count': paginator.count,
                'has_previous': customers_page.has_previous(),
                'has_next': customers_page.has_next(),
                'start_index': customers_page.start_index(),
                'end_index': customers_page.end_index(),
            }
        })
    
    # Regular response
    context = {
        'page_title': 'Customers',
        'customers': customers_page,
        'filters': filters,
        'filter_options': filter_options,
        'filter_counts': filter_counts,
    }
    
    return render(request, 'crm/customer_list.html', context)


def get_filter_options(user):
    """Get unique values for filter dropdowns"""
    contacts = Contact.objects.filter(owner=user)
    companies = Company.objects.filter(contact__owner=user)
    
    return {
        'industries': companies.values_list('industry__name', flat=True).distinct().order_by('industry__name'),
        'sources': contacts.values_list('source', flat=True).distinct().order_by('source'),
    }


def get_filter_counts(user):
    """Get counts for filter badges"""
    contacts = Contact.objects.filter(owner=user)
    
    return {
        'all': contacts.count(),
        'active': contacts.filter(company__active=True).count(),
        'inactive': contacts.filter(company__active=False).count(),
        'hot': contacts.annotate(
            deal_value=Sum('deal__amount')
        ).filter(deal_value__gte=10000).count(),
    }


@login_required
def customer_detail(request, customer_id):
    """Customer detail view with all related data"""
    
    customer = get_object_or_404(Contact, id=customer_id, owner=request.user)
    
    # Get related data - Deal model has a contact ForeignKey
    from crm.models import Deal
    deals = Deal.objects.filter(contact=customer)
    
    activities = customer.activities.all()[:20]
    company = customer.company
    
    # Calculate stats
    total_deal_value = deals.aggregate(total=Sum('amount'))['total'] or 0
    won_deals = deals.filter(win_closing_date__isnull=False).count()
    active_deals = deals.exclude(win_closing_date__isnull=False).exclude(closing_date__isnull=False).count()
    
    context = {
        'page_title': customer.full_name or 'Customer',
        'customer': customer,
        'company': company,
        'deals': deals,
        'activities': activities,
        'total_deal_value': float(total_deal_value),
        'won_deals': won_deals,
        'active_deals': active_deals,
    }
    
    return render(request, 'crm/customer_detail.html', context)


@login_required
def customer_create(request):
    """Create new customer (contact)"""
    
    from crm.forms.customer_form import CustomerForm
    
    if request.method == 'POST':
        form = CustomerForm(request.POST, user=request.user)
        if form.is_valid():
            customer = form.save(commit=False)
            customer.owner = request.user
            customer.save()
            
            # Create activity
            Activity.objects.create(
                activity_type='customer_created',
                title=f'Created customer: {customer.full_name}',
                customer=customer,
                user=request.user
            )
            
            messages.success(request, f'Customer {customer.full_name} created successfully!')
            return redirect('customer_detail', customer_id=customer.id)
    else:
        form = CustomerForm(user=request.user)
    
    context = {
        'page_title': 'Add Customer',
        'form': form,
    }
    
    return render(request, 'crm/customer_form.html', context)


@login_required
def customer_update(request, customer_id):
    """Update existing customer"""
    
    from crm.forms.customer_form import CustomerForm
    
    customer = get_object_or_404(Contact, id=customer_id, owner=request.user)
    
    if request.method == 'POST':
        form = CustomerForm(request.POST, instance=customer, user=request.user)
        if form.is_valid():
            customer = form.save()
            
            # Create activity
            Activity.objects.create(
                activity_type='customer_updated',
                title=f'Updated customer: {customer.full_name}',
                customer=customer,
                user=request.user
            )
            
            messages.success(request, f'Customer {customer.full_name} updated successfully!')
            return redirect('customer_detail', customer_id=customer.id)
    else:
        form = CustomerForm(instance=customer, user=request.user)
    
    context = {
        'page_title': f'Edit {customer.full_name}',
        'form': form,
        'customer': customer,
    }
    
    return render(request, 'crm/customer_form.html', context)


@login_required
def customer_delete(request, customer_id):
    """Delete customer"""
    
    customer = get_object_or_404(Contact, id=customer_id, owner=request.user)
    
    if request.method == 'POST':
        name = customer.full_name
        customer.delete()
        messages.success(request, f'Customer {name} deleted successfully!')
        return redirect('customer_list')
    
    context = {
        'customer': customer,
    }
    
    return render(request, 'crm/customer_confirm_delete.html', context)

