/**
 * ============================================================================
 * BASE TEMPLATE JAVASCRIPT
 * ============================================================================
 * 
 * Comprehensive JavaScript for base.html template
 * Handles: dark mode, sidebar, mobile menu, navbar, dropdowns, shortcuts
 * 
 * @file static/js/base.js
 * @version 1.0.0
 * ============================================================================
 */

(function() {
    'use strict';

    // ============================================================================
    // UTILITY FUNCTIONS
    // ============================================================================

    /**
     * Debounce function to limit how often a function can be called
     * @param {Function} func - Function to debounce
     * @param {number} wait - Wait time in milliseconds
     * @returns {Function} Debounced function
     */
    function debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    }

    /**
     * Check if device is mobile
     * @returns {boolean} True if mobile device
     */
    function isMobile() {
        return window.innerWidth <= 767;
    }

    /**
     * Get current theme from localStorage or system preference
     * @returns {string} 'light' or 'dark'
     */
    function getTheme() {
        const saved = localStorage.getItem('crm-theme');
        if (saved) return saved;
        
        const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        return systemPrefersDark ? 'dark' : 'light';
    }

    /**
     * Set theme and persist to localStorage
     * @param {string} theme - 'light' or 'dark'
     */
    function setTheme(theme) {
        document.documentElement.setAttribute('data-theme', theme);
        localStorage.setItem('crm-theme', theme);
        
        // Dispatch custom event for other scripts
        document.dispatchEvent(new CustomEvent('themeChanged', { 
            detail: { theme: theme } 
        }));
    }

    /**
     * Trap focus within an element (for modals)
     * @param {HTMLElement} element - Element to trap focus in
     */
    function trapFocus(element) {
        const focusableElements = element.querySelectorAll(
            'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        
        const firstElement = focusableElements[0];
        const lastElement = focusableElements[focusableElements.length - 1];

        element.addEventListener('keydown', function(e) {
            if (e.key !== 'Tab') return;

            if (e.shiftKey) {
                if (document.activeElement === firstElement) {
                    e.preventDefault();
                    lastElement.focus();
                }
            } else {
                if (document.activeElement === lastElement) {
                    e.preventDefault();
                    firstElement.focus();
                }
            }
        });
    }

    /**
     * Announce to screen readers (accessibility)
     * @param {string} message - Message to announce
     */
    function announceToScreenReader(message) {
        const announcement = document.createElement('div');
        announcement.setAttribute('role', 'status');
        announcement.setAttribute('aria-live', 'polite');
        announcement.setAttribute('aria-atomic', 'true');
        announcement.className = 'sr-only';
        announcement.textContent = message;
        document.body.appendChild(announcement);
        
        setTimeout(() => {
            document.body.removeChild(announcement);
        }, 1000);
    }

    // ============================================================================
    // DARK MODE MANAGER
    // ============================================================================

    const DarkModeManager = {
        /**
         * Initialize dark mode functionality
         */
        init: function() {
            this.loadTheme();
            this.setupToggle();
            this.setupSystemPreference();
        },

        /**
         * Load saved theme or use system preference
         */
        loadTheme: function() {
            const theme = getTheme();
            this.applyTheme(theme);
        },

        /**
         * Apply theme to document
         * @param {string} theme - 'light' or 'dark'
         */
        applyTheme: function(theme) {
            setTheme(theme);
            this.updateIcon(theme);
        },

        /**
         * Update theme toggle icon
         * @param {string} theme - Current theme
         */
        updateIcon: function(theme) {
            const sunIcon = document.getElementById('theme-icon-sun');
            const moonIcon = document.getElementById('theme-icon-moon');
            
            if (!sunIcon || !moonIcon) return;

            if (theme === 'dark') {
                sunIcon.classList.add('hidden');
                moonIcon.classList.remove('hidden');
            } else {
                sunIcon.classList.remove('hidden');
                moonIcon.classList.add('hidden');
            }
        },

        /**
         * Toggle between light and dark mode
         */
        toggle: function() {
            const currentTheme = getTheme();
            const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
            this.applyTheme(newTheme);
            announceToScreenReader(`Switched to ${newTheme} mode`);
        },

        /**
         * Setup theme toggle button
         */
        setupToggle: function() {
            // Try both possible IDs
            const toggle = document.getElementById('theme-toggle') || document.getElementById('dark-mode-toggle');
            if (!toggle) return;

            toggle.addEventListener('click', () => {
                this.toggle();
            });
        },

        /**
         * Listen for system preference changes
         */
        setupSystemPreference: function() {
            const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
            mediaQuery.addEventListener('change', (e) => {
                // Only auto-switch if user hasn't set a preference
                if (!localStorage.getItem('crm-theme')) {
                    this.applyTheme(e.matches ? 'dark' : 'light');
                }
            });
        }
    };

    // ============================================================================
    // SIDEBAR MANAGER
    // ============================================================================

    const SidebarManager = {
        /**
         * Initialize sidebar functionality
         */
        init: function() {
            this.loadState();
            this.setupToggle();
            this.updateMainContent();
        },

        /**
         * Load collapsed state from localStorage
         */
        loadState: function() {
            const saved = localStorage.getItem('sidebar-collapsed');
            if (saved === 'true') {
                this.collapse();
            }
        },

        /**
         * Collapse sidebar
         */
        collapse: function() {
            const sidebar = document.getElementById('sidebar');
            if (!sidebar) return;

            sidebar.classList.add('collapsed');
            localStorage.setItem('sidebar-collapsed', 'true');
            this.updateIcon(true);
            this.updateMainContent();
        },

        /**
         * Expand sidebar
         */
        expand: function() {
            const sidebar = document.getElementById('sidebar');
            if (!sidebar) return;

            sidebar.classList.remove('collapsed');
            localStorage.setItem('sidebar-collapsed', 'false');
            this.updateIcon(false);
            this.updateMainContent();
        },

        /**
         * Toggle sidebar state
         */
        toggle: function() {
            const sidebar = document.getElementById('sidebar');
            if (!sidebar) return;

            if (sidebar.classList.contains('collapsed')) {
                this.expand();
            } else {
                this.collapse();
            }
        },

        /**
         * Update sidebar toggle icon
         * @param {boolean} collapsed - Whether sidebar is collapsed
         */
        updateIcon: function(collapsed) {
            const icon = document.getElementById('sidebar-toggle-icon');
            if (!icon) return;

            // Update Lucide icon if available
            if (typeof lucide !== 'undefined') {
                icon.setAttribute('data-lucide', collapsed ? 'chevron-right' : 'chevron-left');
                try {
                    lucide.createIcons();
                } catch (e) {
                    console.warn('Failed to update sidebar icon:', e);
                }
            }
        },

        /**
         * Update main content margin based on sidebar state
         */
        updateMainContent: function() {
            if (isMobile()) return; // Don't adjust margin on mobile

            const sidebar = document.getElementById('sidebar');
            const mainContent = document.getElementById('main-content');
            
            if (!sidebar || !mainContent) return;

            const isCollapsed = sidebar.classList.contains('collapsed');
            const sidebarWidth = isCollapsed ? 64 : 240;
            
            mainContent.style.marginLeft = `${sidebarWidth}px`;
        },

        /**
         * Setup sidebar toggle button
         */
        setupToggle: function() {
            const toggle = document.getElementById('sidebar-toggle');
            if (!toggle) return;

            toggle.addEventListener('click', () => {
                this.toggle();
            });
        }
    };

    // ============================================================================
    // MOBILE MENU MANAGER
    // ============================================================================

    const MobileMenuManager = {
        /**
         * Initialize mobile menu functionality
         */
        init: function() {
            this.setupToggle();
            this.setupOverlay();
            this.setupEscapeKey();
        },

        /**
         * Open mobile menu
         */
        open: function() {
            const sidebar = document.getElementById('sidebar');
            const overlay = document.getElementById('mobile-overlay');
            
            if (!sidebar || !overlay) return;

            sidebar.classList.add('mobile-open');
            overlay.classList.add('open');
            document.body.style.overflow = 'hidden';

            // Focus first menu item for accessibility
            const firstNavItem = sidebar.querySelector('.nav-item');
            if (firstNavItem) {
                setTimeout(() => firstNavItem.focus(), 100);
            }

            announceToScreenReader('Mobile menu opened');
        },

        /**
         * Close mobile menu
         */
        close: function() {
            const sidebar = document.getElementById('sidebar');
            const overlay = document.getElementById('mobile-overlay');
            
            if (!sidebar || !overlay) return;

            sidebar.classList.remove('mobile-open');
            overlay.classList.remove('open');
            document.body.style.overflow = '';

            // Return focus to menu button
            const menuButton = document.getElementById('mobile-menu-button');
            if (menuButton) {
                menuButton.focus();
            }

            announceToScreenReader('Mobile menu closed');
        },

        /**
         * Toggle mobile menu
         */
        toggle: function() {
            const sidebar = document.getElementById('sidebar');
            if (!sidebar) return;

            if (sidebar.classList.contains('mobile-open')) {
                this.close();
            } else {
                this.open();
            }
        },

        /**
         * Setup hamburger menu button
         */
        setupToggle: function() {
            const button = document.getElementById('mobile-menu-button');
            if (!button) return;

            button.addEventListener('click', () => {
                this.toggle();
            });
        },

        /**
         * Setup overlay click to close
         */
        setupOverlay: function() {
            const overlay = document.getElementById('mobile-overlay');
            if (!overlay) return;

            overlay.addEventListener('click', () => {
                this.close();
            });
        },

        /**
         * Setup Escape key to close
         */
        setupEscapeKey: function() {
            document.addEventListener('keydown', (e) => {
                if (e.key === 'Escape') {
                    const sidebar = document.getElementById('sidebar');
                    if (sidebar && sidebar.classList.contains('mobile-open')) {
                        this.close();
                    }
                }
            });
        }
    };

    // ============================================================================
    // NAVBAR SCROLL MANAGER
    // ============================================================================

    const NavbarScrollManager = {
        /**
         * Initialize navbar scroll effects
         */
        init: function() {
            this.setupScroll();
        },

        /**
         * Setup scroll event listener with debouncing
         */
        setupScroll: function() {
            const navbar = document.getElementById('navbar');
            if (!navbar) return;

            const handleScroll = debounce(() => {
                if (window.scrollY > 50) {
                    navbar.classList.add('scrolled');
                } else {
                    navbar.classList.remove('scrolled');
                }
            }, 10);

            window.addEventListener('scroll', handleScroll, { passive: true });
        }
    };

    // ============================================================================
    // DROPDOWN MANAGER
    // ============================================================================

    const DropdownManager = {
        /**
         * Initialize dropdown functionality
         */
        init: function() {
            this.setupProfileDropdown();
        },

        /**
         * Setup user profile dropdown
         */
        setupProfileDropdown: function() {
            const profile = document.getElementById('user-profile');
            const dropdown = document.getElementById('user-dropdown');
            
            if (!profile || !dropdown) return;

            // Toggle dropdown on profile click
            profile.addEventListener('click', (e) => {
                e.stopPropagation();
                dropdown.classList.toggle('open');
                
                if (dropdown.classList.contains('open')) {
                    // Focus first item for keyboard navigation
                    const firstItem = dropdown.querySelector('.dropdown-item');
                    if (firstItem) {
                        setTimeout(() => firstItem.focus(), 100);
                    }
                }
            });

            // Close when clicking outside
            document.addEventListener('click', (e) => {
                if (!profile.contains(e.target)) {
                    dropdown.classList.remove('open');
                }
            });

            // Close on Escape key
            document.addEventListener('keydown', (e) => {
                if (e.key === 'Escape' && dropdown.classList.contains('open')) {
                    dropdown.classList.remove('open');
                    profile.focus(); // Return focus to profile button
                }
            });

            // Close when clicking a dropdown item
            dropdown.querySelectorAll('.dropdown-item').forEach(item => {
                item.addEventListener('click', () => {
                    dropdown.classList.remove('open');
                });
            });
        }
    };

    // ============================================================================
    // KEYBOARD SHORTCUTS MANAGER
    // ============================================================================

    const KeyboardShortcutsManager = {
        /**
         * Initialize keyboard shortcuts
         */
        init: function() {
            document.addEventListener('keydown', (e) => {
                this.handleShortcut(e);
            });
        },

        /**
         * Handle keyboard shortcuts
         * @param {KeyboardEvent} e - Keyboard event
         */
        handleShortcut: function(e) {
            const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
            const modKey = isMac ? e.metaKey : e.ctrlKey;

            // ⌘/Ctrl + K: Focus search
            if (modKey && e.key === 'k') {
                e.preventDefault();
                this.focusSearch();
            }

            // ⌘/Ctrl + B: Toggle sidebar
            if (modKey && e.key === 'b') {
                e.preventDefault();
                SidebarManager.toggle();
            }

            // ⌘/Ctrl + D: Toggle dark mode
            if (modKey && e.key === 'd') {
                e.preventDefault();
                DarkModeManager.toggle();
            }

            // ⌘/Ctrl + /: Toggle dark mode (alternative shortcut)
            if (modKey && e.key === '/') {
                e.preventDefault();
                DarkModeManager.toggle();
            }

            // Escape: Close menus
            if (e.key === 'Escape') {
                this.closeAllMenus();
            }
        },

        /**
         * Focus search input or trigger search modal
         */
        focusSearch: function() {
            const searchTrigger = document.getElementById('search-trigger');
            if (searchTrigger) {
                searchTrigger.focus();
                // TODO: Open search modal if implemented
                console.log('Search triggered');
            }
        },

        /**
         * Close all open menus and modals
         */
        closeAllMenus: function() {
            // Close dropdown
            const dropdown = document.getElementById('user-dropdown');
            if (dropdown) {
                dropdown.classList.remove('open');
            }

            // Close mobile menu
            MobileMenuManager.close();
        }
    };

    // ============================================================================
    // ACTIVE NAVIGATION MANAGER
    // ============================================================================

    const ActiveNavigationManager = {
        /**
         * Initialize active navigation highlighting
         */
        init: function() {
            this.highlightActiveItem();
        },

        /**
         * Highlight the active navigation item based on current URL
         */
        highlightActiveItem: function() {
            const currentPath = window.location.pathname;
            const navItems = document.querySelectorAll('.nav-item');
            
            navItems.forEach(item => {
                const href = item.getAttribute('href');
                if (!href) return;

                // Remove active class first
                item.classList.remove('active');

                // Check if current path matches this nav item
                if (this.isActivePath(currentPath, href)) {
                    item.classList.add('active');
                }
            });
        },

        /**
         * Check if path matches navigation item
         * @param {string} currentPath - Current page path
         * @param {string} navHref - Navigation item href
         * @returns {boolean} True if path matches
         */
        isActivePath: function(currentPath, navHref) {
            // Exact match
            if (currentPath === navHref) return true;

            // Check if current path starts with nav href
            if (currentPath.startsWith(navHref) && navHref !== '/') return true;

            // Special cases
            if (navHref.includes('dashboard') && currentPath.includes('dashboard')) return true;
            if (navHref.includes('customer') && currentPath.includes('customer')) return true;
            if (navHref.includes('deal') && currentPath.includes('deal')) return true;
            if (navHref.includes('analytics') && currentPath.includes('analytics')) return true;
            if (navHref.includes('settings') && currentPath.includes('settings')) return true;

            return false;
        }
    };

    // ============================================================================
    // NOTIFICATION MANAGER
    // ============================================================================

    const NotificationManager = {
        /**
         * Initialize notification functionality
         */
        init: function() {
            // TODO: Fetch actual notification count from server
            this.updateBadge(0);
            this.setupClick();
        },

        /**
         * Update notification badge count
         * @param {number} count - Notification count
         */
        updateBadge: function(count) {
            const badge = document.getElementById('notification-badge');
            if (!badge) return;

            if (count > 0) {
                badge.classList.remove('hidden');
                badge.textContent = count > 9 ? '9+' : count.toString();
                badge.classList.add('count');
                
                // Pulse animation
                badge.classList.add('pulse');
                setTimeout(() => {
                    badge.classList.remove('pulse');
                }, 1000);
            } else {
                badge.classList.add('hidden');
                badge.classList.remove('count');
            }
        },

        /**
         * Setup notification button click
         */
        setupClick: function() {
            const button = document.getElementById('notifications-button');
            if (!button) return;

            button.addEventListener('click', () => {
                // TODO: Open notifications panel
                console.log('Notifications clicked');
            });
        }
    };

    // ============================================================================
    // LUCIDE ICONS MANAGER
    // ============================================================================

    const LucideIconsManager = {
        /**
         * Initialize Lucide icons
         */
        init: function() {
            this.createIcons();
            this.setupObserver();
        },

        /**
         * Create Lucide icons
         */
        createIcons: function() {
            if (typeof lucide === 'undefined') {
                // Retry after a short delay
                setTimeout(() => this.createIcons(), 100);
                return;
            }

            try {
                lucide.createIcons();
            } catch (e) {
                console.warn('Failed to create Lucide icons:', e);
            }
        },

        /**
         * Setup MutationObserver to recreate icons for dynamic content
         */
        setupObserver: function() {
            if (typeof MutationObserver === 'undefined') return;

            try {
                const observer = new MutationObserver(() => {
                    this.createIcons();
                });

                observer.observe(document.body, {
                    childList: true,
                    subtree: true
                });
            } catch (e) {
                console.warn('Failed to setup icon observer:', e);
            }
        }
    };

    // ============================================================================
    // RESPONSIVE MANAGER
    // ============================================================================

    const ResponsiveManager = {
        /**
         * Initialize responsive handling
         */
        init: function() {
            this.handleResize();
            window.addEventListener('resize', debounce(() => {
                this.handleResize();
            }, 250));
        },

        /**
         * Handle window resize
         */
        handleResize: function() {
            const mainContent = document.getElementById('main-content');
            const sidebar = document.getElementById('sidebar');

            if (isMobile()) {
                // Mobile: Sidebar hidden, no margin
                if (mainContent) mainContent.style.marginLeft = '0';
                if (sidebar) sidebar.classList.remove('collapsed');
            } else {
                // Desktop: Update margin based on sidebar state
                SidebarManager.updateMainContent();
            }
        }
    };

    // ============================================================================
    // INITIALIZATION
    // ============================================================================

    /**
     * Initialize all components when DOM is ready
     */
    function initializeAll() {
        try {
            // Initialize all managers
            DarkModeManager.init();
            SidebarManager.init();
            MobileMenuManager.init();
            NavbarScrollManager.init();
            DropdownManager.init();
            KeyboardShortcutsManager.init();
            ActiveNavigationManager.init();
            NotificationManager.init();
            LucideIconsManager.init();
            ResponsiveManager.init();

            // Add smooth transitions class after load (prevents animation on page load)
            setTimeout(() => {
                document.body.classList.add('loaded');
            }, 100);

            console.log('Base template JavaScript initialized');
        } catch (error) {
            console.error('Error initializing base template:', error);
        }
    }

    // Initialize when DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initializeAll);
    } else {
        // DOM is already ready
        initializeAll();
    }

    // Expose managers globally for external use
    window.BaseTemplate = {
        DarkMode: DarkModeManager,
        Sidebar: SidebarManager,
        MobileMenu: MobileMenuManager,
        Navbar: NavbarScrollManager,
        Dropdown: DropdownManager,
        Keyboard: KeyboardShortcutsManager,
        Navigation: ActiveNavigationManager,
        Notifications: NotificationManager,
        Icons: LucideIconsManager,
        Responsive: ResponsiveManager,
        utils: {
            debounce,
            isMobile,
            getTheme,
            setTheme,
            trapFocus,
            announceToScreenReader
        }
    };

})();

