/* Animation Manager for Django CRM */
/* Scroll animations, Intersection Observer, number counters, and more */

(function() {
    'use strict';

    const AnimationManager = {
        init: function() {
            this.setupScrollAnimations();
            this.setupNumberCounters();
            this.setupPageTransition();
            this.setupStaggerAnimations();
        },

        // ============================================
        // Scroll Animations using Intersection Observer
        // ============================================
        setupScrollAnimations: function() {
            if (!('IntersectionObserver' in window)) {
                // Fallback for older browsers
                this.fallbackScrollAnimations();
                return;
            }

            const observerOptions = {
                threshold: 0.1,
                rootMargin: '0px 0px -50px 0px'
            };

            const observer = new IntersectionObserver((entries) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        entry.target.classList.add('fade-in');
                        observer.unobserve(entry.target);
                    }
                });
            }, observerOptions);

            // Observe elements with animation classes
            const animatedElements = document.querySelectorAll(
                '.stat-card, .customer-card, .modern-card, [data-animate-on-scroll]'
            );

            animatedElements.forEach(el => {
                observer.observe(el);
            });
        },

        fallbackScrollAnimations: function() {
            // Simple scroll-based animation for older browsers
            let ticking = false;

            function checkScroll() {
                const elements = document.querySelectorAll('.stat-card, .customer-card');
                const windowHeight = window.innerHeight;

                elements.forEach(el => {
                    const elementTop = el.getBoundingClientRect().top;
                    if (elementTop < windowHeight - 100) {
                        el.classList.add('fade-in');
                    }
                });

                ticking = false;
            }

            window.addEventListener('scroll', () => {
                if (!ticking) {
                    window.requestAnimationFrame(checkScroll);
                    ticking = true;
                }
            });

            // Initial check
            checkScroll();
        },

        // ============================================
        // Number Counter Animation
        // ============================================
        setupNumberCounters: function() {
            const counters = document.querySelectorAll('[data-count]');
            
            counters.forEach(counter => {
                const target = parseInt(counter.getAttribute('data-count'));
                const duration = parseInt(counter.getAttribute('data-duration')) || 2000;
                const increment = target / (duration / 16); // 60fps
                let current = 0;

                const updateCounter = () => {
                    current += increment;
                    if (current < target) {
                        counter.textContent = Math.floor(current).toLocaleString();
                        requestAnimationFrame(updateCounter);
                    } else {
                        counter.textContent = target.toLocaleString();
                        counter.classList.add('count-up');
                    }
                };

                // Start animation when element is visible
                if ('IntersectionObserver' in window) {
                    const observer = new IntersectionObserver((entries) => {
                        entries.forEach(entry => {
                            if (entry.isIntersecting) {
                                updateCounter();
                                observer.unobserve(entry.target);
                            }
                        });
                    }, { threshold: 0.5 });

                    observer.observe(counter);
                } else {
                    // Fallback: start immediately
                    updateCounter();
                }
            });
        },

        // ============================================
        // Page Transition
        // ============================================
        setupPageTransition: function() {
            // Add fade-in class to main content on load
            const mainContent = document.querySelector('#content, main, .content');
            if (mainContent) {
                mainContent.classList.add('page-transition');
            }

            // Stagger children animations
            const contentChildren = document.querySelectorAll('#content > *, main > *');
            contentChildren.forEach((child, index) => {
                child.style.animationDelay = `${index * 0.1}s`;
                child.classList.add('fade-in');
            });
        },

        // ============================================
        // Stagger Animations
        // ============================================
        setupStaggerAnimations: function() {
            const staggerContainers = document.querySelectorAll('.stagger-children');
            
            staggerContainers.forEach(container => {
                const children = container.children;
                Array.from(children).forEach((child, index) => {
                    child.style.animationDelay = `${(index + 1) * 0.1}s`;
                });
            });
        },

        // ============================================
        // Animate Element (utility function)
        // ============================================
        animate: function(element, animationClass) {
            element.classList.add(animationClass);
            
            // Remove class after animation completes
            const duration = this.getAnimationDuration(element, animationClass);
            setTimeout(() => {
                element.classList.remove(animationClass);
            }, duration);
        },

        getAnimationDuration: function(element, animationClass) {
            // Default durations for common animations
            const durations = {
                'fade-in': 800,
                'slide-in-right': 300,
                'slide-up': 400,
                'scale-in': 300,
                'spring': 500
            };
            
            return durations[animationClass] || 500;
        }
    };

    // Initialize when DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => AnimationManager.init());
    } else {
        AnimationManager.init();
    }

    // Expose globally
    window.AnimationManager = AnimationManager;
})();

