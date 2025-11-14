/* Modal Manager for Django CRM */
/* Apple sheet-style modals with smooth animations */

(function() {
    'use strict';

    const ModalManager = {
        modals: new Map(),

        init: function() {
            this.setupCloseButtons();
            this.setupEscapeKey();
            this.setupBackdropClick();
            this.setupFocusTrap();
        },

        // ============================================
        // Create and Show Modal
        // ============================================
        show: function(options) {
            const {
                title,
                content,
                footer,
                size = 'medium',
                onClose
            } = options;

            // Create modal overlay
            const overlay = document.createElement('div');
            overlay.className = 'modal-overlay';
            overlay.setAttribute('role', 'dialog');
            overlay.setAttribute('aria-modal', 'true');
            overlay.setAttribute('aria-labelledby', 'modal-title');

            // Create modal
            const modal = document.createElement('div');
            modal.className = `modal modal-${size}`;

            // Modal header
            const header = document.createElement('div');
            header.className = 'modal-header';
            header.innerHTML = `
                <h2 id="modal-title" class="modal-title">${title || ''}</h2>
                <button class="modal-close" aria-label="Close modal" type="button">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <line x1="18" y1="6" x2="6" y2="18"></line>
                        <line x1="6" y1="6" x2="18" y2="18"></line>
                    </svg>
                </button>
            `;

            // Modal body
            const body = document.createElement('div');
            body.className = 'modal-body';
            if (typeof content === 'string') {
                body.innerHTML = content;
            } else if (content instanceof HTMLElement) {
                body.appendChild(content);
            }

            // Modal footer
            let footerElement = null;
            if (footer) {
                footerElement = document.createElement('div');
                footerElement.className = 'modal-footer';
                if (typeof footer === 'string') {
                    footerElement.innerHTML = footer;
                } else if (footer instanceof HTMLElement) {
                    footerElement.appendChild(footer);
                }
            }

            // Assemble modal
            modal.appendChild(header);
            modal.appendChild(body);
            if (footerElement) {
                modal.appendChild(footerElement);
            }

            overlay.appendChild(modal);
            document.body.appendChild(overlay);

            // Store modal reference
            const modalId = `modal-${Date.now()}`;
            this.modals.set(modalId, {
                overlay,
                modal,
                onClose
            });

            // Animate in
            requestAnimationFrame(() => {
                overlay.classList.add('fade-in');
                modal.classList.add('spring');
            });

            // Focus trap
            this.trapFocus(modal);

            // Focus first focusable element
            const firstFocusable = modal.querySelector('input, button, textarea, select, [tabindex]:not([tabindex="-1"])');
            if (firstFocusable) {
                setTimeout(() => firstFocusable.focus(), 100);
            }

            return modalId;
        },

        // ============================================
        // Close Modal
        // ============================================
        close: function(modalId) {
            const modalData = this.modals.get(modalId);
            if (!modalData) return;

            const { overlay, modal, onClose } = modalData;

            // Animate out
            overlay.classList.remove('fade-in');
            modal.classList.remove('spring');
            overlay.classList.add('fade-out');

            setTimeout(() => {
                if (overlay.parentNode) {
                    overlay.parentNode.removeChild(overlay);
                }
                this.modals.delete(modalId);

                // Call onClose callback
                if (onClose && typeof onClose === 'function') {
                    onClose();
                }

                // Return focus to trigger element
                const trigger = document.activeElement;
                if (trigger && trigger.blur) {
                    trigger.blur();
                }
            }, 300);
        },

        // ============================================
        // Setup Close Buttons
        // ============================================
        setupCloseButtons: function() {
            document.addEventListener('click', (e) => {
                // Close button
                if (e.target.closest('.modal-close')) {
                    const overlay = e.target.closest('.modal-overlay');
                    if (overlay) {
                        const modalId = Array.from(this.modals.entries()).find(
                            ([id, data]) => data.overlay === overlay
                        )?.[0];
                        if (modalId) {
                            this.close(modalId);
                        }
                    }
                }
            });
        },

        // ============================================
        // Escape Key Handler
        // ============================================
        setupEscapeKey: function() {
            document.addEventListener('keydown', (e) => {
                if (e.key === 'Escape' && this.modals.size > 0) {
                    // Close the most recently opened modal
                    const lastModal = Array.from(this.modals.keys()).pop();
                    this.close(lastModal);
                }
            });
        },

        // ============================================
        // Backdrop Click Handler
        // ============================================
        setupBackdropClick: function() {
            document.addEventListener('click', (e) => {
                if (e.target.classList.contains('modal-overlay')) {
                    const modalId = Array.from(this.modals.entries()).find(
                        ([id, data]) => data.overlay === e.target
                    )?.[0];
                    if (modalId) {
                        this.close(modalId);
                    }
                }
            });
        },

        // ============================================
        // Focus Trap
        // ============================================
        trapFocus: function(modal) {
            const focusableElements = modal.querySelectorAll(
                'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
            );

            const firstElement = focusableElements[0];
            const lastElement = focusableElements[focusableElements.length - 1];

            modal.addEventListener('keydown', function(e) {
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
        },

        setupFocusTrap: function() {
            // Focus trap is set up per modal in trapFocus method
        },

        // ============================================
        // Confirm Dialog
        // ============================================
        confirm: function(options) {
            return new Promise((resolve) => {
                const {
                    title = 'Confirm',
                    message,
                    confirmText = 'Confirm',
                    cancelText = 'Cancel',
                    confirmClass = 'btn-primary',
                    cancelClass = 'btn-secondary'
                } = options;

                const content = `<p>${message}</p>`;
                const footer = `
                    <button class="btn ${cancelClass}" data-action="cancel">${cancelText}</button>
                    <button class="btn ${confirmClass}" data-action="confirm">${confirmText}</button>
                `;

                const modalId = this.show({
                    title,
                    content,
                    footer,
                    onClose: () => resolve(false)
                });

                // Handle button clicks
                const modal = this.modals.get(modalId).modal;
                modal.addEventListener('click', (e) => {
                    const action = e.target.getAttribute('data-action');
                    if (action === 'confirm') {
                        this.close(modalId);
                        resolve(true);
                    } else if (action === 'cancel') {
                        this.close(modalId);
                        resolve(false);
                    }
                });
            });
        },

        // ============================================
        // Alert Dialog
        // ============================================
        alert: function(options) {
            return new Promise((resolve) => {
                const {
                    title = 'Alert',
                    message,
                    buttonText = 'OK',
                    buttonClass = 'btn-primary'
                } = options;

                const content = `<p>${message}</p>`;
                const footer = `<button class="btn ${buttonClass}" data-action="ok">${buttonText}</button>`;

                const modalId = this.show({
                    title,
                    content,
                    footer,
                    onClose: () => resolve()
                });

                // Handle button click
                const modal = this.modals.get(modalId).modal;
                modal.addEventListener('click', (e) => {
                    if (e.target.getAttribute('data-action') === 'ok') {
                        this.close(modalId);
                        resolve();
                    }
                });
            });
        }
    };

    // Initialize when DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => ModalManager.init());
    } else {
        ModalManager.init();
    }

    // Expose globally
    window.ModalManager = ModalManager;
})();

