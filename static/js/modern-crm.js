/**
 * Modern CRM JavaScript
 * Handles dropdowns, filters, and interactive features
 */

// Dropdown functionality
document.addEventListener('DOMContentLoaded', function() {
    // Initialize all dropdowns
    document.querySelectorAll('.dropdown').forEach(dropdown => {
        const toggle = dropdown.querySelector('.dropdown-toggle');
        if (toggle) {
            toggle.addEventListener('click', (e) => {
                e.stopPropagation();
                dropdown.classList.toggle('active');
            });
        }
    });

    // Close dropdowns when clicking outside
    document.addEventListener('click', (e) => {
        if (!e.target.closest('.dropdown')) {
            document.querySelectorAll('.dropdown').forEach(d => {
                d.classList.remove('active');
            });
        }
    });

    // Filter functionality
    const filterInputs = document.querySelectorAll('[data-filter]');
    filterInputs.forEach(input => {
        input.addEventListener('change', function() {
            applyFilters();
        });
    });

    // Search debounce
    const searchInputs = document.querySelectorAll('input[type="search"]');
    searchInputs.forEach(input => {
        let timeout;
        input.addEventListener('input', function() {
            clearTimeout(timeout);
            timeout = setTimeout(() => {
                if (input.closest('form')) {
                    input.closest('form').submit();
                }
            }, 500);
        });
    });

    // Select all checkbox
    const selectAllCheckboxes = document.querySelectorAll('#select-all');
    selectAllCheckboxes.forEach(selectAll => {
        selectAll.addEventListener('change', function() {
            const checkboxes = selectAll.closest('table')?.querySelectorAll('input[type="checkbox"].lead-checkbox, input[type="checkbox"].deal-checkbox, input[type="checkbox"].contact-checkbox');
            if (checkboxes) {
                checkboxes.forEach(cb => {
                    cb.checked = selectAll.checked;
                });
            }
        });
    });

    // Table row click (for better UX)
    document.querySelectorAll('.table tbody tr').forEach(row => {
        const link = row.querySelector('a[href*="/change/"]');
        if (link) {
            row.style.cursor = 'pointer';
            row.addEventListener('click', (e) => {
                if (!e.target.closest('button, a, input')) {
                    window.location.href = link.href;
                }
            });
        }
    });
});

// Debounce function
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

// Export function
function exportLeads(format = 'csv') {
    const selected = Array.from(document.querySelectorAll('input[type="checkbox"]:checked'))
        .map(cb => cb.value)
        .filter(v => v);
    
    if (selected.length === 0) {
        alert('Please select at least one item to export');
        return;
    }
    
    // Create export URL
    const params = new URLSearchParams({
        format: format,
        ids: selected.join(',')
    });
    
    window.location.href = `/export/?${params.toString()}`;
}

// Apply filters
function applyFilters() {
    const form = document.querySelector('form[method="get"]');
    if (form) {
        form.submit();
    }
}

// Theme toggle (if not already in base template)
if (document.getElementById('theme-toggle')) {
    document.getElementById('theme-toggle').addEventListener('click', function() {
        const html = document.documentElement;
        const currentTheme = html.getAttribute('data-theme');
        const newTheme = currentTheme === 'light' ? 'dark' : 'light';
        html.setAttribute('data-theme', newTheme);
        localStorage.setItem('theme', newTheme);
        
        const icon = this.querySelector('span');
        if (icon) {
            icon.textContent = newTheme === 'light' ? '🌙' : '☀️';
        }
    });
}

// Load saved theme
const savedTheme = localStorage.getItem('theme') || 'light';
document.documentElement.setAttribute('data-theme', savedTheme);

