/* Enhanced Theme Toggle for Django CRM */
/* Beautiful dark mode with smooth transitions */

(function() {
    'use strict';

    const EnhancedThemeToggle = {
        init: function() {
            // Sync with existing ThemeManager if available
            if (window.ThemeManager) {
                // Enhance existing theme manager
                this.enhanceThemeManager();
            } else {
                // Standalone initialization
                this.initializeTheme();
            }
        },

        enhanceThemeManager: function() {
            // Listen for theme changes and apply dark mode enhancements
            document.addEventListener('themeChanged', (e) => {
                this.applyDarkModeEnhancements(e.detail.theme);
            });
            
            // Apply on initial load
            const currentTheme = document.documentElement.getAttribute('data-theme') || 'light';
            this.applyDarkModeEnhancements(currentTheme);
        },

        initializeTheme: function() {
            const savedTheme = localStorage.getItem('crm-theme');
            const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
            
            let theme = savedTheme || (systemPrefersDark ? 'dark' : 'light');
            this.applyTheme(theme);
            
            // Setup toggle buttons
            this.setupToggleButtons();
            
            // Listen for system preference changes
            window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
                if (!localStorage.getItem('crm-theme')) {
                    this.applyTheme(e.matches ? 'dark' : 'light');
                }
            });
        },

        applyTheme: function(theme) {
            document.documentElement.setAttribute('data-theme', theme);
            localStorage.setItem('crm-theme', theme);
            this.applyDarkModeEnhancements(theme);
            
            // Trigger custom event
            document.dispatchEvent(new CustomEvent('themeChanged', { detail: { theme } }));
        },

        applyDarkModeEnhancements: function(theme) {
            // Add subtle borders to cards in dark mode
            if (theme === 'dark') {
                document.body.classList.add('dark-mode-active');
                
                // Enhance glassmorphism in dark mode
                const glassCards = document.querySelectorAll('.glass-card');
                glassCards.forEach(card => {
                    card.style.background = 'rgba(26, 26, 26, 0.5)';
                });
            } else {
                document.body.classList.remove('dark-mode-active');
                
                const glassCards = document.querySelectorAll('.glass-card');
                glassCards.forEach(card => {
                    card.style.background = 'rgba(255, 255, 255, 0.1)';
                });
            }
        },

        setupToggleButtons: function() {
            const toggleButtons = document.querySelectorAll('.theme-toggle, [data-theme-toggle]');
            
            toggleButtons.forEach(button => {
                button.addEventListener('click', (e) => {
                    e.preventDefault();
                    const currentTheme = document.documentElement.getAttribute('data-theme') || 'light';
                    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
                    this.applyTheme(newTheme);
                });
            });
        },

        toggle: function() {
            const currentTheme = document.documentElement.getAttribute('data-theme') || 'light';
            const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
            this.applyTheme(newTheme);
        }
    };

    // Initialize when DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => EnhancedThemeToggle.init());
    } else {
        EnhancedThemeToggle.init();
    }

    // Expose globally
    window.EnhancedThemeToggle = EnhancedThemeToggle;
})();

