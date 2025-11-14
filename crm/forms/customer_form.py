"""
Customer Form for CRM
Form for creating and updating customers (contacts)
"""

from django import forms
from django.utils.translation import gettext_lazy as _

from crm.models import Contact, Company


class CustomerForm(forms.ModelForm):
    """Form for creating and updating customers (contacts)"""
    
    class Meta:
        model = Contact
        fields = [
            'first_name', 'last_name', 'email', 'phone', 'mobile',
            'company', 'country', 'city', 'address',
            'lead_source', 'description', 'title'
        ]
        widgets = {
            'first_name': forms.TextInput(attrs={
                'class': 'form-input',
                'placeholder': ' ',
                'required': True
            }),
            'last_name': forms.TextInput(attrs={
                'class': 'form-input',
                'placeholder': ' ',
                'required': True
            }),
            'email': forms.EmailInput(attrs={
                'class': 'form-input',
                'placeholder': ' ',
                'required': True
            }),
            'phone': forms.TextInput(attrs={
                'class': 'form-input',
                'placeholder': ' '
            }),
            'company': forms.Select(attrs={
                'class': 'form-select',
                'required': True
            }),
            'country': forms.Select(attrs={
                'class': 'form-select'
            }),
            'city': forms.Select(attrs={
                'class': 'form-select'
            }),
            'address': forms.Textarea(attrs={
                'class': 'form-textarea',
                'rows': 3,
                'placeholder': 'Enter address...'
            }),
            'lead_source': forms.Select(attrs={
                'class': 'form-select'
            }),
            'title': forms.TextInput(attrs={
                'class': 'form-input',
                'placeholder': 'e.g., CEO, Manager'
            }),
            'mobile': forms.TextInput(attrs={
                'class': 'form-input',
                'placeholder': ' '
            }),
            'description': forms.Textarea(attrs={
                'class': 'form-textarea',
                'rows': 4,
                'placeholder': 'Add any notes about this customer...'
            }),
        }
    
    def __init__(self, *args, **kwargs):
        user = kwargs.pop('user', None)
        super().__init__(*args, **kwargs)
        
        # Filter companies to only show user's companies
        if user:
            self.fields['company'].queryset = Company.objects.filter(
                owner=user
            ).order_by('full_name')
        else:
            self.fields['company'].queryset = Company.objects.none()
        
        # Make company required
        self.fields['company'].required = True
        
        # Add labels
        self.fields['first_name'].label = _('First Name')
        self.fields['last_name'].label = _('Last Name')
        self.fields['email'].label = _('Email')
        self.fields['phone'].label = _('Phone')
        self.fields['company'].label = _('Company')
        self.fields['country'].label = _('Country')
        self.fields['city'].label = _('City')
        self.fields['address'].label = _('Address')
        self.fields['lead_source'].label = _('Lead Source')
        self.fields['description'].label = _('Description')
        self.fields['title'].label = _('Title/Position')
        self.fields['mobile'].label = _('Mobile Phone')
    
    def clean_email(self):
        email = self.cleaned_data.get('email')
        
        # Check if email already exists (excluding current instance)
        qs = Contact.objects.filter(email=email)
        if self.instance.pk:
            qs = qs.exclude(pk=self.instance.pk)
        
        if qs.exists():
            raise forms.ValidationError(_('A contact with this email already exists.'))
        
        return email

