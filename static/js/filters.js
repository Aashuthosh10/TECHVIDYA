/**
 * ============================================================================
 * CUSTOMER FILTERS - AJAX Filtering & Pagination
 * ============================================================================
 * 
 * Advanced filtering, sorting, and pagination with AJAX updates
 * - Debounced search
 * - Filter chips
 * - View toggle (grid/list)
 * - URL state management
 * - Browser back/forward support
 * 
 * ============================================================================
 */

class CustomerFilters {
  constructor() {
    this.form = document.getElementById('filter-form');
    this.container = document.getElementById('customers-container');
    this.paginationContainer = document.getElementById('pagination-container');
    this.resultsCount = document.getElementById('results-count');
    this.debounceTimer = null;
    
    this.init();
  }
  
  init() {
    if (!this.container) return;
    
    // Search input (debounced)
    const searchInput = document.getElementById('search-input');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        clearTimeout(this.debounceTimer);
        this.debounceTimer = setTimeout(() => {
          this.applyFilters();
        }, 300);
      });
    }
    
    // Filter chips
    document.querySelectorAll('.filter-chip').forEach(chip => {
      chip.addEventListener('click', (e) => {
        e.preventDefault();
        this.toggleFilterChip(chip);
        this.applyFilters();
      });
    });
    
    // Dropdown filters
    document.querySelectorAll('.filter-select').forEach(select => {
      select.addEventListener('change', () => {
        this.applyFilters();
      });
    });
    
    // Sort dropdown
    const sortSelect = document.getElementById('sort-select');
    if (sortSelect) {
      sortSelect.addEventListener('change', () => {
        this.applyFilters();
      });
    }
    
    // View toggle
    document.querySelectorAll('.view-toggle-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        this.toggleView(e.target.closest('.view-toggle-btn').dataset.view);
      });
    });
    
    // Clear filters button
    const clearBtn = document.getElementById('clear-filters-btn');
    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        this.clearFilters();
      });
    }
    
    const clearFromEmpty = document.getElementById('clear-filters-from-empty');
    if (clearFromEmpty) {
      clearFromEmpty.addEventListener('click', () => {
        this.clearFilters();
      });
    }
    
    // Handle browser back/forward
    window.addEventListener('popstate', (e) => {
      if (e.state) {
        this.loadFromURL();
      }
    });
    
    // Pagination buttons
    this.container.querySelectorAll('.pagination-btn[data-page]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const page = parseInt(e.target.dataset.page || e.target.closest('[data-page]').dataset.page);
        this.applyFilters(page);
      });
    });
  }
  
  toggleFilterChip(chip) {
    const isActive = chip.classList.contains('active');
    
    // For exclusive filters (status), deactivate others
    if (chip.dataset.filterGroup === 'status') {
      document.querySelectorAll('[data-filter-group="status"]').forEach(c => {
        c.classList.remove('active');
      });
    }
    
    if (!isActive) {
      chip.classList.add('active');
    }
  }
  
  getFilterParams() {
    const params = new URLSearchParams();
    
    // Search
    const search = document.getElementById('search-input')?.value;
    if (search) params.set('search', search);
    
    // Active filter chip
    const activeChip = document.querySelector('.filter-chip.active');
    if (activeChip && activeChip.dataset.filterValue) {
      params.set(activeChip.dataset.filterKey, activeChip.dataset.filterValue);
    }
    
    // Dropdown filters
    document.querySelectorAll('.filter-select').forEach(select => {
      if (select.value) {
        params.set(select.name, select.value);
      }
    });
    
    // Sort
    const sort = document.getElementById('sort-select')?.value;
    if (sort) params.set('sort', sort);
    
    // View
    const view = document.querySelector('.view-toggle-btn.active')?.dataset.view || 'grid';
    params.set('view', view);
    
    return params;
  }
  
  async applyFilters(page = 1) {
    const params = this.getFilterParams();
    params.set('page', page);
    
    // Update URL without reload
    const url = `${window.location.pathname}?${params.toString()}`;
    history.pushState({ filters: params.toString() }, '', url);
    
    // Show loading state
    this.showLoading();
    
    try {
      const response = await fetch(url, {
        headers: {
          'X-Requested-With': 'XMLHttpRequest'
        }
      });
      
      if (!response.ok) {
        throw new Error('Network response was not ok');
      }
      
      const data = await response.json();
      
      // Update content
      const contentArea = this.container.querySelector('.customer-grid, .customer-table, .empty-state');
      if (contentArea) {
        contentArea.outerHTML = data.html;
      } else {
        // Find where to insert
        const filterSection = this.container.querySelector('.filter-section');
        if (filterSection && filterSection.nextElementSibling) {
          filterSection.nextElementSibling.outerHTML = data.html;
        }
      }
      
      // Re-initialize icons
      if (typeof lucide !== 'undefined') {
        lucide.createIcons();
      }
      
      // Update pagination
      this.updatePagination(data.pagination);
      
      // Update results count
      this.updateResultsCount(data.pagination);
      
      // Hide loading
      this.hideLoading();
      
      // Scroll to top
      window.scrollTo({ top: 0, behavior: 'smooth' });
      
      // Re-attach event listeners
      this.attachCardListeners();
      
    } catch (error) {
      console.error('Filter error:', error);
      this.hideLoading();
      if (window.toastController) {
        window.toastController.error('Failed to load customers. Please try again.');
      } else {
        alert('Failed to load customers. Please try again.');
      }
    }
  }
  
  attachCardListeners() {
    // Re-attach pagination listeners
    if (this.paginationContainer) {
      this.paginationContainer.querySelectorAll('.pagination-btn[data-page]').forEach(btn => {
        btn.addEventListener('click', (e) => {
          const page = parseInt(e.target.dataset.page || e.target.closest('[data-page]').dataset.page);
          this.applyFilters(page);
        });
      });
    }
  }
  
  updatePagination(pagination) {
    if (!this.paginationContainer || !pagination) return;
    
    let html = '<div class="pagination">';
    
    // Previous button
    if (pagination.has_previous) {
      html += `<button class="pagination-btn" data-page="${pagination.current_page - 1}">← Previous</button>`;
    } else {
      html += `<button class="pagination-btn" disabled>← Previous</button>`;
    }
    
    // Page numbers
    const pages = this.generatePageNumbers(pagination.current_page, pagination.total_pages);
    pages.forEach(page => {
      if (page === '...') {
        html += `<span class="pagination-ellipsis">...</span>`;
      } else {
        const active = page === pagination.current_page ? 'active' : '';
        html += `<button class="pagination-btn ${active}" data-page="${page}">${page}</button>`;
      }
    });
    
    // Next button
    if (pagination.has_next) {
      html += `<button class="pagination-btn" data-page="${pagination.current_page + 1}">Next →</button>`;
    } else {
      html += `<button class="pagination-btn" disabled>Next →</button>`;
    }
    
    html += '</div>';
    
    this.paginationContainer.innerHTML = html;
    
    // Add click listeners
    this.paginationContainer.querySelectorAll('.pagination-btn[data-page]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const page = parseInt(e.target.dataset.page || e.target.closest('[data-page]').dataset.page);
        this.applyFilters(page);
      });
    });
  }
  
  generatePageNumbers(current, total) {
    const pages = [];
    const delta = 2; // Pages to show on each side of current
    
    for (let i = 1; i <= total; i++) {
      if (
        i === 1 ||
        i === total ||
        (i >= current - delta && i <= current + delta)
      ) {
        pages.push(i);
      } else if (pages[pages.length - 1] !== '...') {
        pages.push('...');
      }
    }
    
    return pages;
  }
  
  updateResultsCount(pagination) {
    if (!this.resultsCount || !pagination) return;
    
    this.resultsCount.textContent = 
      `Showing ${pagination.start_index}-${pagination.end_index} of ${pagination.total_count}`;
  }
  
  toggleView(view) {
    // Update button states
    document.querySelectorAll('.view-toggle-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.view === view);
    });
    
    // Apply filters with new view
    this.applyFilters();
  }
  
  clearFilters() {
    // Clear search
    const searchInput = document.getElementById('search-input');
    if (searchInput) searchInput.value = '';
    
    // Clear filter chips
    document.querySelectorAll('.filter-chip').forEach(chip => {
      chip.classList.remove('active');
    });
    
    // Reset dropdowns
    document.querySelectorAll('.filter-select').forEach(select => {
      select.value = '';
    });
    
    // Reset sort
    const sortSelect = document.getElementById('sort-select');
    if (sortSelect) sortSelect.value = '-creation_date';
    
    // Apply
    this.applyFilters();
  }
  
  loadFromURL() {
    const params = new URLSearchParams(window.location.search);
    
    // Set search
    const search = params.get('search');
    if (search) {
      const searchInput = document.getElementById('search-input');
      if (searchInput) searchInput.value = search;
    }
    
    // Set filters
    params.forEach((value, key) => {
      if (key === 'status') {
        const chip = document.querySelector(`[data-filter-value="${value}"]`);
        if (chip) chip.classList.add('active');
      } else {
        const element = document.querySelector(`[name="${key}"]`);
        if (element) {
          element.value = value;
        }
      }
    });
    
    // Apply (without adding to history)
    const page = params.get('page') || 1;
    this.applyFilters(page);
  }
  
  showLoading() {
    if (window.loadingController) {
      window.loadingController.showSkeleton('customers-container', 'customer-list');
    } else {
      this.container.classList.add('loading');
    }
  }
  
  hideLoading() {
    if (window.loadingController) {
      // Loading controller will handle hiding
    } else {
      this.container.classList.remove('loading');
    }
  }
}

// Initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    window.customerFilters = new CustomerFilters();
  });
} else {
  window.customerFilters = new CustomerFilters();
}

// Export for module systems
if (typeof module !== 'undefined' && module.exports) {
  module.exports = CustomerFilters;
}

