# Base Template Setup Guide

## Overview

The master base template (`templates/base.html`) provides a professional navigation system with:
- Sticky header/navbar
- Collapsible sidebar
- Dark mode support
- Mobile-responsive design
- Keyboard shortcuts
- Full accessibility

## Features

### 1. Sticky Header/Navbar
- Logo/Brand on left
- Dynamic page title
- Global search bar (center)
- Dark mode toggle
- Notifications bell
- User profile dropdown

### 2. Collapsible Sidebar
- Navigation items with icons
- Active state highlighting
- Collapse/expand functionality
- Persists state in localStorage
- Mobile slide-in menu

### 3. Main Content Area
- Responsive padding
- Max-width: 1400px (centered)
- Smooth transitions

### 4. JavaScript Features
- Dark mode toggle with localStorage
- Sidebar collapse/expand
- Navbar scroll effect (blur on scroll)
- Mobile menu open/close
- User dropdown toggle
- Keyboard shortcuts:
  - ⌘/Ctrl + K: Open search
  - ⌘/Ctrl + B: Toggle sidebar
  - ⌘/Ctrl + /: Toggle dark mode

## URL Configuration

The template uses these URL names. Make sure they exist in your `urls.py`:

```python
# Required URLs
'dashboard'      # Main dashboard page
'customers'      # Customers list page
'deals'          # Deals list page
'analytics'      # Analytics page
'settings'       # Settings page
'profile'        # User profile page
'logout'         # Logout view

# Optional URLs (will gracefully handle if missing)
'google_login'   # Google OAuth login
'password_reset' # Password reset
```

### Example URL Configuration

```python
# In your main urls.py or app urls.py
from django.contrib.auth.views import LogoutView
from django.urls import path

urlpatterns = [
    path('', DashboardView.as_view(), name='dashboard'),
    path('customers/', CustomerListView.as_view(), name='customers'),
    path('deals/', DealListView.as_view(), name='deals'),
    path('analytics/', AnalyticsView.as_view(), name='analytics'),
    path('settings/', SettingsView.as_view(), name='settings'),
    path('profile/', ProfileView.as_view(), name='profile'),
    path('logout/', LogoutView.as_view(), name='logout'),
]
```

## Usage

### Extending the Base Template

In your page templates:

```django
{% extends "base.html" %}
{% load static %}

{% block page_title %}Customers{% endblock %}

{% block content %}
    <div class="container">
        <h1>Customers</h1>
        <!-- Your page content here -->
    </div>
{% endblock %}

{% block extra_head %}
    {# Page-specific CSS #}
    <style>
        /* Custom styles */
    </style>
{% endblock %}

{% block extra_scripts %}
    {# Page-specific JavaScript #}
    <script>
        // Custom scripts
    </script>
{% endblock %}
```

### Setting Active Navigation Item

The sidebar automatically highlights the active item based on the URL name. The template checks:

```django
{% if request.resolver_match.url_name == 'dashboard' %}active{% endif %}
{% if 'customer' in request.resolver_match.url_name %}active{% endif %}
```

You can customize this logic in the sidebar navigation items.

## Customization

### Change Logo

Replace the logo in the navbar:

```django
<a href="{% url 'dashboard' %}" class="navbar-logo">
    <img src="{% static 'images/logo.svg' %}" alt="CRM Logo">
    <span>Your Brand</span>
</a>
```

### Add Custom Navigation Items

Add items to the sidebar:

```django
<a href="{% url 'your-url' %}" class="nav-item">
    <span class="nav-icon"><i data-lucide="icon-name" class="w-5 h-5"></i></span>
    <span>Your Item</span>
</a>
```

### Customize Colors

The template uses CSS variables from the design system. Override in `extra_head`:

```django
{% block extra_head %}
<style>
    :root {
        --color-primary-600: #your-color;
    }
</style>
{% endblock %}
```

### Add Notification Count

Update the notification count in JavaScript:

```javascript
// In your page's extra_scripts block
NotificationManager.updateBadge(5); // Set count to 5
```

## Icons

The template uses Lucide Icons. Available icons:
- `home` - Dashboard
- `users` - Customers
- `briefcase` - Deals
- `bar-chart-2` - Analytics
- `settings` - Settings
- `search` - Search
- `sun` / `moon` - Theme toggle
- `bell` - Notifications
- `user` - Profile
- `log-out` - Logout
- `chevron-left` / `chevron-right` - Sidebar toggle
- `menu` - Mobile menu

Browse all icons: https://lucide.dev/icons/

## Responsive Breakpoints

- **Desktop (1024px+)**: Full sidebar, all navbar elements
- **Tablet (768px - 1023px)**: Collapsible sidebar, user name hidden
- **Mobile (<768px)**: Hamburger menu, sidebar overlay, simplified navbar

## Dark Mode

Dark mode is automatically supported via:
- CSS variables from design system
- `[data-theme="dark"]` attribute on `<html>`
- localStorage persistence
- System preference detection

## Accessibility

- Skip to content link
- ARIA labels on icon buttons
- Keyboard navigation support
- Focus indicators
- Screen reader friendly
- Semantic HTML5 tags

## Performance

- Debounced scroll events
- CSS transforms for animations (GPU accelerated)
- Lazy icon initialization
- Efficient event listeners
- Minimal repaints

## Troubleshooting

### Sidebar Not Collapsing
- Check JavaScript console for errors
- Verify `sidebar-toggle` button exists
- Check localStorage is enabled

### Dark Mode Not Working
- Verify `design-system.css` is loaded
- Check `data-theme` attribute on `<html>`
- Verify CSS variables are defined

### Icons Not Showing
- Ensure Lucide Icons script is loaded
- Check `lucide.createIcons()` is called
- Verify icon names are correct

### Mobile Menu Not Opening
- Check JavaScript console for errors
- Verify `mobile-menu-button` exists
- Ensure overlay element exists

### Active Navigation Not Highlighting
- Check URL name matches template logic
- Verify `request.resolver_match.url_name` is available
- Update active state conditions if needed

## Next Steps

1. **Configure URLs**: Add all required URL patterns
2. **Create Views**: Create views for each page
3. **Customize Branding**: Update logo and colors
4. **Add Search Modal**: Implement search functionality
5. **Add Notifications**: Connect notification system
6. **Test Responsive**: Test on multiple devices
7. **Test Accessibility**: Verify keyboard navigation and screen readers

## Example Page Template

```django
{% extends "base.html" %}
{% load static %}

{% block page_title %}Dashboard{% endblock %}

{% block content %}
<div class="space-y-6">
    <div class="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <h2 class="text-2xl font-semibold mb-4">Welcome Back!</h2>
        <p>Your dashboard content here.</p>
    </div>
</div>
{% endblock %}
```

The base template is ready to use and provides a solid foundation for all authenticated pages!

