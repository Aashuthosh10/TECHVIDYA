/**
 * ============================================================================
 * ANIMATIONS & MICRO-INTERACTIONS - JavaScript
 * ============================================================================
 * 
 * JavaScript-driven animations and micro-interactions
 * - Number counting animations
 * - Scroll reveal animations
 * - Smooth scroll behavior
 * - Performance optimizations
 * 
 * ============================================================================
 */

/**
 * Number Counting Animation
 * Animates numbers counting up from start to end value
 */
function animateNumber(element, start, end, duration) {
  const range = end - start;
  const increment = range / (duration / 16); // 60fps
  let current = start;
  
  const timer = setInterval(() => {
    current += increment;
    
    if (
      (increment > 0 && current >= end) ||
      (increment < 0 && current <= end)
    ) {
      current = end;
      clearInterval(timer);
    }
    
    // Format number with commas
    const formatted = Math.round(current).toLocaleString();
    element.textContent = formatted;
  }, 16);
}

/**
 * Initialize number counting animations
 */
function initNumberAnimations() {
  document.querySelectorAll('[data-animate-number]').forEach(el => {
    const target = parseInt(el.dataset.animateNumber);
    
    // Only animate if element is in viewport
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          animateNumber(el, 0, target, 1500);
          observer.unobserve(el);
        }
      });
    }, {
      threshold: 0.5
    });
    
    observer.observe(el);
  });
}

/**
 * Scroll Reveal Animations
 * Fade in elements as they scroll into view
 */
function initScrollAnimations() {
  const observerOptions = {
    threshold: 0.1,
    rootMargin: '0px 0px -100px 0px'
  };
  
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  }, observerOptions);
  
  document.querySelectorAll('.scroll-fade').forEach(el => {
    observer.observe(el);
  });
}

/**
 * Smooth Scroll Function
 * Smoothly scroll to target element
 */
function smoothScroll(element, target, duration) {
  const start = element.scrollTop;
  const distance = target - start;
  const startTime = performance.now();
  
  function animation(currentTime) {
    const elapsed = currentTime - startTime;
    const progress = Math.min(elapsed / duration, 1);
    const easing = easeInOutQuad(progress);
    
    element.scrollTop = start + (distance * easing);
    
    if (progress < 1) {
      requestAnimationFrame(animation);
    }
  }
  
  requestAnimationFrame(animation);
}

/**
 * Easing function for smooth scroll
 */
function easeInOutQuad(t) {
  return t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t;
}

/**
 * Chart Color Helper
 * Get colors based on current theme
 */
function getChartColors() {
  const theme = document.documentElement.getAttribute('data-theme');
  
  return {
    primary: theme === 'dark' ? '#3B82F6' : '#2563EB',
    success: theme === 'dark' ? '#34D399' : '#10B981',
    warning: theme === 'dark' ? '#FBBF24' : '#F59E0B',
    danger: theme === 'dark' ? '#F87171' : '#EF4444',
    text: theme === 'dark' ? '#FAFAFA' : '#111827',
    grid: theme === 'dark' ? '#2A2A2A' : '#E5E7EB',
    background: theme === 'dark' ? '#1A1A1A' : '#FFFFFF',
  };
}

/**
 * Update all charts when theme changes
 */
function updateChartColors() {
  // Dispatch custom event for chart libraries to listen
  window.dispatchEvent(new CustomEvent('theme-changed', {
    detail: { colors: getChartColors() }
  }));
}

/**
 * Check for reduced motion preference
 */
function checkReducedMotion() {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  
  if (prefersReducedMotion) {
    document.body.classList.add('reduce-motion');
  }
  
  return prefersReducedMotion;
}

/**
 * Confetti Effect (requires canvas-confetti library)
 */
function celebrate() {
  if (typeof confetti === 'undefined') {
    console.warn('canvas-confetti library not loaded');
    return;
  }
  
  confetti({
    particleCount: 100,
    spread: 70,
    origin: { y: 0.6 }
  });
}

/**
 * Icon Bounce Animation
 * Trigger bounce animation on icon
 */
function bounceIcon(iconElement) {
  if (!iconElement) return;
  
  iconElement.classList.add('icon-bounce');
  
  setTimeout(() => {
    iconElement.classList.remove('icon-bounce');
  }, 500);
}

/**
 * Progress Bar Animation
 * Animate progress bar to target width
 */
function animateProgressBar(element, targetWidth) {
  if (!element) return;
  
  element.style.setProperty('--progress-width', `${targetWidth}%`);
  element.classList.add('progress-fill');
  
  // Force reflow
  element.offsetHeight;
  
  // Start animation
  requestAnimationFrame(() => {
    element.style.width = `${targetWidth}%`;
  });
}

/**
 * Initialize all animations
 */
function initAnimations() {
  // Check for reduced motion
  checkReducedMotion();
  
  // Initialize number animations
  initNumberAnimations();
  
  // Initialize scroll animations
  initScrollAnimations();
  
  // Listen for theme changes
  window.addEventListener('themeChanged', () => {
    updateChartColors();
  });
  
  // Listen for theme changes from ThemeController
  document.addEventListener('themeChanged', () => {
    updateChartColors();
  });
  
  // Also listen for custom event from theme.js
  window.addEventListener('theme-changed', () => {
    updateChartColors();
  });
}

// Initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initAnimations);
} else {
  initAnimations();
}

// Export functions for global use
window.animateNumber = animateNumber;
window.initNumberAnimations = initNumberAnimations;
window.initScrollAnimations = initScrollAnimations;
window.smoothScroll = smoothScroll;
window.getChartColors = getChartColors;
window.updateChartColors = updateChartColors;
window.celebrate = celebrate;
window.bounceIcon = bounceIcon;
window.animateProgressBar = animateProgressBar;

// Export for module systems
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    animateNumber,
    initNumberAnimations,
    initScrollAnimations,
    smoothScroll,
    getChartColors,
    updateChartColors,
    celebrate,
    bounceIcon,
    animateProgressBar
  };
}

