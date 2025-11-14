# Troubleshooting: Site Not Loading

## Quick Checks

### 1. Is the server running?
Check your terminal/command prompt. You should see:
```
Starting development server at http://127.0.0.1:8000/
```

If not, start it:
```bash
cd django-crm
python manage.py runserver
```

### 2. Are you logged in?
The test page requires staff access. Make sure you:
- Are logged in to Django admin
- Have staff status (is_staff = True)

### 3. Try these URLs:

**Option 1: Test page (requires login)**
```
http://localhost:8000/en/123/test-base/
```

**Option 2: AI Dashboard (if you have access)**
```
http://localhost:8000/en/123/ai/dashboard/
```

**Option 3: Django Admin (to verify login)**
```
http://localhost:8000/456-admin/
```
(Replace `456-admin` with your `SECRET_ADMIN_PREFIX` from settings.py)

### 4. Check Browser Console
Press F12 and check for errors:
- Red errors in Console tab
- Failed requests in Network tab

### 5. Common Issues:

**404 Not Found:**
- URL might be wrong
- Check `SECRET_CRM_PREFIX` in settings.py (should be `123/`)
- Make sure you're using the correct language code (`en`)

**403 Forbidden / Redirect to Login:**
- You're not logged in
- You don't have staff status
- Log in at `/456-admin/` first

**500 Internal Server Error:**
- Check terminal for Python errors
- Check browser console (F12)
- Template syntax error

**Blank Page:**
- Check browser console (F12) for JavaScript errors
- CSS/JS files not loading
- Check Network tab for failed requests

### 6. Verify Files Exist:
- `templates/base.html` ✓
- `templates/test_base.html` ✓
- `static/css/design-system.css` ✓
- `static/css/base.css` ✓

### 7. Restart Server:
Sometimes a restart helps:
1. Stop server (Ctrl+C)
2. Start again: `python manage.py runserver`

### 8. Clear Browser Cache:
- Hard refresh: `Ctrl+Shift+R` (Windows) or `Cmd+Shift+R` (Mac)
- Or clear browser cache completely

## Still Not Working?

1. **Check terminal output** - Look for error messages
2. **Check browser console** (F12) - Look for JavaScript errors
3. **Try a different browser** - Rule out browser-specific issues
4. **Check Django logs** - Look in terminal where server is running

## Quick Test:

Try accessing Django admin first:
```
http://localhost:8000/456-admin/
```

If that works, you're logged in. Then try:
```
http://localhost:8000/en/123/test-base/
```

If admin doesn't work, you need to log in first!

