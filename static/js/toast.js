/**
 * ============================================================================
 * TOAST NOTIFICATION SYSTEM
 * ============================================================================
 * 
 * Toast notifications for user feedback
 * - Types: success, error, warning, info
 * - Auto-dismiss after 3-5 seconds
 * - Stack multiple toasts
 * - Slide in from top-right
 * - Click to dismiss
 * - Progress bar showing time remaining
 * 
 * ============================================================================
 */

class ToastController {
  constructor() {
    this.toasts = [];
    this.container = null;
    this.maxToasts = 5;
    this.defaultDuration = 3000; // 3 seconds
    
    this.init();
  }
  
  init() {
    // Create toast container
    this.createContainer();
  }
  
  createContainer() {
    this.container = document.createElement('div');
    this.container.className = 'toast-container';
    this.container.setAttribute('aria-live', 'polite');
    this.container.setAttribute('aria-atomic', 'true');
    document.body.appendChild(this.container);
  }
  
  /**
   * Show a toast notification
   * @param {string} message - The message to display
   * @param {string} type - Type: 'success', 'error', 'warning', 'info'
   * @param {number} duration - Duration in milliseconds (0 = no auto-dismiss)
   */
  show(message, type = 'info', duration = this.defaultDuration) {
    const toast = this.createToast(message, type, duration);
    
    // Remove oldest toast if at max
    if (this.toasts.length >= this.maxToasts) {
      const oldestToast = this.toasts.shift();
      this.removeToast(oldestToast);
    }
    
    // Add to container
    this.container.appendChild(toast.element);
    this.toasts.push(toast);
    
    // Trigger slide-in animation
    requestAnimationFrame(() => {
      toast.element.classList.add('toast-visible');
    });
    
    // Auto-dismiss if duration > 0
    if (duration > 0) {
      toast.timer = setTimeout(() => {
        this.remove(toast.id);
      }, duration);
      
      // Start progress bar animation
      if (toast.progressBar) {
        toast.progressBar.style.animationDuration = `${duration}ms`;
      }
    }
    
    return toast.id;
  }
  
