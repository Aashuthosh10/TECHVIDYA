/**
 * ============================================================================
 * LOADING CONTROLLER
 * ============================================================================
 * 
 * Comprehensive loading state management
 * - Skeleton screens for different content types
 * - Spinner overlays
 * - Button loading states
 * - Progressive loading
 * 
 * ============================================================================
 */

class LoadingController {
  constructor() {
    this.activeLoaders = new Set();
  }
  
  /**
   * Show skeleton for a specific section
   */
  showSkeleton(containerId, skeletonType = 'default') {
    const container = document.getElementById(containerId);
    if (!container) return;
    
    // Store original content
    container.dataset.originalContent = container.innerHTML;
    
    // Get appropriate skeleton template
    const skeleton = this.getSkeletonTemplate(skeletonType);
    
    // Replace content with skeleton
    container.innerHTML = skeleton;
    container.classList.add('loading');
    
    this.activeLoaders.add(containerId);
  }
  
  /**
   * Hide skeleton and restore or update content
   */
  hideSkeleton(containerId, newContent = null) {
    const container = document.getElementById(containerId);
    if (!container) return;
    
    // Fade out skeleton
    container.style.opacity = '0';
    
    setTimeout(() => {
      // Replace with new content or restore original
      if (newContent) {
        container.innerHTML = newContent;
      } else if (container.dataset.originalContent) {
        container.innerHTML = container.dataset.originalContent;
      }
      
      // Fade in content
      container.style.opacity = '0';
      container.classList.remove('loading');
      
      requestAnimationFrame(() => {
        container.style.opacity = '1';
      });
      
      this.activeLoaders.delete(containerId);
    }, 300);
  }
  
  /**
   * Get skeleton template by type
   */
  getSkeletonTemplate(type) {
    const templates = {
      'dashboard': this.getDashboardSkeleton(),
      'customer-list': this.getCustomerListSkeleton(),
      'customer-card': this.getCustomerCardSkeleton(),
      'modal': this.getModalSkeleton(),
      'form': this.getFormSkeleton(),
      'default': this.getDefaultSkeleton()
    };
    
    return templates[type] || templates['default'];
  }
  
  getDashboardSkeleton() {
    return `
      <div class="dashboard-skeleton">
        <!-- Stats -->
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          ${this.getStatCardSkeleton().repeat(4)}
        </div>
        <!-- Chart -->
        <div class="skeleton skeleton-card mb-8"></div>
        <!-- Activity -->
        <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div class="lg:col-span-2">
            ${this.getActivityItemSkeleton().repeat(5)}
          </div>
          <div>
            ${this.getCustomerCardSkeleton().repeat(3)}
          </div>
        </div>
      </div>
    `;
  }
  
  getStatCardSkeleton() {
    return `
      <div class="skeleton-stat-card">
        <div class="skeleton skeleton-text" style="width: 40%; margin-bottom: 16px;"></div>
        <div class="skeleton skeleton-text-lg" style="width: 60%; margin-bottom: 8px;"></div>
        <div class="skeleton skeleton-text-sm" style="width: 50%;"></div>
      </div>
    `;
  }
  
  getCustomerCardSkeleton() {
    return `
      <div class="skeleton-customer-card mb-4">
        <div class="flex items-center gap-4 mb-4">
          <div class="skeleton skeleton-avatar"></div>
          <div class="flex-1">
            <div class="skeleton skeleton-text" style="width: 70%;"></div>
            <div class="skeleton skeleton-text-sm" style="width: 50%;"></div>
          </div>
        </div>
        <div class="skeleton skeleton-text-sm" style="width: 90%; margin-bottom: 8px;"></div>
        <div class="skeleton skeleton-text-sm" style="width: 70%;"></div>
      </div>
    `;
  }
  
  getActivityItemSkeleton() {
    return `
      <div class="flex items-center gap-4 mb-4">
        <div class="skeleton skeleton-avatar"></div>
        <div class="flex-1">
          <div class="skeleton skeleton-text" style="width: 70%;"></div>
          <div class="skeleton skeleton-text-sm" style="width: 40%;"></div>
        </div>
      </div>
    `;
  }
  
  getCustomerListSkeleton() {
    return `
      <div class="customer-list-skeleton">
        <div class="skeleton skeleton-input mb-6"></div>
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          ${this.getCustomerCardSkeleton().repeat(9)}
        </div>
      </div>
    `;
  }
  
