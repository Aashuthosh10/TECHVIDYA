/* Modern UI JavaScript for Django-CRM */
/* Handles: Theme switching, Toast notifications, Smooth animations */

(function() {
    'use strict';

    // ============================================
    // Enhanced Theme Management
    // ============================================
    const ThemeManager = {
        init: function() {
            this.loadTheme();
            this.setupThemeToggle();
            this.setupSystemPreference();
        },

        loadTheme: function() {
            const savedTheme = localStorage.getItem('crm-theme');
            const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
            
            let theme = savedTheme || (systemPrefersDark ? 'dark' : 'light');
            
            // Check if Django admin already has a theme set
            const adminTheme = document.documentElement.getAttribute('data-theme');
            if (adminTheme && !savedTheme) {
                theme = adminTheme;
            }
            
            this.applyTheme(theme);
        },

        applyTheme: function(theme) {
            document.documentElement.setAttribute('data-theme', theme);
            localStorage.setItem('crm-theme', theme);
            
            // Update theme toggle icon visibility
            const icons = document.querySelectorAll('.theme-icon-when-auto, .theme-icon-when-light, .theme-icon-when-dark');
            icons.forEach(icon => {
                icon.style.display = 'none';
            });
            
            const activeIcon = document.querySelector(`.theme-icon-when-${theme}`);
            if (activeIcon) {
                activeIcon.style.display = 'block';
            }
        },

        toggleTheme: function() {
            const currentTheme = document.documentElement.getAttribute('data-theme') || 'light';
            const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
            this.applyTheme(newTheme);
            
            // Trigger custom event for other components
            document.dispatchEvent(new CustomEvent('themeChanged', { detail: { theme: newTheme } }));
        },

        setupThemeToggle: function() {
            const toggleButtons = document.querySelectorAll('.theme-toggle');
            toggleButtons.forEach(button => {
                button.addEventListener('click', (e) => {
                    e.preventDefault();
                    this.toggleTheme();
                });
            });
        },

        setupSystemPreference: function() {
            const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
            mediaQuery.addEventListener('change', (e) => {
                // Only auto-apply if user hasn't manually set a preference
                if (!localStorage.getItem('crm-theme')) {
                    this.applyTheme(e.matches ? 'dark' : 'light');
                }
            });
        }
    };

    // ============================================
    // Toast Notification System
    // ============================================
    const ToastManager = {
        show: function(message, type = 'info', duration = 5000) {
            const toast = this.createToast(message, type);
            document.body.appendChild(toast);
            
            // Trigger animation
            setTimeout(() => {
                toast.style.opacity = '1';
                toast.style.transform = 'translateX(0)';
            }, 10);
            
            // Auto remove
            setTimeout(() => {
                this.removeToast(toast);
            }, duration);
            
            return toast;
        },

        createToast: function(message, type) {
            const toast = document.createElement('div');
            toast.className = `modern-toast modern-toast-${type}`;
            
            const icon = this.getIcon(type);
            toast.innerHTML = `
                <span class="toast-icon">${icon}</span>
                <span class="toast-message">${message}</span>
                <button class="toast-close" aria-label="Close">&times;</button>
            `;
            
            // Close button
            const closeBtn = toast.querySelector('.toast-close');
            closeBtn.addEventListener('click', () => this.removeToast(toast));
            
            return toast;
        },

        getIcon: function(type) {
            const icons = {
                success: '✓',
                error: '✕',
                warning: '⚠',
                info: 'ℹ'
            };
            return icons[type] || icons.info;
        },

        removeToast: function(toast) {
            toast.style.opacity = '0';
            toast.style.transform = 'translateX(100%)';
            setTimeout(() => {
                if (toast.parentNode) {
                    toast.parentNode.removeChild(toast);
                }
            }, 300);
        },

        success: function(message, duration) {
            return this.show(message, 'success', duration);
        },

        error: function(message, duration) {
            return this.show(message, 'error', duration);
        },

        warning: function(message, duration) {
            return this.show(message, 'warning', duration);
        },

        info: function(message, duration) {
            return this.show(message, 'info', duration);
        }
    };

    // ============================================
    // Smooth Scroll Enhancement
    // ============================================
    const SmoothScroll = {
        init: function() {
            // Enhance skip to content link
            const skipLink = document.querySelector('.skip-to-content-link');
            if (skipLink) {
                skipLink.addEventListener('click', (e) => {
                    e.preventDefault();
                    const target = document.querySelector(skipLink.getAttribute('href'));
                    if (target) {
                        target.focus();
                        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }
                });
            }
        }
    };

    // ============================================
    // Form Enhancement
    // ============================================
    const FormEnhancer = {
        init: function() {
            // Add modern classes to form elements
            const inputs = document.querySelectorAll('input[type="text"], input[type="email"], input[type="password"], input[type="number"]');
            inputs.forEach(input => {
                if (!input.classList.contains('modern-input')) {
                    input.classList.add('modern-input');
                }
            });

            const selects = document.querySelectorAll('select');
            selects.forEach(select => {
                if (!select.classList.contains('modern-select')) {
                    select.classList.add('modern-select');
                }
            });

            const textareas = document.querySelectorAll('textarea');
            textareas.forEach(textarea => {
                if (!textarea.classList.contains('modern-textarea')) {
                    textarea.classList.add('modern-textarea');
                }
            });

            // Enhance submit buttons
            const submitButtons = document.querySelectorAll('input[type="submit"], button[type="submit"]');
            submitButtons.forEach(button => {
                if (!button.classList.contains('modern-btn') && !button.classList.contains('modern-btn-primary')) {
                    button.classList.add('modern-btn', 'modern-btn-primary');
                }
            });
        }
    };

    // ============================================
    // Table Enhancement
    // ============================================
    const TableEnhancer = {
        init: function() {
            const tables = document.querySelectorAll('table');
            tables.forEach(table => {
                if (!table.classList.contains('modern-table')) {
                    table.classList.add('modern-table');
                }
            });
        }
    };

    // ============================================
    // Card Enhancement
    // ============================================
    const CardEnhancer = {
        init: function() {
            // Convert modules to modern cards
            const modules = document.querySelectorAll('.module');
            modules.forEach(module => {
                if (!module.classList.contains('modern-card')) {
                    module.classList.add('modern-card');
                }
            });
        }
    };

    // ============================================
    // Initialize everything when DOM is ready
    // ============================================
    function init() {
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', init);
            return;
        }

        // Initialize all components
        ThemeManager.init();
        SmoothScroll.init();
        FormEnhancer.init();
        TableEnhancer.init();
        CardEnhancer.init();

        // Enhance Django messages to use toast system
        const messages = document.querySelectorAll('.messagelist li');
        messages.forEach(message => {
            const messageText = message.textContent.trim();
            const messageType = message.className || 'info';
            
            // Show toast for important messages
            if (messageType.includes('error') || messageType.includes('warning')) {
                const type = messageType.includes('error') ? 'error' : 'warning';
                ToastManager[type](messageText, type);
            }
        });
    }

    // Expose ToastManager globally for use in other scripts
    window.ToastManager = ToastManager;
    window.ThemeManager = ThemeManager;

    // Initialize
    init();
})();


