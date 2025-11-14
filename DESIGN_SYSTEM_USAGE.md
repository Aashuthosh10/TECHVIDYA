# Design System Usage Guide

## Overview

This design system provides a professional, consistent styling foundation for the Django CRM project, inspired by Apple.com and Google Material Design.

## File Structure

```
static/css/
├── design-system.css  # CSS custom properties (variables)
└── base.css           # Tailwind directives + base styles

tailwind.config.js     # Tailwind configuration

templates/includes/
└── head.html          # Head include with meta tags and CSS links
```

## Quick Start

### 1. Include the Head Template

In your base template, include the head.html:

```django
{% include "includes/head.html" %}
```

This will load:
- Meta tags
- Google Fonts (Inter & Poppins)
- Design system CSS variables
- Tailwind CSS base styles
- Favicon

### 2. Using CSS Variables

Access design system values via CSS custom properties:

```css
.my-card {
  background-color: var(--color-bg-secondary);
  color: var(--color-text-primary);
  padding: var(--spacing-lg);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-md);
}
```

### 3. Using Tailwind Classes

Use Tailwind utility classes with the design system:

```html
<div class="bg-secondary text-primary p-lg rounded-lg shadow-md">
  <h1 class="font-display text-primary-600">Welcome</h1>
  <p class="text-secondary">This is a card using the design system.</p>
</div>
```

## Color Usage

### Primary Colors
- `primary-600` (#2563EB): Main brand color, primary actions
- `primary-500`: Hover states
- `primary-100`: Light backgrounds
- `primary-900`: Dark text on light backgrounds

### Semantic Colors
- `text-primary`: Main content text
- `text-secondary`: Supporting text
- `bg-primary`: Main background
- `bg-secondary`: Card/surface backgrounds

### Tailwind Usage
```html
<div class="bg-primary-600 text-white">Primary Button</div>
<div class="text-success-600">Success Message</div>
<div class="text-danger-600">Error Message</div>
```

## Spacing Scale

Use the 8px-based spacing scale:

```html
<!-- Tailwind Classes -->
<div class="p-xs">4px padding</div>
<div class="p-sm">8px padding</div>
<div class="p-md">16px padding</div>
<div class="p-lg">24px padding</div>
<div class="p-xl">32px padding</div>
<div class="p-2xl">48px padding</div>

<!-- CSS Variables -->
<div style="padding: var(--spacing-lg);">24px padding</div>
```

## Typography

### Font Classes
```html
<h1 class="font-display">Display Text (48px)</h1>
<h1 class="font-h1">Heading 1 (36px)</h1>
<h2 class="font-h2">Heading 2 (24px)</h2>
<h3 class="font-h3">Heading 3 (20px)</h3>
<p class="font-body">Body text (16px)</p>
<p class="font-small">Small text (14px)</p>
<p class="font-tiny">Tiny text (12px)</p>
```

### Tailwind Font Sizes
```html
<h1 class="text-h1">Heading 1</h1>
<p class="text-body">Body text</p>
```

## Border Radius

```html
<div class="rounded-sm">4px radius</div>
<div class="rounded-md">8px radius</div>
<div class="rounded-lg">12px radius</div>
<div class="rounded-xl">16px radius</div>
<div class="rounded-2xl">24px radius</div>
<div class="rounded-full">Full circle</div>
```

## Shadows

```html
<div class="shadow-sm">Subtle shadow</div>
<div class="shadow-md">Standard shadow</div>
<div class="shadow-lg">Prominent shadow</div>
<div class="shadow-xl">Large shadow</div>
<div class="shadow-2xl">Maximum shadow</div>
```

## Dark Mode

The design system automatically supports dark mode via:
- System preference: `@media (prefers-color-scheme: dark)`
- Manual toggle: `[data-theme="dark"]` or `.dark` class

### Toggle Dark Mode
```javascript
// Toggle dark mode
document.documentElement.setAttribute('data-theme', 'dark');
// or
document.documentElement.classList.add('dark');
```

## Animations

Custom animations are available:

```html
<div class="animate-fade-in">Fades in</div>
<div class="animate-slide-up">Slides up</div>
<div class="animate-slide-down">Slides down</div>
```

## Examples

### Card Component
```html
<div class="bg-secondary rounded-lg shadow-md p-lg">
  <h2 class="font-h2 text-primary mb-md">Card Title</h2>
  <p class="text-secondary">Card content goes here.</p>
</div>
```

### Button
```html
<button class="bg-primary-600 text-white px-lg py-md rounded-md hover:bg-primary-700 transition-base">
  Click Me
</button>
```

### Input Field
```html
<input 
  type="text" 
  class="w-full px-md py-sm border border-default rounded-md focus:border-focus focus:ring-2 focus:ring-primary-100"
  placeholder="Enter text..."
>
```

## Best Practices

1. **Use semantic color names**: `text-primary` not `text-gray-900`
2. **Consistent spacing**: Use the spacing scale (xs, sm, md, lg, xl, 2xl)
3. **Typography hierarchy**: Use display → h1 → h2 → h3 → body → small
4. **Shadows sparingly**: Use shadows to create depth, not everywhere
5. **Dark mode**: Test both light and dark modes
6. **Accessibility**: Ensure 4.5:1 contrast ratio minimum
7. **Mobile-first**: Design for mobile, enhance for desktop

## Integration with Existing CSS

The design system works alongside existing CSS files:
- `static/common/css/modern-ui.css` - Can use design system variables
- `static/common/css/components.css` - Can use design system variables
- `static/common/css/animations.css` - Can use design system variables

## Troubleshooting

### CSS Variables Not Working
- Ensure `design-system.css` loads before `base.css`
- Check that variables are defined in `:root` or `[data-theme="dark"]`

### Tailwind Classes Not Working
- Verify `tailwind.config.js` is in project root
- Check that content paths include your template directories
- Ensure Tailwind CDN or build process is running

### Dark Mode Not Working
- Check that `darkMode: 'class'` is set in `tailwind.config.js`
- Verify `[data-theme="dark"]` or `.dark` class is on `<html>` or `<body>`

## Resources

- [Tailwind CSS Documentation](https://tailwindcss.com/docs)
- [CSS Custom Properties](https://developer.mozilla.org/en-US/docs/Web/CSS/Using_CSS_custom_properties)
- [WCAG Contrast Guidelines](https://www.w3.org/WAI/WCAG21/Understanding/contrast-minimum.html)