  getModalSkeleton() {
    return `
      <div class="modal-skeleton p-6">
        <div class="flex items-center gap-4 mb-6">
          <div class="skeleton skeleton-avatar-lg"></div>
          <div class="flex-1">
            <div class="skeleton skeleton-text-lg" style="width: 50%;"></div>
            <div class="skeleton skeleton-text-sm" style="width: 30%;"></div>
          </div>
        </div>
        <div class="skeleton skeleton-card"></div>
      </div>
    `;
  }
  
  getFormSkeleton() {
    return `
      <div class="form-skeleton">
        ${this.getFormFieldSkeleton().repeat(5)}
        <div class="flex gap-4 mt-6">
          <div class="skeleton skeleton-button"></div>
          <div class="skeleton skeleton-button"></div>
        </div>
      </div>
    `;
  }
  
  getFormFieldSkeleton() {
    return `
      <div class="mb-6">
        <div class="skeleton skeleton-text-sm" style="width: 30%; margin-bottom: 8px;"></div>
        <div class="skeleton skeleton-input"></div>
      </div>
    `;
  }
  
  getDefaultSkeleton() {
    return `
      <div class="default-skeleton">
        <div class="skeleton skeleton-title"></div>
        <div class="skeleton skeleton-text" style="width: 80%;"></div>
        <div class="skeleton skeleton-text" style="width: 90%;"></div>
        <div class="skeleton skeleton-text" style="width: 70%;"></div>
      </div>
    `;
  }
  
  /**
   * Show loading spinner overlay
   */
  showSpinner(containerId, message = 'Loading...') {
    const container = document.getElementById(containerId);
    if (!container) return;
    
    // Make container position relative if not already
    if (getComputedStyle(container).position === 'static') {
      container.style.position = 'relative';
    }
    
    const spinner = document.createElement('div');
    spinner.className = 'loading-spinner-overlay';
    spinner.innerHTML = `
      <div class="loading-spinner-content">
        <div class="spinner"></div>
        <p class="loading-message">${message}</p>
      </div>
    `;
    
    container.appendChild(spinner);
    this.activeLoaders.add(`${containerId}-spinner`);
    
    // Fade in
    requestAnimationFrame(() => {
      spinner.style.opacity = '1';
    });
  }
  
  /**
   * Hide loading spinner
   */
  hideSpinner(containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;
    
    const spinner = container.querySelector('.loading-spinner-overlay');
    if (!spinner) return;
    
    spinner.style.opacity = '0';
    
    setTimeout(() => {
      spinner.remove();
      this.activeLoaders.delete(`${containerId}-spinner`);
    }, 300);
  }
  
  /**
   * Show inline button loading state
   */
  setButtonLoading(buttonId, loading = true) {
    const button = document.getElementById(buttonId);
    if (!button) {
      // Try selector
      const btn = document.querySelector(buttonId);
      if (!btn) return;
      this._setButtonLoadingState(btn, loading);
      return;
    }
    
    this._setButtonLoadingState(button, loading);
  }
  
  _setButtonLoadingState(button, loading) {
    if (loading) {
      button.dataset.originalText = button.innerHTML;
      button.disabled = true;
      button.classList.add('btn-loading');
      button.innerHTML = `
        <span class="spinner spinner-sm"></span>
        <span class="ml-2">Loading...</span>
      `;
    } else {
      button.disabled = false;
      button.classList.remove('btn-loading');
      button.innerHTML = button.dataset.originalText || 'Submit';
    }
  }
  
  /**
   * Progressive loading - load in chunks
   */
  async loadInChunks(items, containerId, renderFunction, chunkSize = 10) {
    const container = document.getElementById(containerId);
    if (!container) return;
    
    // Show skeleton first
    this.showSkeleton(containerId, 'customer-list');
    
    // Wait a bit for skeleton to render
    await new Promise(resolve => setTimeout(resolve, 500));
    
    // Clear skeleton
    container.innerHTML = '';
    
    // Load in chunks
    for (let i = 0; i < items.length; i += chunkSize) {
      const chunk = items.slice(i, i + chunkSize);
      
      chunk.forEach(item => {
        const element = renderFunction(item);
        if (typeof element === 'string') {
          container.insertAdjacentHTML('beforeend', element);
        } else {
          container.appendChild(element);
        }
      });
      
      // Small delay between chunks for smooth rendering
      await new Promise(resolve => setTimeout(resolve, 50));
    }
  }
}

// Initialize global loading controller
window.loadingController = new LoadingController();

// Export for module systems
if (typeof module !== 'undefined' && module.exports) {
  module.exports = LoadingController;
}

