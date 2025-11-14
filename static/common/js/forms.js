/**
 * Modern Form Component Library - JavaScript
 * Handles validation, formatting, interactions, and form submission
 */

(function() {
  'use strict';

  // ============================================
  // Configuration
  // ============================================
  const CONFIG = {
    validationDebounce: 300,
    phoneFormat: /^(\d{3})(\d{3})(\d{4})$/,
    currencyFormat: /(\d)(?=(\d{3})+(?!\d))/g,
    emailRegex: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    urlRegex: /^(https?:\/\/)?([\da-z\.-]+)\.([a-z\.]{2,6})([\/\w \.-]*)*\/?$/,
  };

  // ============================================
  // State Management
  // ============================================
  const formState = {
    validatedFields: new Set(),
    submitting: false,
    errors: new Map(),
  };

  // ============================================
  // Utility Functions
  // ============================================

  /**
   * Debounce function for performance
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
   * Format phone number: (555) 123-4567
   */
  function formatPhone(value) {
    const cleaned = value.replace(/\D/g, '');
    if (cleaned.length === 10) {
      return cleaned.replace(CONFIG.phoneFormat, '($1) $2-$3');
    }
    return value;
  }

  /**
   * Format currency: $1,234.56
   */
  function formatCurrency(value) {
    const cleaned = value.replace(/[^\d.]/g, '');
    const parts = cleaned.split('.');
    parts[0] = parts[0].replace(CONFIG.currencyFormat, '$1,');
    if (parts[1] && parts[1].length > 2) {
      parts[1] = parts[1].substring(0, 2);
    }
    return '$' + parts.join('.');
  }

  /**
   * Validate email format
   */
  function validateEmail(email) {
    return CONFIG.emailRegex.test(email);
  }

  /**
   * Validate URL format
   */
  function validateURL(url) {
    if (!url) return true; // Optional field
    return CONFIG.urlRegex.test(url);
  }

  /**
   * Validate phone format
   */
  function validatePhone(phone) {
    const cleaned = phone.replace(/\D/g, '');
    return cleaned.length === 10 || cleaned.length === 0;
  }

  // ============================================
  // Field Validation
  // ============================================

  /**
   * Validate a single field
   */
  function validateField(fieldId) {
    const field = document.getElementById(fieldId);
    if (!field) return true;

    const formGroup = field.closest('.form-group');
    if (!formGroup) return true;

    const value = field.value.trim();
    const isRequired = field.hasAttribute('required');
    const fieldType = field.type || field.tagName.toLowerCase();
    let isValid = true;
    let errorMessage = '';

    // Clear previous error state
    clearError(fieldId);

    // Required validation
    if (isRequired && !value) {
      isValid = false;
      errorMessage = 'This field is required';
    }

    // Type-specific validation
    if (value && isValid) {
      switch (fieldType) {
        case 'email':
          if (!validateEmail(value)) {
            isValid = false;
            errorMessage = 'Please enter a valid email address';
          }
          break;
        case 'url':
          if (!validateURL(value)) {
            isValid = false;
            errorMessage = 'Please enter a valid URL';
          }
          break;
        case 'tel':
          if (!validatePhone(value)) {
            isValid = false;
            errorMessage = 'Please enter a valid phone number';
          }
          break;
      }

      // Min/Max length validation
      const minLength = field.getAttribute('minlength');
      const maxLength = field.getAttribute('maxlength');
      if (minLength && value.length < parseInt(minLength)) {
        isValid = false;
        errorMessage = `Must be at least ${minLength} characters`;
      }
      if (maxLength && value.length > parseInt(maxLength)) {
        isValid = false;
        errorMessage = `Must be no more than ${maxLength} characters`;
      }

      // Pattern validation
      const pattern = field.getAttribute('pattern');
      if (pattern) {
        const regex = new RegExp(pattern);
        if (!regex.test(value)) {
          isValid = false;
          errorMessage = field.getAttribute('data-pattern-message') || 'Invalid format';
        }
      }
    }

    // Update UI
    if (!isValid) {
      showError(fieldId, errorMessage);
    } else {
      // Mark as success if has value
      if (value) {
        formGroup.classList.add('has-success');
      }
    }

    // Store validation state
    formState.validatedFields.add(fieldId);
    formState.errors.set(fieldId, isValid ? null : errorMessage);

    return isValid;
  }

  /**
   * Show error for a field
   */
  function showError(fieldId, message) {
    const field = document.getElementById(fieldId);
    if (!field) return;

    const formGroup = field.closest('.form-group');
    if (!formGroup) return;

    // Add error class
    formGroup.classList.add('has-error');
    formGroup.classList.remove('has-success');

    // Create or update error message
    let errorElement = formGroup.querySelector('.form-error');
    if (!errorElement) {
      errorElement = document.createElement('span');
      errorElement.className = 'form-error';
      errorElement.setAttribute('role', 'alert');
      errorElement.setAttribute('aria-live', 'polite');
      formGroup.appendChild(errorElement);
    }

    errorElement.textContent = message;
    field.setAttribute('aria-invalid', 'true');
    field.setAttribute('aria-describedby', `${fieldId}-error`);

    // Announce to screen readers
    announceToScreenReader(message);
  }

  /**
   * Clear error for a field
   */
  function clearError(fieldId) {
    const field = document.getElementById(fieldId);
    if (!field) return;

    const formGroup = field.closest('.form-group');
    if (!formGroup) return;

    // Remove error class
    formGroup.classList.remove('has-error');

    // Remove error message
    const errorElement = formGroup.querySelector('.form-error');
    if (errorElement) {
      errorElement.remove();
    }

    field.removeAttribute('aria-invalid');
    field.removeAttribute('aria-describedby');
  }

  /**
   * Validate entire form
   */
  function validateForm(formId) {
    const form = document.getElementById(formId);
    if (!form) return false;

    const fields = form.querySelectorAll('input[required], select[required], textarea[required]');
    let isValid = true;
    let firstErrorField = null;

    fields.forEach(field => {
      if (!validateField(field.id)) {
        isValid = false;
        if (!firstErrorField) {
          firstErrorField = field;
        }
      }
    });

    // Also validate fields that user has interacted with
    formState.validatedFields.forEach(fieldId => {
      if (!validateField(fieldId)) {
        isValid = false;
        if (!firstErrorField) {
          firstErrorField = document.getElementById(fieldId);
        }
      }
    });

    // Scroll to first error
    if (!isValid && firstErrorField) {
      scrollToFirstError(firstErrorField);
    }

    return isValid;
  }

  /**
   * Scroll to first error field
   */
  function scrollToFirstError(field) {
    if (!field) return;

    const formGroup = field.closest('.form-group');
    if (formGroup) {
      formGroup.scrollIntoView({ behavior: 'smooth', block: 'center' });
      field.focus();
    }
  }

  // ============================================
  // Input Formatting
  // ============================================

  /**
   * Initialize phone formatting
   */
  function initPhoneFormatting() {
    document.querySelectorAll('input[type="tel"]').forEach(input => {
      input.addEventListener('input', function(e) {
        const formatted = formatPhone(e.target.value);
        if (formatted !== e.target.value) {
          e.target.value = formatted;
        }
      });
    });
  }

  /**
   * Initialize currency formatting
   */
  function initCurrencyFormatting() {
    document.querySelectorAll('.currency-input input').forEach(input => {
      input.addEventListener('input', function(e) {
        const formatted = formatCurrency(e.target.value);
        if (formatted !== e.target.value) {
          e.target.value = formatted.replace('$', '');
        }
      });
    });
  }

  // ============================================
  // Textarea Auto-resize
  // ============================================

  /**
   * Auto-resize textarea
   */
  function autoResize(textarea) {
    if (!textarea) return;

    textarea.style.height = 'auto';
    textarea.style.height = Math.max(120, textarea.scrollHeight) + 'px';
  }

  /**
   * Initialize textarea auto-resize
   */
  function initTextareaResize() {
    document.querySelectorAll('.form-textarea').forEach(textarea => {
      textarea.addEventListener('input', function() {
        autoResize(this);
      });
      // Initial resize
      autoResize(textarea);
    });
  }

  // ============================================
  // Character Counter
  // ============================================

  /**
   * Update character counter
   */
  function updateCharCounter(textarea) {
    if (!textarea) return;

    const maxLength = textarea.getAttribute('maxlength');
    if (!maxLength) return;

    const formGroup = textarea.closest('.form-group');
    if (!formGroup) return;

    let counter = formGroup.querySelector('.form-char-counter');
    if (!counter) {
      counter = document.createElement('span');
      counter.className = 'form-char-counter';
      formGroup.appendChild(counter);
    }

    const current = textarea.value.length;
    counter.textContent = `${current} / ${maxLength}`;

    if (current > maxLength * 0.9) {
      counter.style.color = 'var(--error)';
    } else {
      counter.style.color = 'var(--text-tertiary)';
    }
  }

  /**
   * Initialize character counters
   */
  function initCharCounters() {
    document.querySelectorAll('.form-textarea[maxlength]').forEach(textarea => {
      textarea.addEventListener('input', function() {
        updateCharCounter(this);
      });
      updateCharCounter(textarea);
    });
  }

  // ============================================
  // Custom Dropdown
  // ============================================

  /**
   * Initialize custom dropdowns
   */
  function initCustomDropdowns() {
    document.querySelectorAll('.custom-dropdown').forEach(dropdown => {
      const trigger = dropdown.querySelector('.form-select');
      const panel = dropdown.querySelector('.custom-dropdown-panel');
      const options = panel.querySelectorAll('.custom-dropdown-option');
      let selectedIndex = -1;

      if (!trigger || !panel) return;

      // Toggle dropdown
      trigger.addEventListener('click', function(e) {
        e.preventDefault();
        panel.classList.toggle('open');
        if (panel.classList.contains('open')) {
          trigger.focus();
        }
      });

      // Select option
      options.forEach((option, index) => {
        option.addEventListener('click', function() {
          const value = this.getAttribute('data-value');
          const text = this.textContent.trim();
          trigger.value = value;
          trigger.dispatchEvent(new Event('change', { bubbles: true }));
          panel.classList.remove('open');
          validateField(trigger.id);
        });

        option.addEventListener('mouseenter', function() {
          options.forEach(opt => opt.classList.remove('highlighted'));
          this.classList.add('highlighted');
          selectedIndex = index;
        });
      });

      // Keyboard navigation
      trigger.addEventListener('keydown', function(e) {
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
          e.preventDefault();
          if (!panel.classList.contains('open')) {
            panel.classList.add('open');
          }

          if (e.key === 'ArrowDown') {
            selectedIndex = Math.min(selectedIndex + 1, options.length - 1);
          } else {
            selectedIndex = Math.max(selectedIndex - 1, 0);
          }

          options.forEach(opt => opt.classList.remove('highlighted'));
          if (options[selectedIndex]) {
            options[selectedIndex].classList.add('highlighted');
            options[selectedIndex].scrollIntoView({ block: 'nearest' });
          }
        } else if (e.key === 'Enter' && selectedIndex >= 0) {
          e.preventDefault();
          options[selectedIndex].click();
        } else if (e.key === 'Escape') {
          panel.classList.remove('open');
        }
      });

      // Close on outside click
      document.addEventListener('click', function(e) {
        if (!dropdown.contains(e.target)) {
          panel.classList.remove('open');
        }
      });
    });
  }

  // ============================================
  // File Upload
  // ============================================

  /**
   * Initialize file upload
   */
  function initFileUpload() {
    document.querySelectorAll('.form-file-upload').forEach(upload => {
      const dropzone = upload.querySelector('.form-file-dropzone');
      const input = upload.querySelector('.form-file-input');
      const preview = upload.querySelector('.form-file-preview');

      if (!dropzone || !input) return;

      // Click to browse
      dropzone.addEventListener('click', () => input.click());

      // Drag and drop
      dropzone.addEventListener('dragover', function(e) {
        e.preventDefault();
        this.classList.add('dragover');
      });

      dropzone.addEventListener('dragleave', function() {
        this.classList.remove('dragover');
      });

      dropzone.addEventListener('drop', function(e) {
        e.preventDefault();
        this.classList.remove('dragover');
        const files = e.dataTransfer.files;
        handleFiles(files, input, preview);
      });

      // File input change
      input.addEventListener('change', function() {
        handleFiles(this.files, input, preview);
      });
    });
  }

  /**
   * Handle uploaded files
   */
  function handleFiles(files, input, preview) {
    if (!files || files.length === 0) return;

    Array.from(files).forEach(file => {
      const fileItem = createFileItem(file);
      if (preview) {
        preview.appendChild(fileItem);
      }
    });
  }

  /**
   * Create file preview item
   */
  function createFileItem(file) {
    const item = document.createElement('div');
    item.className = 'form-file-item';

    if (file.type.startsWith('image/')) {
      const img = document.createElement('img');
      img.className = 'form-file-item-image';
      img.src = URL.createObjectURL(file);
      item.appendChild(img);
    }

    const name = document.createElement('div');
    name.className = 'form-file-item-name';
    name.textContent = file.name;
    item.appendChild(name);

    const size = document.createElement('div');
    size.className = 'form-file-item-size';
    size.textContent = formatFileSize(file.size);
    item.appendChild(size);

    const remove = document.createElement('button');
    remove.className = 'form-file-item-remove';
    remove.textContent = '×';
    remove.type = 'button';
    remove.addEventListener('click', () => item.remove());
    item.appendChild(remove);

    return item;
  }

  /**
   * Format file size
   */
  function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  }

  // ============================================
  // Form Submission
  // ============================================

  /**
   * Submit form with AJAX
   */
  async function submitForm(formId) {
    const form = document.getElementById(formId);
    if (!form) return;

    // Prevent double submission
    if (formState.submitting) return;

    // Validate form
    if (!validateForm(formId)) {
      return;
    }

    const submitButton = form.querySelector('.form-button-primary[type="submit"]');
    const formContainer = form.closest('.form-container') || form;

    // Set loading state
    formState.submitting = true;
    formContainer.classList.add('form-loading');
    if (submitButton) {
      submitButton.classList.add('loading');
      submitButton.disabled = true;
    }

    try {
      const formData = new FormData(form);
      const action = form.getAttribute('action') || window.location.href;
      const method = form.getAttribute('method') || 'POST';

      const response = await fetch(action, {
        method: method,
        body: formData,
        headers: {
          'X-Requested-With': 'XMLHttpRequest',
        },
      });

      const result = await response.json().catch(() => ({ success: response.ok }));

      if (result.success || response.ok) {
        // Success state
        if (submitButton) {
          submitButton.classList.remove('loading');
          submitButton.classList.add('success');
          submitButton.textContent = 'Saved!';
        }

        showToast('Form submitted successfully!', 'success');

        // Optional: Confetti animation
        if (typeof confetti !== 'undefined') {
          confetti({
            particleCount: 100,
            spread: 70,
            origin: { y: 0.6 }
          });
        }

        // Reset form after delay or redirect
        setTimeout(() => {
          if (result.redirect) {
            window.location.href = result.redirect;
          } else {
            form.reset();
            formContainer.classList.remove('form-loading');
            if (submitButton) {
              submitButton.classList.remove('success');
              submitButton.textContent = submitButton.getAttribute('data-original-text') || 'Save';
            }
          }
        }, 2000);
      } else {
        throw new Error(result.error || 'Form submission failed');
      }
    } catch (error) {
      // Error state
      if (submitButton) {
        submitButton.classList.remove('loading');
        submitButton.textContent = 'Try Again';
      }

      showToast(error.message || 'An error occurred. Please try again.', 'error');

      // Re-enable form
      formContainer.classList.remove('form-loading');
      if (submitButton) {
        submitButton.disabled = false;
      }
    } finally {
      formState.submitting = false;
    }
  }

  // ============================================
  // Toast Notifications
  // ============================================

  /**
   * Show toast notification
   */
  function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `modern-toast modern-toast-${type}`;
    toast.setAttribute('role', 'alert');
    toast.setAttribute('aria-live', 'assertive');

    const icon = {
      success: '✓',
      error: '✕',
      warning: '⚠',
      info: 'ℹ'
    }[type] || 'ℹ';

    toast.innerHTML = `
      <span style="font-size: 20px;">${icon}</span>
      <span>${message}</span>
    `;

    document.body.appendChild(toast);

    // Animate in
    setTimeout(() => toast.style.opacity = '1', 10);

    // Remove after delay
    setTimeout(() => {
      toast.style.opacity = '0';
      setTimeout(() => toast.remove(), 300);
    }, 3000);
  }

  // ============================================
  // Keyboard Shortcuts
  // ============================================

  /**
   * Handle keyboard shortcuts
   */
  function handleKeyboardShortcuts(event) {
    const form = event.target.closest('form');
    if (!form) return;

    // Enter to submit (if on last field)
    if (event.key === 'Enter' && event.target.tagName !== 'TEXTAREA') {
      const fields = Array.from(form.querySelectorAll('input, select, textarea'));
      const currentIndex = fields.indexOf(event.target);
      if (currentIndex === fields.length - 1) {
        event.preventDefault();
        const submitButton = form.querySelector('.form-button-primary[type="submit"]');
        if (submitButton && !submitButton.disabled) {
          submitButton.click();
        }
      }
    }

    // Escape to cancel
    if (event.key === 'Escape') {
      const cancelButton = form.querySelector('.form-button-secondary[type="button"]');
      if (cancelButton) {
        cancelButton.click();
      }
    }
  }

  // ============================================
  // Screen Reader Announcements
  // ============================================

  /**
   * Announce to screen readers
   */
  function announceToScreenReader(message) {
    let liveRegion = document.getElementById('aria-live-region');
    if (!liveRegion) {
      liveRegion = document.createElement('div');
      liveRegion.id = 'aria-live-region';
      liveRegion.className = 'aria-live';
      liveRegion.setAttribute('role', 'status');
      liveRegion.setAttribute('aria-live', 'polite');
      liveRegion.setAttribute('aria-atomic', 'true');
      document.body.appendChild(liveRegion);
    }

    liveRegion.textContent = message;
    setTimeout(() => {
      liveRegion.textContent = '';
    }, 1000);
  }

  // ============================================
  // Event Listeners
  // ============================================

  /**
   * Initialize all form functionality
   */
  function init() {
    // Real-time validation (debounced)
    document.addEventListener('blur', function(e) {
      if (e.target.matches('.form-input, .form-select, .form-textarea')) {
        validateField(e.target.id);
      }
    }, true);

    document.addEventListener('input', debounce(function(e) {
      if (e.target.matches('.form-input[type="email"], .form-input[type="url"], .form-input[type="tel"]')) {
        validateField(e.target.id);
      }
    }, CONFIG.validationDebounce), true);

    // Form submission
    document.addEventListener('submit', function(e) {
      const form = e.target;
      // Only intercept if form has modern-form class or form-input class
      // This allows regular forms to submit normally
      if (form.classList.contains('modern-form') || (form.querySelector('.form-input') && form.hasAttribute('data-ajax-submit'))) {
        e.preventDefault();
        submitForm(form.id);
      }
    });

    // Keyboard shortcuts
    document.addEventListener('keydown', handleKeyboardShortcuts);

    // Initialize components
    initPhoneFormatting();
    initCurrencyFormatting();
    initTextareaResize();
    initCharCounters();
    initCustomDropdowns();
    initFileUpload();

    // Store original button text
    document.querySelectorAll('.form-button-primary[type="submit"]').forEach(button => {
      if (!button.getAttribute('data-original-text')) {
        button.setAttribute('data-original-text', button.textContent.trim());
      }
    });
  }

  // Initialize when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  // Export functions for global access
  window.FormLibrary = {
    validateField,
    validateForm,
    showError,
    clearError,
    formatPhone,
    formatCurrency,
    autoResize,
    submitForm,
    showToast,
    scrollToFirstError: (fieldId) => {
      const field = document.getElementById(fieldId);
      if (field) scrollToFirstError(field);
    },
  };

})();

