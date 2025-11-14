/**
 * ============================================================================
 * DARK MODE THEME CONTROLLER
 * ============================================================================
 * 
 * Handles theme switching, persistence, and system preference detection
 * Features:
 * - Smooth transitions without flashing
 * - Persist user preference in localStorage
 * - Respect system preferences (prefers-color-scheme)
 * - Keyboard shortcut (⌘/Ctrl + D)
 * - Screen reader announcements
 * - Meta theme-color updates for mobile browsers
 * 
 * ============================================================================
 */

class ThemeController {
  constructor() {
    this.theme = 'light';
    this.toggleBtn = document.getElementById('theme-toggle');
    this.sunIcon = document.getElementById('theme-icon-sun');
    this.moonIcon = document.getElementById('theme-icon-moon');
    
    this.init();
  }
  
  init() {
    // Remove no-transitions class after page load
    window.addEventListener('load', () => {
      document.body.classList.remove('no-transitions');
    });
    
    // Add no-transitions class initially to prevent flash
    document.body.classList.add('no-transitions');
    
    // Load saved theme or detect system preference
    this.loadTheme();
    
    // Set up toggle button listener
    if (this.toggleBtn) {
      this.toggleBtn.addEventListener('click', () => this.toggleTheme());
    }
    
    // Listen for system theme changes
    this.watchSystemTheme();
    
    // Keyboard shortcut: ⌘/Ctrl + D
    this.setupKeyboardShortcut();
  }
  
  loadTheme() {
    // Priority: localStorage > system preference > default (light)
    const savedTheme = localStorage.getItem('theme');
    const systemTheme = window.matchMedia('(prefers-color-scheme: dark)').matches 
      ? 'dark' 
      : 'light';
    
    this.theme = savedTheme || systemTheme;
    this.applyTheme(this.theme, false); // false = no transition on load
  }
  
  toggleTheme() {
    this.theme = this.theme === 'light' ? 'dark' : 'light';
    this.applyTheme(this.theme, true); // true = animate transition
    this.saveTheme();
    
    // Announce to screen readers
    this.announceThemeChange();
  }
  
  applyTheme(theme, animate = true) {
    const html = document.documentElement;
    
    if (!animate) {
      html.classList.add('no-transitions');
    }
    
    // Set theme attribute
    html.setAttribute('data-theme', theme);
    
    // Update toggle button icons
    this.updateIcons(theme);
    
    // Update meta theme-color for mobile browsers
    this.updateMetaThemeColor(theme);
    
    if (!animate) {
      // Force reflow
      html.offsetHeight;
      
      // Remove no-transitions after a short delay
      setTimeout(() => {
        html.classList.remove('no-transitions');
      }, 50);
    }
  }
  
  updateIcons(theme) {
    if (!this.sunIcon || !this.moonIcon) return;
    
    if (theme === 'dark') {
      // Show moon icon, hide sun
      this.sunIcon.style.opacity = '0';
      this.sunIcon.style.transform = 'rotate(180deg)';
      this.sunIcon.classList.add('hidden');
      
      this.moonIcon.style.opacity = '1';
      this.moonIcon.style.transform = 'rotate(0deg)';
      this.moonIcon.classList.remove('hidden');
    } else {
      // Show sun icon, hide moon
      this.sunIcon.style.opacity = '1';
      this.sunIcon.style.transform = 'rotate(0deg)';
      this.sunIcon.classList.remove('hidden');
      
      this.moonIcon.style.opacity = '0';
      this.moonIcon.style.transform = 'rotate(-180deg)';
      this.moonIcon.classList.add('hidden');
    }
  }
  
  saveTheme() {
    localStorage.setItem('theme', this.theme);
  }
  
  watchSystemTheme() {
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    
    // Use addEventListener if supported, otherwise use addListener
    if (mediaQuery.addEventListener) {
      mediaQuery.addEventListener('change', (e) => {
        // Only auto-switch if user hasn't manually set a preference
        if (!localStorage.getItem('theme')) {
          this.theme = e.matches ? 'dark' : 'light';
          this.applyTheme(this.theme, true);
        }
      });
    } else {
      // Fallback for older browsers
      mediaQuery.addListener((e) => {
        if (!localStorage.getItem('theme')) {
          this.theme = e.matches ? 'dark' : 'light';
          this.applyTheme(this.theme, true);
        }
      });
    }
  }
  
  updateMetaThemeColor(theme) {
    const metaThemeColor = document.querySelector('meta[name="theme-color"]');
    const color = theme === 'dark' ? '#0A0A0A' : '#FFFFFF';
    
    if (metaThemeColor) {
      metaThemeColor.setAttribute('content', color);
    } else {
      // Create meta tag if it doesn't exist
      const meta = document.createElement('meta');
      meta.name = 'theme-color';
      meta.content = color;
      document.getElementsByTagName('head')[0].appendChild(meta);
    }
  }
  
  setupKeyboardShortcut() {
    document.addEventListener('keydown', (e) => {
      // ⌘/Ctrl + D to toggle dark mode
      if ((e.metaKey || e.ctrlKey) && e.key === 'd') {
        e.preventDefault();
        this.toggleTheme();
      }
    });
  }
  
  announceThemeChange() {
    const announcement = document.createElement('div');
    announcement.setAttribute('role', 'status');
    announcement.setAttribute('aria-live', 'polite');
    announcement.className = 'sr-only'; // Screen reader only
    announcement.textContent = `Theme changed to ${this.theme} mode`;
    
    document.body.appendChild(announcement);
    
    setTimeout(() => announcement.remove(), 1000);
  }
}

// Initialize theme controller when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    window.themeController = new ThemeController();
  });
} else {
  window.themeController = new ThemeController();
}

// Export for module systems
if (typeof module !== 'undefined' && module.exports) {
  module.exports = ThemeController;
}