  createToast(message, type, duration) {
    const id = `toast-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.id = id;
    toast.setAttribute('role', 'alert');
    
    // Toast content
    const icon = this.getIcon(type);
    const progressBar = duration > 0 ? '<div class="toast-progress"></div>' : '';
    
    toast.innerHTML = `
      <div class="toast-content">
        <div class="toast-icon">${icon}</div>
        <div class="toast-message">${message}</div>
        <button class="toast-close" aria-label="Close" onclick="window.toastController.remove('${id}')">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2">
            <line x1="12" y1="4" x2="4" y2="12"/>
            <line x1="4" y1="4" x2="12" y2="12"/>
          </svg>
        </button>
      </div>
      ${progressBar}
    `;
    
    const toastObj = {
      id,
      element: toast,
      type,
      duration,
      timer: null,
      progressBar: toast.querySelector('.toast-progress')
    };
    
    return toastObj;
  }
  
  getIcon(type) {
    const icons = {
      success: '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 6l-8 8-4-4"/></svg>',
      error: '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2"><circle cx="10" cy="10" r="8"/><line x1="10" y1="6" x2="10" y2="14"/><line x1="6" y1="10" x2="14" y2="10"/></svg>',
      warning: '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2"><path d="M10 6v4M10 14h.01"/><circle cx="10" cy="10" r="8"/></svg>',
      info: '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2"><circle cx="10" cy="10" r="8"/><line x1="10" y1="6" x2="10" y2="10"/><line x1="10" y1="14" x2="10" y2="14"/></svg>'
    };
    
    return icons[type] || icons.info;
  }
  
  /**
   * Remove a toast by ID
   */
  remove(id) {
    const toastIndex = this.toasts.findIndex(t => t.id === id);
    if (toastIndex === -1) return;
    
    const toast = this.toasts[toastIndex];
    this.removeToast(toast);
    this.toasts.splice(toastIndex, 1);
  }
  
  removeToast(toast) {
    if (toast.timer) {
      clearTimeout(toast.timer);
    }
    
    // Trigger slide-out animation
    toast.element.classList.remove('toast-visible');
    toast.element.classList.add('toast-exit');
    
    setTimeout(() => {
      if (toast.element.parentNode) {
        toast.element.parentNode.removeChild(toast.element);
      }
    }, 300);
  }
  
  /**
   * Clear all toasts
   */
  clear() {
    this.toasts.forEach(toast => {
      this.removeToast(toast);
    });
    this.toasts = [];
  }
  
  /**
   * Success toast (convenience method)
   */
  success(message, duration = this.defaultDuration) {
    return this.show(message, 'success', duration);
  }
  
  /**
   * Error toast (convenience method)
   */
  error(message, duration = this.defaultDuration * 1.5) {
    return this.show(message, 'error', duration);
  }
  
  /**
   * Warning toast (convenience method)
   */
  warning(message, duration = this.defaultDuration) {
    return this.show(message, 'warning', duration);
  }
  
  /**
   * Info toast (convenience method)
   */
  info(message, duration = this.defaultDuration) {
    return this.show(message, 'info', duration);
  }
}

// Initialize global toast controller
window.toastController = new ToastController();

// Add CSS for toasts (inject into head if not already present)
if (!document.querySelector('#toast-styles')) {
  const style = document.createElement('style');
  style.id = 'toast-styles';
  style.textContent = `
    .toast-container {
      position: fixed;
      top: 80px;
      right: 16px;
      z-index: 9999;
      display: flex;
      flex-direction: column;
      gap: 12px;
      max-width: 400px;
      pointer-events: none;
    }
    
    .toast {
      background: var(--color-surface);
      border: 1px solid var(--color-border);
      border-radius: 12px;
      padding: 16px;
      box-shadow: var(--shadow-lg);
      pointer-events: auto;
      transform: translateX(400px);
      opacity: 0;
      transition: transform 0.3s ease-out, opacity 0.3s ease-out;
      position: relative;
      overflow: hidden;
      min-width: 300px;
      max-width: 400px;
    }
    
    .toast-visible {
      transform: translateX(0);
      opacity: 1;
    }
    
    .toast-exit {
      transform: translateX(400px);
      opacity: 0;
    }
    
    .toast-content {
      display: flex;
      align-items: flex-start;
      gap: 12px;
    }
    
    .toast-icon {
      flex-shrink: 0;
      width: 20px;
      height: 20px;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    
    .toast-success .toast-icon {
      color: var(--color-success);
    }
    
    .toast-error .toast-icon {
      color: var(--color-danger);
    }
    
    .toast-warning .toast-icon {
      color: var(--color-warning);
    }
    
    .toast-info .toast-icon {
      color: var(--color-primary);
    }
    
    .toast-message {
      flex: 1;
      font-size: 14px;
      color: var(--color-text-primary);
      line-height: 1.5;
    }
    
    .toast-close {
      flex-shrink: 0;
      width: 24px;
      height: 24px;
      border: none;
      background: transparent;
      color: var(--color-text-secondary);
      cursor: pointer;
      border-radius: 4px;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: all 0.2s ease;
      padding: 0;
    }
    
    .toast-close:hover {
      background: var(--color-surface-elevated);
      color: var(--color-text-primary);
    }
    
    .toast-progress {
      position: absolute;
      bottom: 0;
      left: 0;
      height: 3px;
      background: var(--color-primary);
      width: 100%;
      animation: toast-progress linear forwards;
      transform-origin: left;
    }
    
    .toast-success .toast-progress {
      background: var(--color-success);
    }
    
    .toast-error .toast-progress {
      background: var(--color-danger);
    }
    
    .toast-warning .toast-progress {
      background: var(--color-warning);
    }
    
    @keyframes toast-progress {
      from {
        transform: scaleX(1);
      }
      to {
        transform: scaleX(0);
      }
    }
    
    @media (max-width: 640px) {
      .toast-container {
        right: 8px;
        left: 8px;
        max-width: none;
      }
      
      .toast {
        min-width: auto;
        max-width: none;
      }
    }
  `;
  document.head.appendChild(style);
}

// Export for module systems
if (typeof module !== 'undefined' && module.exports) {
  module.exports = ToastController;
}

