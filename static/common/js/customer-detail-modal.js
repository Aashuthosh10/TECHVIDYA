/* Customer Detail Modal JavaScript */
/* Handles: Modal open/close, tab switching, interactions, AJAX calls, focus management */

(function() {
    'use strict';

    // ============================================
    // Modal State Management
    // ============================================
    const CustomerModal = {
        isOpen: false,
        currentCustomerId: null,
        currentTab: 'overview',
        triggerElement: null,
        focusableElements: null,
        firstFocusable: null,
        lastFocusable: null,
        customerData: null,
        loadedTabs: new Set(),
        activityPage: 1,
        activityFilters: {
            current: 'all',
            all: [],
            email: [],
            call: [],
            meeting: [],
            note: []
        },
        noteDraftTimer: null,

        // Initialize modal
        init: function() {
            this.setupEventListeners();
            this.setupTabIndicator();
            this.loadNoteDraft();
        },

        // Setup event listeners
        setupEventListeners: function() {
            const modal = document.getElementById('customer-detail-modal');
            if (!modal) return;

            // Close buttons
            const closeBtn = document.getElementById('customer-modal-close');
            const closeFooterBtn = document.getElementById('customer-close-footer-btn');
            const backdrop = document.getElementById('customer-modal-backdrop');

            if (closeBtn) closeBtn.addEventListener('click', () => this.closeModal());
            if (closeFooterBtn) closeFooterBtn.addEventListener('click', () => this.closeModal());
            if (backdrop) backdrop.addEventListener('click', (e) => {
                if (e.target === backdrop) this.closeModal();
            });

            // Tab buttons
            const tabs = document.querySelectorAll('.customer-tab');
            tabs.forEach(tab => {
                tab.addEventListener('click', () => {
                    const tabName = tab.getAttribute('data-tab');
                    this.switchTab(tabName);
                });
            });

            // Keyboard navigation
            document.addEventListener('keydown', (e) => this.handleKeyboard(e));

            // Copy buttons
            document.addEventListener('click', (e) => {
                if (e.target.closest('.customer-copy-btn')) {
                    const btn = e.target.closest('.customer-copy-btn');
                    const targetId = btn.getAttribute('data-copy');
                    const target = document.getElementById(targetId);
                    if (target) {
                        const text = target.textContent || target.innerText;
                        this.copyToClipboard(text, btn);
                    }
                }
            });

            // Note form
            const addNoteBtn = document.getElementById('customer-add-note-btn');
            const cancelNoteBtn = document.getElementById('customer-note-cancel-btn');
            const saveNoteBtn = document.getElementById('customer-note-save-btn');
            const noteTextarea = document.getElementById('customer-note-textarea');
            const noteToolbar = document.getElementById('customer-note-toolbar');

            if (addNoteBtn) addNoteBtn.addEventListener('click', () => this.showNoteForm());
            if (cancelNoteBtn) cancelNoteBtn.addEventListener('click', () => this.hideNoteForm());
            if (saveNoteBtn) saveNoteBtn.addEventListener('click', () => this.submitNote());
            if (noteTextarea) {
                noteTextarea.addEventListener('input', () => this.autoSaveNoteDraft());
                noteTextarea.addEventListener('keydown', (e) => {
                    if (e.ctrlKey && e.key === 'Enter') {
                        this.submitNote();
                    }
                });
            }

            if (noteToolbar) {
                noteToolbar.addEventListener('click', (e) => {
                    const btn = e.target.closest('.customer-note-toolbar-btn');
                    if (btn) {
                        const command = btn.getAttribute('data-command');
                        this.executeNoteCommand(command);
                    }
                });
            }

            // Deal actions
            document.addEventListener('click', (e) => {
                const actionBtn = e.target.closest('.customer-deal-action-btn');
                if (actionBtn) {
                    const action = actionBtn.getAttribute('data-action');
                    const dealId = actionBtn.getAttribute('data-deal-id');
                    this.handleDealAction(action, dealId);
                }
            });

            // Activity filters
            document.addEventListener('click', (e) => {
                const filterBtn = e.target.closest('.customer-filter-btn');
                if (filterBtn) {
                    const filter = filterBtn.getAttribute('data-filter');
                    this.filterActivity(filter);
                }
            });

            // Load more activity
            const loadMoreBtn = document.getElementById('customer-load-more-activity');
            if (loadMoreBtn) {
                loadMoreBtn.addEventListener('click', () => this.loadActivity());
            }

            // Edit customer
            const editBtn = document.getElementById('customer-edit-btn');
            if (editBtn) editBtn.addEventListener('click', () => this.editCustomer());

            // Delete customer
            const deleteBtn = document.getElementById('customer-delete-btn');
            if (deleteBtn) deleteBtn.addEventListener('click', () => this.deleteCustomer());

            // Add task
            const addTaskBtn = document.getElementById('customer-add-task-btn');
            if (addTaskBtn) addTaskBtn.addEventListener('click', () => this.addTask());

            // Create deal
            const createDealBtn = document.getElementById('customer-create-deal-btn');
            if (createDealBtn) createDealBtn.addEventListener('click', () => this.createDeal());

            // Note actions
            document.addEventListener('click', (e) => {
                const noteActionBtn = e.target.closest('.customer-note-action-btn');
                if (noteActionBtn) {
                    const action = noteActionBtn.getAttribute('data-action');
                    const noteId = noteActionBtn.getAttribute('data-note-id');
                    if (action === 'edit') this.editNote(noteId);
                    if (action === 'delete') this.deleteNote(noteId);
                }
            });

            // Mobile swipe gesture
            this.setupSwipeGesture();
        },

        // Setup tab indicator animation
        setupTabIndicator: function() {
            const indicator = document.getElementById('customer-tab-indicator');
            if (!indicator) return;

            const activeTab = document.querySelector('.customer-tab.active');
            if (activeTab) {
                this.updateTabIndicator(activeTab);
            }
        },

        // Update tab indicator position
        updateTabIndicator: function(activeTab) {
            const indicator = document.getElementById('customer-tab-indicator');
            if (!indicator || !activeTab) return;

            const tabRect = activeTab.getBoundingClientRect();
            const tabsContainer = activeTab.closest('.customer-modal-tabs');
            const containerRect = tabsContainer.getBoundingClientRect();

            indicator.style.left = (tabRect.left - containerRect.left) + 'px';
            indicator.style.width = tabRect.width + 'px';
        },

        // Open modal
        openModal: function(customerId, triggerElement = null) {
            if (this.isOpen) return;

            this.triggerElement = triggerElement || document.activeElement;
            this.currentCustomerId = customerId;
            this.isOpen = true;

            const modal = document.getElementById('customer-detail-modal');
            const panel = document.getElementById('customer-modal-panel');
            const backdrop = document.getElementById('customer-modal-backdrop');

            if (!modal || !panel || !backdrop) {
                console.error('Modal elements not found');
                return;
            }

            // Show modal
            modal.style.display = 'flex';
            document.body.style.overflow = 'hidden';

            // Animate in
            requestAnimationFrame(() => {
                backdrop.classList.add('active');
                panel.classList.add('active');
            });

            // Load customer data
            this.loadCustomerData(customerId);

            // Setup focus trap
            this.setupFocusTrap();

            // Announce to screen readers
            this.announceModalOpen();

            // Update URL hash
            window.location.hash = `customer-${customerId}`;
        },

        // Close modal
        closeModal: function() {
            if (!this.isOpen) return;

            const modal = document.getElementById('customer-detail-modal');
            const panel = document.getElementById('customer-modal-panel');
            const backdrop = document.getElementById('customer-modal-backdrop');

            if (!modal || !panel || !backdrop) return;

            // Animate out
            backdrop.classList.remove('active');
            panel.classList.remove('active');

            // Wait for animation
            setTimeout(() => {
                modal.style.display = 'none';
                document.body.style.overflow = '';
                this.isOpen = false;
                this.currentCustomerId = null;
                this.customerData = null;
                this.loadedTabs.clear();
                this.activityPage = 1;

                // Restore focus
                if (this.triggerElement && this.triggerElement.focus) {
                    this.triggerElement.focus();
                }

                // Clear URL hash
                if (window.location.hash.includes('customer-')) {
                    window.history.replaceState('', document.title, window.location.pathname);
                }

                // Announce to screen readers
                this.announceModalClose();
            }, 300);
        },

        // Load customer data
        loadCustomerData: function(customerId) {
            // For now, use placeholder data
            // In production, this would be an AJAX call
            const placeholderData = this.getPlaceholderData(customerId);
            this.customerData = placeholderData;
            this.populateModal(placeholderData);

            // Load default tab
            this.switchTab('overview');
        },

        // Get placeholder data (replace with AJAX in production)
        getPlaceholderData: function(customerId) {
            return {
                id: customerId,
                companyName: 'TechCorp Inc.',
                industry: 'Technology',
                website: 'techcorp.com',
                contactName: 'John Smith',
                contactRole: 'CEO & Founder',
                email: 'john@techcorp.com',
                phone: '+1-555-0123',
                location: 'San Francisco, CA, USA',
                timezone: 'PST (UTC-8)',
                founded: '2018',
                size: '50-100 employees',
                revenue: '$5M - $10M ARR',
                tags: ['Enterprise', 'Tech', 'Hot Lead'],
                dealValue: '$125,000',
                dealStage: 'Proposal Sent',
                dealProgress: 65,
                dealProbability: 65,
                dealCloseDate: 'Dec 15, 2025',
                dealOwner: 'Sarah Johnson',
                leadScore: 95,
                lastContactTime: '2 days ago',
                lastContactMethod: 'Email',
                lastContactSubject: 'Proposal for Q4 Implementation',
                lastContactSnippet: 'Thanks for sending over the proposal. We\'re reviewing it with our team...',
                deals: [
                    {
                        id: 1,
                        name: 'Q4 Enterprise License',
                        value: 125000,
                        stage: 'Proposal',
                        stageNumber: 7,
                        created: 'Oct 15, 2025',
                        closeDate: 'Dec 15, 2025',
                        probability: 65,
                        owner: 'Sarah Johnson'
                    }
                ],
                activityCount: 12,
                dealsCount: 3
            };
        },

        // Populate modal with data
        populateModal: function(data) {
            // Header
            const companyName = document.getElementById('customer-company-name');
            const industryBadge = document.getElementById('customer-industry-badge');
            const websiteLink = document.getElementById('customer-website-link');
            const websiteText = document.getElementById('customer-website-text');
            const avatarInitials = document.getElementById('customer-avatar-initials');

            if (companyName) companyName.textContent = data.companyName;
            if (industryBadge) industryBadge.textContent = data.industry;
            if (websiteLink) websiteLink.href = `https://${data.website}`;
            if (websiteText) websiteText.textContent = data.website;
            if (avatarInitials) {
                avatarInitials.textContent = data.companyName.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
            }

            // Contact info
            const contactName = document.getElementById('customer-contact-name');
            const contactRole = document.getElementById('customer-contact-role');
            const contactEmail = document.getElementById('customer-contact-email');
            const contactPhone = document.getElementById('customer-contact-phone');
            const contactLocation = document.getElementById('customer-contact-location');
            const contactTimezone = document.getElementById('customer-contact-timezone');

            if (contactName) contactName.textContent = data.contactName;
            if (contactRole) contactRole.textContent = data.contactRole;
            if (contactEmail) contactEmail.textContent = data.email;
            if (contactPhone) {
                contactPhone.textContent = data.phone;
                contactPhone.href = `tel:${data.phone.replace(/\D/g, '')}`;
            }
            if (contactLocation) contactLocation.textContent = data.location;
            if (contactTimezone) contactTimezone.textContent = data.timezone;

            // Company details
            const founded = document.getElementById('customer-founded');
            const size = document.getElementById('customer-size');
            const revenue = document.getElementById('customer-revenue');
            const industry = document.getElementById('customer-industry');

            if (founded) founded.textContent = data.founded;
            if (size) size.textContent = data.size;
            if (revenue) revenue.textContent = data.revenue;
            if (industry) industry.textContent = data.industry;

            // Deal info
            const dealValue = document.getElementById('customer-deal-value');
            const dealStageName = document.getElementById('customer-deal-stage-name');
            const dealProgress = document.getElementById('customer-deal-progress');
            const dealProbability = document.getElementById('customer-deal-probability');
            const dealCloseDate = document.getElementById('customer-deal-close-date');
            const dealOwner = document.getElementById('customer-deal-owner');

            if (dealValue) dealValue.textContent = data.dealValue;
            if (dealStageName) dealStageName.textContent = data.dealStage;
            if (dealProgress) dealProgress.style.width = data.dealProgress + '%';
            if (dealProbability) {
                dealProbability.textContent = data.dealProbability + '%';
                dealProbability.className = 'customer-probability-badge customer-probability-' + 
                    (data.dealProbability >= 70 ? 'high' : data.dealProbability >= 40 ? 'medium' : 'low');
            }
            if (dealCloseDate) dealCloseDate.textContent = data.dealCloseDate;
            if (dealOwner) dealOwner.textContent = data.dealOwner;

            // Lead score
            this.calculateLeadScore(data.leadScore);

            // Last contact
            const lastContactTime = document.getElementById('customer-last-contact-time');
            const lastContactMethod = document.getElementById('customer-last-contact-method');
            const lastContactSubject = document.getElementById('customer-last-contact-subject');
            const lastContactSnippet = document.getElementById('customer-last-contact-snippet');

            if (lastContactTime) lastContactTime.textContent = data.lastContactTime;
            if (lastContactMethod) lastContactMethod.textContent = data.lastContactMethod;
            if (lastContactSubject) lastContactSubject.textContent = data.lastContactSubject;
            if (lastContactSnippet) lastContactSnippet.textContent = data.lastContactSnippet;

            // Badges
            const dealsBadge = document.getElementById('deals-badge');
            const activityBadge = document.getElementById('activity-badge');

            if (dealsBadge) dealsBadge.textContent = data.dealsCount || 0;
            if (activityBadge) activityBadge.textContent = data.activityCount || 0;

            // Update current time
            this.updateCurrentTime();

            // Store customer ID in data attribute
            const modalData = document.getElementById('customer-modal-data');
            if (modalData) modalData.setAttribute('data-customer-id', data.id);
        },

        // Switch tab
        switchTab: function(tabName) {
            if (this.currentTab === tabName) return;

            // Update tab buttons
            const tabs = document.querySelectorAll('.customer-tab');
            tabs.forEach(tab => {
                const isActive = tab.getAttribute('data-tab') === tabName;
                tab.classList.toggle('active', isActive);
                tab.setAttribute('aria-selected', isActive);
            });

            // Update tab indicator
            const activeTab = document.querySelector('.customer-tab.active');
            if (activeTab) {
                this.updateTabIndicator(activeTab);
            }

            // Update tab content
            const contents = document.querySelectorAll('.customer-tab-content');
            contents.forEach(content => {
                const isActive = content.id === `tab-content-${tabName}`;
                if (isActive) {
                    content.style.display = 'block';
                    setTimeout(() => content.classList.add('active'), 10);
                } else {
                    content.classList.remove('active');
                    setTimeout(() => {
                        if (!content.classList.contains('active')) {
                            content.style.display = 'none';
                        }
                    }, 200);
                }
            });

            this.currentTab = tabName;

            // Lazy load tab content
            if (!this.loadedTabs.has(tabName)) {
                this.loadTabContent(tabName);
                this.loadedTabs.add(tabName);
            }

            // Update URL hash
            window.location.hash = `customer-${this.currentCustomerId}-${tabName}`;
        },

        // Load tab content
        loadTabContent: function(tabName) {
            switch(tabName) {
                case 'deals':
                    this.loadDeals();
                    break;
                case 'activity':
                    this.loadActivity();
                    break;
                case 'notes':
                    this.loadNotes();
                    break;
            }
        },

        // Load deals
        loadDeals: function() {
            const container = document.getElementById('customer-deals-container');
            const emptyState = document.getElementById('customer-deals-empty');

            if (!this.customerData || !this.customerData.deals || this.customerData.deals.length === 0) {
                if (container) container.style.display = 'none';
                if (emptyState) emptyState.style.display = 'flex';
                return;
            }

            if (container) container.style.display = 'block';
            if (emptyState) emptyState.style.display = 'none';

            // Deals are already in the template, just show/hide
        },

        // Load activity
        loadActivity: function(page = 1) {
            // Placeholder - in production, this would be an AJAX call
            this.activityPage = page;
            // Activity items are already in the template
        },

        // Filter activity
        filterActivity: function(filter) {
            const filterBtns = document.querySelectorAll('.customer-filter-btn');
            filterBtns.forEach(btn => {
                btn.classList.toggle('active', btn.getAttribute('data-filter') === filter);
            });

            const activityItems = document.querySelectorAll('.customer-activity-item');
            activityItems.forEach(item => {
                const type = item.getAttribute('data-type');
                const shouldShow = filter === 'all' || type === filter;
                item.style.display = shouldShow ? 'block' : 'none';
            });

            this.activityFilters.current = filter;
        },

        // Load notes
        loadNotes: function() {
            // Notes are already in the template
            // In production, this would load from server
        },

        // Copy to clipboard
        copyToClipboard: function(text, button) {
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(text).then(() => {
                    this.showCopyFeedback(button);
                    if (typeof ToastManager !== 'undefined') {
                        ToastManager.success('Copied to clipboard');
                    }
                }).catch(err => {
                    console.error('Failed to copy:', err);
                    this.fallbackCopy(text, button);
                });
            } else {
                this.fallbackCopy(text, button);
            }
        },

        // Fallback copy method
        fallbackCopy: function(text, button) {
            const textarea = document.createElement('textarea');
            textarea.value = text;
            textarea.style.position = 'fixed';
            textarea.style.opacity = '0';
            document.body.appendChild(textarea);
            textarea.select();
            try {
                document.execCommand('copy');
                this.showCopyFeedback(button);
                if (typeof ToastManager !== 'undefined') {
                    ToastManager.success('Copied to clipboard');
                }
            } catch (err) {
                console.error('Fallback copy failed:', err);
                if (typeof ToastManager !== 'undefined') {
                    ToastManager.error('Failed to copy');
                }
            }
            document.body.removeChild(textarea);
        },

        // Show copy feedback
        showCopyFeedback: function(button) {
            if (!button) return;
            button.classList.add('copied');
            setTimeout(() => {
                button.classList.remove('copied');
            }, 2000);
        },

        // Submit note
        submitNote: function() {
            const textarea = document.getElementById('customer-note-textarea');
            if (!textarea || !textarea.value.trim()) return;

            const noteText = textarea.value.trim();
            const customerId = this.currentCustomerId;

            // In production, this would be an AJAX call
            // For now, just add to the list
            this.addNoteToList(noteText);

            // Clear form
            textarea.value = '';
            this.hideNoteForm();
            this.clearNoteDraft();

            if (typeof ToastManager !== 'undefined') {
                ToastManager.success('Note saved successfully');
            }
        },

        // Add note to list
        addNoteToList: function(noteText) {
            const notesList = document.getElementById('customer-notes-list');
            if (!notesList) return;

            const now = new Date();
            const timestamp = now.toLocaleString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
                hour: 'numeric',
                minute: '2-digit'
            });

            const noteItem = document.createElement('div');
            noteItem.className = 'customer-note-item';
            noteItem.innerHTML = `
                <div class="customer-note-header">
                    <div class="customer-note-author">
                        <div class="customer-owner-avatar customer-owner-avatar-sm">
                            <span class="customer-owner-initials">U</span>
                        </div>
                        <div class="customer-note-author-info">
                            <span class="customer-note-author-name">You</span>
                            <span class="customer-note-timestamp">${timestamp}</span>
                        </div>
                    </div>
                    <div class="customer-note-actions">
                        <button class="customer-note-action-btn" data-action="edit" data-note-id="${Date.now()}" aria-label="Edit note">
                            <i class="material-icons">edit</i>
                        </button>
                        <button class="customer-note-action-btn" data-action="delete" data-note-id="${Date.now()}" aria-label="Delete note">
                            <i class="material-icons">delete</i>
                        </button>
                    </div>
                </div>
                <div class="customer-note-content">${this.escapeHtml(noteText).replace(/\n/g, '<br>')}</div>
            `;

            notesList.insertBefore(noteItem, notesList.firstChild);
        },

        // Escape HTML
        escapeHtml: function(text) {
            const div = document.createElement('div');
            div.textContent = text;
            return div.innerHTML;
        },

        // Show note form
        showNoteForm: function() {
            const formContainer = document.getElementById('customer-note-form-container');
            const textarea = document.getElementById('customer-note-textarea');
            if (formContainer) {
                formContainer.style.display = 'block';
                if (textarea) {
                    textarea.focus();
                    // Load draft if exists
                    const draft = this.loadNoteDraft();
                    if (draft) textarea.value = draft;
                }
            }
        },

        // Hide note form
        hideNoteForm: function() {
            const formContainer = document.getElementById('customer-note-form-container');
            if (formContainer) {
                formContainer.style.display = 'none';
            }
        },

        // Auto-save note draft
        autoSaveNoteDraft: function() {
            const textarea = document.getElementById('customer-note-textarea');
            if (!textarea) return;

            clearTimeout(this.noteDraftTimer);
            this.noteDraftTimer = setTimeout(() => {
                const draft = textarea.value;
                if (draft) {
                    localStorage.setItem(`customer-note-draft-${this.currentCustomerId}`, draft);
                } else {
                    localStorage.removeItem(`customer-note-draft-${this.currentCustomerId}`);
                }
            }, 500);
        },

        // Load note draft
        loadNoteDraft: function() {
            if (!this.currentCustomerId) return null;
            const draft = localStorage.getItem(`customer-note-draft-${this.currentCustomerId}`);
            return draft;
        },

        // Clear note draft
        clearNoteDraft: function() {
            if (!this.currentCustomerId) return;
            localStorage.removeItem(`customer-note-draft-${this.currentCustomerId}`);
        },

        // Execute note command (formatting)
        executeNoteCommand: function(command) {
            const textarea = document.getElementById('customer-note-textarea');
            if (!textarea) return;

            textarea.focus();
            document.execCommand(command, false, null);
        },

        // Edit customer
        editCustomer: function() {
            // In production, this would open an edit form or navigate to edit page
            if (typeof ToastManager !== 'undefined') {
                ToastManager.info('Edit functionality - to be implemented');
            }
        },

        // Delete customer
        deleteCustomer: function() {
            const customerName = this.customerData ? this.customerData.companyName : 'this customer';
            if (!confirm(`Are you sure you want to delete ${customerName}? This action cannot be undone.`)) {
                return;
            }

            // In production, this would be an AJAX call
            if (typeof ToastManager !== 'undefined') {
                ToastManager.success('Customer deleted successfully');
            }

            this.closeModal();
        },

        // Calculate lead score
        calculateLeadScore: function(score) {
            const scoreNumber = document.getElementById('customer-score-number');
            const scoreLabel = document.getElementById('customer-score-label');
            const scoreCircle = document.getElementById('customer-score-circle');

            if (scoreNumber) scoreNumber.textContent = score;

            let label = 'Cold Lead';
            let className = 'customer-score-cold';
            if (score >= 80) {
                label = 'Hot Lead';
                className = 'customer-score-hot';
            } else if (score >= 60) {
                label = 'Warm Lead';
                className = 'customer-score-warm';
            } else if (score >= 40) {
                label = 'Medium Lead';
                className = 'customer-score-medium';
            }

            if (scoreLabel) scoreLabel.textContent = label;
            if (scoreCircle) {
                scoreCircle.className = 'customer-score-progress ' + className;
                const circumference = 2 * Math.PI * 54;
                const offset = circumference - (score / 100) * circumference;
                scoreCircle.style.strokeDashoffset = offset;
            }
        },

        // Update current time
        updateCurrentTime: function() {
            const timeDisplay = document.getElementById('customer-current-time');
            if (!timeDisplay) return;

            const updateTime = () => {
                const now = new Date();
                const timeString = now.toLocaleTimeString('en-US', {
                    hour: 'numeric',
                    minute: '2-digit',
                    timeZoneName: 'short'
                });
                timeDisplay.textContent = `(${timeString})`;
            };

            updateTime();
            setInterval(updateTime, 60000); // Update every minute
        },

        // Handle deal action
        handleDealAction: function(action, dealId) {
            switch(action) {
                case 'view':
                    // Navigate to deal detail
                    if (typeof ToastManager !== 'undefined') {
                        ToastManager.info('View deal - to be implemented');
                    }
                    break;
                case 'edit':
                    // Edit deal
                    if (typeof ToastManager !== 'undefined') {
                        ToastManager.info('Edit deal - to be implemented');
                    }
                    break;
                case 'move':
                    // Move to next stage
                    if (typeof ToastManager !== 'undefined') {
                        ToastManager.info('Move deal - to be implemented');
                    }
                    break;
            }
        },

        // Add task
        addTask: function() {
            if (typeof ToastManager !== 'undefined') {
                ToastManager.info('Add task - to be implemented');
            }
        },

        // Create deal
        createDeal: function() {
            if (typeof ToastManager !== 'undefined') {
                ToastManager.info('Create deal - to be implemented');
            }
        },

        // Edit note
        editNote: function(noteId) {
            if (typeof ToastManager !== 'undefined') {
                ToastManager.info('Edit note - to be implemented');
            }
        },

        // Delete note
        deleteNote: function(noteId) {
            if (!confirm('Are you sure you want to delete this note?')) return;

            // In production, this would be an AJAX call
            const noteItem = document.querySelector(`[data-note-id="${noteId}"]`)?.closest('.customer-note-item');
            if (noteItem) {
                noteItem.remove();
                if (typeof ToastManager !== 'undefined') {
                    ToastManager.success('Note deleted');
                }
            }
        },

        // Setup focus trap
        setupFocusTrap: function() {
            const modal = document.getElementById('customer-detail-modal');
            if (!modal) return;

            this.focusableElements = modal.querySelectorAll(
                'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
            );

            if (this.focusableElements.length === 0) return;

            this.firstFocusable = this.focusableElements[0];
            this.lastFocusable = this.focusableElements[this.focusableElements.length - 1];

            // Focus first element
            setTimeout(() => {
                if (this.firstFocusable) this.firstFocusable.focus();
            }, 100);
        },

        // Handle keyboard
        handleKeyboard: function(e) {
            if (!this.isOpen) return;

            // Escape to close
            if (e.key === 'Escape') {
                e.preventDefault();
                this.closeModal();
                return;
            }

            // Tab trap
            if (e.key === 'Tab') {
                if (e.shiftKey) {
                    if (document.activeElement === this.firstFocusable) {
                        e.preventDefault();
                        if (this.lastFocusable) this.lastFocusable.focus();
                    }
                } else {
                    if (document.activeElement === this.lastFocusable) {
                        e.preventDefault();
                        if (this.firstFocusable) this.firstFocusable.focus();
                    }
                }
            }

            // Arrow keys for tab navigation
            if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
                const tabs = Array.from(document.querySelectorAll('.customer-tab'));
                const currentIndex = tabs.findIndex(tab => tab.classList.contains('active'));
                if (currentIndex === -1) return;

                let newIndex;
                if (e.key === 'ArrowLeft') {
                    newIndex = currentIndex > 0 ? currentIndex - 1 : tabs.length - 1;
                } else {
                    newIndex = currentIndex < tabs.length - 1 ? currentIndex + 1 : 0;
                }

                e.preventDefault();
                const newTab = tabs[newIndex];
                if (newTab) {
                    const tabName = newTab.getAttribute('data-tab');
                    this.switchTab(tabName);
                    newTab.focus();
                }
            }
        },

        // Setup swipe gesture (mobile)
        setupSwipeGesture: function() {
            let touchStartY = 0;
            let touchEndY = 0;
            const panel = document.getElementById('customer-modal-panel');

            if (!panel) return;

            panel.addEventListener('touchstart', (e) => {
                touchStartY = e.changedTouches[0].screenY;
            }, { passive: true });

            panel.addEventListener('touchend', (e) => {
                touchEndY = e.changedTouches[0].screenY;
                this.handleSwipe(touchStartY, touchEndY);
            }, { passive: true });
        },

        // Handle swipe
        handleSwipe: function(startY, endY) {
            const swipeThreshold = 100;
            const diff = startY - endY;

            // Swipe down to close (only on mobile)
            if (diff < -swipeThreshold && window.innerWidth < 768) {
                this.closeModal();
            }
        },

        // Announce modal open
        announceModalOpen: function() {
            const announcement = document.createElement('div');
            announcement.setAttribute('role', 'status');
            announcement.setAttribute('aria-live', 'polite');
            announcement.className = 'sr-only';
            announcement.textContent = 'Customer detail modal opened';
            document.body.appendChild(announcement);
            setTimeout(() => document.body.removeChild(announcement), 1000);
        },

        // Announce modal close
        announceModalClose: function() {
            const announcement = document.createElement('div');
            announcement.setAttribute('role', 'status');
            announcement.setAttribute('aria-live', 'polite');
            announcement.className = 'sr-only';
            announcement.textContent = 'Customer detail modal closed';
            document.body.appendChild(announcement);
            setTimeout(() => document.body.removeChild(announcement), 1000);
        }
    };

    // ============================================
    // Global Functions
    // ============================================
    window.openCustomerModal = function(customerId, triggerElement) {
        CustomerModal.openModal(customerId, triggerElement);
    };

    window.closeCustomerModal = function() {
        CustomerModal.closeModal();
    };

    // ============================================
    // Initialize on DOM ready
    // ============================================
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => CustomerModal.init());
    } else {
        CustomerModal.init();
    }

    // Handle URL hash changes
    window.addEventListener('hashchange', () => {
        const hash = window.location.hash;
        const match = hash.match(/customer-(\d+)(?:-(\w+))?/);
        if (match) {
            const customerId = match[1];
            const tab = match[2] || 'overview';
            if (!CustomerModal.isOpen) {
                CustomerModal.openModal(customerId);
            } else if (CustomerModal.currentCustomerId === customerId) {
                CustomerModal.switchTab(tab);
            }
        }
    });

})();

