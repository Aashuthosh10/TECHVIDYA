# How to See the New Base Template Changes

## Quick Test

1. **Start your Django server** (if not running):
   ```bash
   python manage.py runserver
   ```

2. **Visit the test page**:
   ```
   http://localhost:8000/en/123/test-base/
   ```
   (Replace `123` with your `SECRET_CRM_PREFIX` from settings.py)

3. **You should see**:
   - New sticky navbar at the top
   - Sidebar on the left with navigation
   - Dark mode toggle
   - User profile dropdown
   - Modern, clean design

## Update Existing Pages

To see the new template on your existing pages, you need to update them to extend `base.html`:

### Example: Update Dashboard

**Before:**
```django
{% extends "admin/base_site.html" %}
```

**After:**
```django
{% extends "base.html" %}
{% block page_title %}AI Dashboard{% endblock %}
```

### Steps:

1. Open `ai/templates/ai/dashboard.html`
2. Change the first line from:
   ```django
   {% extends "admin/base_site.html" %}
   ```
   to:
   ```django
   {% extends "base.html" %}
   ```
3. Add the page title block:
   ```django
   {% block page_title %}AI Dashboard{% endblock %}
   ```
4. Move your content into the `{% block content %}` section
5. Save and refresh the page

## Troubleshooting

### Still seeing old design?

1. **Clear browser cache**: Press `Ctrl+Shift+R` (Windows) or `Cmd+Shift+R` (Mac)
2. **Check template path**: Make sure `templates/base.html` exists
3. **Check static files**: Run `python manage.py collectstatic` if needed
4. **Restart server**: Stop and restart Django development server

### Template not found error?

1. Check `TEMPLATES` setting in `settings.py` includes your templates directory
2. Verify `templates/base.html` exists in the project root

### Sidebar not showing?

1. Check browser console for JavaScript errors (F12)
2. Make sure Lucide Icons script is loading
3. Verify Alpine.js is loaded

### Dark mode not working?

1. Check if `design-system.css` is loaded
2. Verify CSS variables are defined
3. Check browser console for errors

## Quick Checklist

- [ ] Django server is running
- [ ] Visited test page: `/test-base/`
- [ ] Can see navbar and sidebar
- [ ] Dark mode toggle works
- [ ] Sidebar collapse/expand works
- [ ] Updated existing pages to use `base.html`

## Next Steps

Once you see the test page working:

1. Update your dashboard: `ai/templates/ai/dashboard.html`
2. Update other pages to use the new base template
3. Configure URLs for sidebar navigation items
4. Customize branding and colors
5. Add your actual content

## Need Help?

If you're still not seeing changes:
1. Check the browser console (F12) for errors
2. Verify all files were created correctly
3. Make sure you're logged in as a staff user
4. Try the test page first to verify everything works

