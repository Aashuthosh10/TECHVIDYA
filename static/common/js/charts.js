/* Chart Configuration for Django CRM */
/* Chart.js setup with beautiful styling and animations */

(function() {
    'use strict';

    // Check if Chart.js is available
    if (typeof Chart === 'undefined') {
        console.warn('Chart.js is not loaded. Charts will not be available.');
        return;
    }

    const ChartManager = {
        // Default chart configuration
        defaultConfig: {
            responsive: true,
            maintainAspectRatio: false,
            animation: {
                duration: 1000,
                easing: 'easeInOutQuart'
            },
            plugins: {
                legend: {
                    display: true,
                    position: 'top',
                    labels: {
                        usePointStyle: true,
                        padding: 15,
                        font: {
                            family: 'Inter',
                            size: 12
                        }
                    }
                },
                tooltip: {
                    backgroundColor: 'rgba(0, 0, 0, 0.8)',
                    padding: 12,
                    titleFont: {
                        family: 'Inter',
                        size: 14,
                        weight: '600'
                    },
                    bodyFont: {
                        family: 'Inter',
                        size: 12
                    },
                    borderColor: 'rgba(255, 255, 255, 0.1)',
                    borderWidth: 1,
                    cornerRadius: 8,
                    displayColors: true
                }
            },
            scales: {
                x: {
                    grid: {
                        display: false
                    },
                    ticks: {
                        font: {
                            family: 'Inter',
                            size: 11
                        }
                    }
                },
                y: {
                    grid: {
                        color: 'rgba(0, 0, 0, 0.05)'
                    },
                    ticks: {
                        font: {
                            family: 'Inter',
                            size: 11
                        }
                    }
                }
            }
        },

        // Color palette
        colors: {
            primary: '#2563EB',
            primaryLight: '#60A5FA',
            success: '#10B981',
            warning: '#F59E0B',
            danger: '#EF4444',
            info: '#3B82F6',
            gradient: ['#1E3A8A', '#3B82F6', '#60A5FA', '#93C5FD']
        },

        // Dark mode colors
        darkColors: {
            primary: '#3B82F6',
            primaryLight: '#60A5FA',
            success: '#10B981',
            warning: '#F59E0B',
            danger: '#EF4444',
            info: '#3B82F6',
            gradient: ['#1E3A5F', '#2563EB', '#3B82F6', '#60A5FA']
        },

        // Get current theme colors
        getColors: function() {
            const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
            return isDark ? this.darkColors : this.colors;
        },

        // Create pipeline chart (horizontal bar)
        createPipelineChart: function(canvasId, data) {
            const ctx = document.getElementById(canvasId);
            if (!ctx) return null;

            const colors = this.getColors();
            
            return new Chart(ctx, {
                type: 'bar',
                data: {
                    labels: data.labels || [],
                    datasets: [{
                        label: data.label || 'Pipeline Value',
                        data: data.values || [],
                        backgroundColor: colors.gradient,
                        borderRadius: 8,
                        borderSkipped: false
                    }]
                },
                options: {
                    ...this.defaultConfig,
                    indexAxis: 'y',
                    plugins: {
                        ...this.defaultConfig.plugins,
                        legend: {
                            display: false
                        }
                    },
                    scales: {
                        x: {
                            ...this.defaultConfig.scales.x,
                            beginAtZero: true,
                            ticks: {
                                ...this.defaultConfig.scales.x.ticks,
                                callback: function(value) {
                                    return '$' + value.toLocaleString();
                                }
                            }
                        },
                        y: {
                            ...this.defaultConfig.scales.y,
                            grid: {
                                display: false
                            }
                        }
                    }
                }
            });
        },

        // Create line chart
        createLineChart: function(canvasId, data) {
            const ctx = document.getElementById(canvasId);
            if (!ctx) return null;

            const colors = this.getColors();
            
            return new Chart(ctx, {
                type: 'line',
                data: {
                    labels: data.labels || [],
                    datasets: data.datasets || []
                },
                options: {
                    ...this.defaultConfig,
                    elements: {
                        line: {
                            tension: 0.4,
                            borderWidth: 3
                        },
                        point: {
                            radius: 4,
                            hoverRadius: 6
                        }
                    },
                    interaction: {
                        intersect: false,
                        mode: 'index'
                    }
                }
            });
        },

        // Create doughnut/pie chart
        createDoughnutChart: function(canvasId, data) {
            const ctx = document.getElementById(canvasId);
            if (!ctx) return null;

            const colors = this.getColors();
            
            return new Chart(ctx, {
                type: 'doughnut',
                data: {
                    labels: data.labels || [],
                    datasets: [{
                        data: data.values || [],
                        backgroundColor: colors.gradient,
                        borderWidth: 0
                    }]
                },
                options: {
                    ...this.defaultConfig,
                    cutout: '60%',
                    plugins: {
                        ...this.defaultConfig.plugins,
                        legend: {
                            position: 'bottom'
                        }
                    }
                }
            });
        },

        // Animate chart on scroll
        setupScrollAnimation: function(chart) {
            if (!('IntersectionObserver' in window)) {
                return;
            }

            const canvas = chart.canvas;
            const observer = new IntersectionObserver((entries) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        // Reset and animate chart
                        chart.update('active');
                        observer.unobserve(canvas);
                    }
                });
            }, { threshold: 0.5 });

            observer.observe(canvas);
        },

        // Update chart colors based on theme
        updateChartTheme: function(chart) {
            const colors = this.getColors();
            const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
            
            // Update chart colors
            if (chart.data.datasets) {
                chart.data.datasets.forEach(dataset => {
                    if (dataset.backgroundColor) {
                        dataset.backgroundColor = colors.gradient;
                    }
                });
            }
            
            // Update scale colors
            if (chart.options.scales) {
                Object.keys(chart.options.scales).forEach(scaleKey => {
                    const scale = chart.options.scales[scaleKey];
                    if (scale.grid) {
                        scale.grid.color = isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.05)';
                    }
                    if (scale.ticks) {
                        scale.ticks.color = isDark ? '#A0A0A0' : '#6B7280';
                    }
                });
            }
            
            chart.update();
        },

        // Initialize all charts on page
        init: function() {
            // Listen for theme changes
            document.addEventListener('themeChanged', () => {
                // Update all existing charts
                Chart.instances.forEach(chart => {
                    this.updateChartTheme(chart);
                });
            });

            // Auto-initialize charts with data attributes
            const chartElements = document.querySelectorAll('[data-chart-type]');
            chartElements.forEach(element => {
                const chartType = element.getAttribute('data-chart-type');
                const dataJson = element.getAttribute('data-chart-data');
                
                if (dataJson) {
                    try {
                        const data = JSON.parse(dataJson);
                        const chartId = element.id || `chart-${Math.random().toString(36).substr(2, 9)}`;
                        element.id = chartId;
                        
                        let chart;
                        switch (chartType) {
                            case 'pipeline':
                                chart = this.createPipelineChart(chartId, data);
                                break;
                            case 'line':
                                chart = this.createLineChart(chartId, data);
                                break;
                            case 'doughnut':
                                chart = this.createDoughnutChart(chartId, data);
                                break;
                        }
                        
                        if (chart) {
                            this.setupScrollAnimation(chart);
                        }
                    } catch (e) {
                        console.error('Error parsing chart data:', e);
                    }
                }
            });
        }
    };

    // Initialize when DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => ChartManager.init());
    } else {
        ChartManager.init();
    }

    // Expose globally
    window.ChartManager = ChartManager;
})();

