# Base.js Verification Guide

## ✅ Setup Complete

The JavaScript file has been created and linked:
- **File**: `static/js/base.js` ✓
- **Linked in**: `templates/base.html` ✓
- **Django Check**: Passed ✓

## 🧪 How to Test

1. **Start/Check Server**:
   ```bash
   cd django-crm
   python manage.py runserver
   ```

2. **Visit Test Page**:
   ```
   http://localhost:8000/en/123/test-base/
   ```
   (Must be logged in as staff user)

3. **Open Browser Console** (F12):
   - Look for: `"Base template JavaScript initialized"`
   - No red errors should appear

## 🎯 Test Each Feature

### 1. Dark Mode Toggle
- Click sun/moon icon in navbar
- Page should switch themes smoothly
- Check localStorage: `localStorage.getItem('crm-theme')`

### 2. Sidebar Collapse
- Click collapse button at bottom of sidebar
- Sidebar should shrink to 64px width
- Main content should adjust margin
- State saved in localStorage

### 3. Mobile Menu
- Resize browser to < 768px width
- Click hamburger menu (☰)
- Sidebar should slide in from left
- Click overlay to close
- Press Escape to close

### 4. Navbar Scroll Effect
- Scroll down the page
- Navbar should get blur effect and shadow
- Scroll back up - effects should disappear

### 5. Profile Dropdown
- Click your avatar in navbar
- Dropdown menu should appear
- Click outside to close
- Press Escape to close

### 6. Keyboard Shortcuts
- `Ctrl+K` (or `Cmd+K` on Mac): Focus search
- `Ctrl+B` (or `Cmd+B` on Mac): Toggle sidebar
- `Ctrl+D` (or `Cmd+D` on Mac): Toggle dark mode
- `Escape`: Close all menus

### 7. Active Navigation
- Navigate to different pages
- Current page nav item should be highlighted
- Should have left border accent

### 8. Notifications
- In browser console, run:
  ```javascript
  BaseTemplate.Notifications.updateBadge(5);
  ```
- Badge should appear with count
- Should pulse animation

## 🔍 Debugging

### Check if JavaScript Loaded:
```javascript
// In browser console
console.log(typeof BaseTemplate);
// Should output: "object"
```

### Check Managers:
```javascript
BaseTemplate.DarkMode.toggle();
BaseTemplate.Sidebar.toggle();
BaseTemplate.MobileMenu.open();
```

### Check Utilities:
```javascript
BaseTemplate.utils.getTheme();
BaseTemplate.utils.isMobile();
```

## ❌ Troubleshooting

### JavaScript Not Loading?
1. Check browser console (F12) for 404 errors
2. Verify file exists: `static/js/base.js`
3. Check Django static files: `python manage.py collectstatic`
4. Hard refresh: `Ctrl+Shift+R`

### Features Not Working?
1. Check console for JavaScript errors
2. Verify element IDs match:
   - `theme-toggle` (dark mode button)
   - `sidebar` (sidebar element)
   - `mobile-menu-button` (hamburger)
   - `user-profile` (profile dropdown)

### Icons Not Showing?
1. Check if Lucide Icons CDN loaded
2. Run in console: `typeof lucide`
3. Should output: "object"

## 📝 Expected Console Output

When page loads, you should see:
```
Base template JavaScript initialized
```

No errors should appear.

## ✅ Success Indicators

- ✅ Dark mode toggles smoothly
- ✅ Sidebar collapses/expands
- ✅ Mobile menu slides in/out
- ✅ Navbar gets blur on scroll
- ✅ Dropdown opens/closes
- ✅ Keyboard shortcuts work
- ✅ Active nav item highlighted
- ✅ No console errors

Everything is ready to test! 🚀

