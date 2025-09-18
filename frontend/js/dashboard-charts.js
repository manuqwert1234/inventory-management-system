// Dashboard Charts Module - Extends the Dashboard class with chart rendering functionality

// Ensure Dashboard class is loaded
if (typeof Dashboard === 'undefined') {
    console.error('Dashboard class must be loaded before dashboard-charts.js');
} else {
    Object.assign(Dashboard.prototype, {
        // Initialize chart instances
        salesChart: null,
        topProductsChart: null,
        inventoryValueChart: null,
        stockLevelsChart: null,
        
        // Handle logout
        logout() {
            // Clear any chart instances to prevent memory leaks
            [this.salesChart, this.topProductsChart, this.inventoryValueChart, this.stockLevelsChart].forEach(chart => {
                if (chart) {
                    chart.destroy();
                }
            });
            
            // Clear any dashboard data
            this.clearDashboardData();
            
            // Notify user
            console.log('Logout successful');
        },
        
        // Clear dashboard data
        clearDashboardData() {
            // Clear chart data
            if (this.salesChart) this.salesChart.data.labels = [];
            if (this.topProductsChart) this.topProductsChart.data.labels = [];
            if (this.inventoryValueChart) this.inventoryValueChart.data.labels = [];
            if (this.stockLevelsChart) this.stockLevelsChart.data.labels = [];
            
            // Clear any other dashboard data
            this.dashboardData = null;
        },
        // Render sales over time chart
        renderSalesChart(salesData) {
            const ctx = document.getElementById('sales-chart');
            if (!ctx) {
                console.error('Sales chart canvas not found');
                return;
            }
            
            // Set a reasonable height for the chart container
            const container = ctx.parentElement;
            if (container) {
                container.style.height = '400px'; // Fixed height for the chart
                container.style.position = 'relative'; // Required for responsive behavior
            }
            
            // Set canvas dimensions
            ctx.style.width = '100%';
            ctx.style.height = '100%';
            
            // Destroy previous chart if it exists
            if (this.salesChart) {
                this.salesChart.destroy();
            }
            
            // Ensure salesData is an array and has data
            if (!Array.isArray(salesData) || salesData.length === 0) {
                console.warn('No sales data available or invalid format');
                // Create empty chart with message
                this.salesChart = new Chart(ctx, {
                    type: 'line',
                    data: { labels: [], datasets: [] },
                    options: {
                        responsive: true,
                        maintainAspectRatio: true,
                        aspectRatio: 2,
                        plugins: {
                            title: {
                                display: true,
                                text: 'No sales data available',
                                font: { size: 14 }
                            }
                        },
                        scales: {
                            y: {
                                beginAtZero: true
                            }
                        }
                    }
                });
                return;
            }
            
            // Prepare data
            const labels = salesData.map(item => {
                const date = new Date(item.date);
                return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
            });
            
            const data = salesData.map(item => item.revenue || 0);
            
            // Create chart
            this.salesChart = new Chart(ctx, {
                type: 'line',
                data: {
                    labels: labels,
                    datasets: [{
                        label: 'Revenue ($)',
                        data: data,
                        borderColor: 'rgba(54, 162, 235, 1)',
                        backgroundColor: 'rgba(54, 162, 235, 0.1)',
                        borderWidth: 2,
                        fill: true,
                        tension: 0.4
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: {
                            display: true,
                            position: 'top'
                        }
                    },
                    scales: {
                        y: {
                            beginAtZero: true,
                            ticks: {
                                callback: function(value) {
                                    return '$' + value.toLocaleString();
                                }
                            }
                        }
                    }
                }
            });
        },
        
        // Render sales over time chart (alternative implementation)
        renderSalesChartAlternative(salesData) {
            const ctx = document.getElementById('sales-chart-alt');
            if (!ctx) return;
        
        // Destroy previous chart if it exists
        if (this.salesChart) {
            this.salesChart.destroy();
        }
        
        // Ensure salesData is an array and has data
        if (!Array.isArray(salesData) || salesData.length === 0) {
            console.warn('No sales data available or invalid format');
            // Create empty chart with message
            this.salesChart = new Chart(ctx, {
                type: 'line',
                data: { labels: [], datasets: [] },
                options: {
                    responsive: true,
                    maintainAspectRatio: true,
                    aspectRatio: 2,
                    plugins: {
                        title: {
                            display: true,
                            text: 'No sales data available',
                            font: { size: 14 }
                        }
                    },
                    scales: {
                        y: {
                            beginAtZero: true
                        }
                    }
                }
            });
            return;
        }
        
        // Prepare data
        const labels = salesData.map(item => {
            const date = new Date(item.date);
            return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        });
        
        const data = salesData.map(item => item.revenue || 0);
        
        // Create chart
        this.salesChart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Daily Revenue',
                    data: data,
                    borderColor: 'rgba(75, 192, 192, 1)',
                    backgroundColor: 'rgba(75, 192, 192, 0.2)',
                    tension: 0.3,
                    fill: true,
                    pointBackgroundColor: 'white',
                    pointBorderColor: 'rgba(75, 192, 192, 1)',
                    pointRadius: 3,
                    pointHoverRadius: 5
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: false
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                return `$${context.raw.toLocaleString()}`;
                            }
                        }
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            callback: function(value) {
                                return '$' + value.toLocaleString();
                            }
                        }
                    }
                }
            }
        });
    },

    // Render top products chart
    renderTopProductsChart(products) {
        const ctx = document.getElementById('top-products-chart');
        if (!ctx) return;
        
        // Destroy previous chart if it exists
        if (this.topProductsChart) {
            this.topProductsChart.destroy();
        }
        
        // Prepare data
        const labels = products.map(p => p.name);
        const data = products.map(p => p.quantity_sold);
        
        // Create chart
        this.topProductsChart = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: labels,
                datasets: [{
                    data: data,
                    backgroundColor: [
                        'rgba(54, 162, 235, 0.7)',
                        'rgba(255, 99, 132, 0.7)',
                        'rgba(255, 206, 86, 0.7)',
                        'rgba(75, 192, 192, 0.7)',
                        'rgba(153, 102, 255, 0.7)'
                    ],
                    borderColor: [
                        'rgba(54, 162, 235, 1)',
                        'rgba(255, 99, 132, 1)',
                        'rgba(255, 206, 86, 1)',
                        'rgba(75, 192, 192, 1)',
                        'rgba(153, 102, 255, 1)'
                    ],
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'right',
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                const label = context.label || '';
                                const value = context.raw || 0;
                                const total = context.dataset.data.reduce((a, b) => a + b, 0);
                                const percentage = Math.round((value / total) * 100);
                                return `${label}: ${value} units (${percentage}%)`;
                            }
                        }
                    }
                },
                cutout: '70%',
                radius: '90%'
            }
        });
    },
    
    // Render low stock items table
    renderLowStockTable(forecasts) {
        const tbody = document.getElementById('low-stock-items');
        if (!tbody) return;
        
        // Clear existing rows
        tbody.innerHTML = '';
        
        if (forecasts.length === 0) {
            const tr = document.createElement('tr');
            tr.innerHTML = '<td colspan="6" class="text-center py-4">No low stock items found</td>';
            tbody.appendChild(tr);
            return;
        }
        
        // Add rows for each low stock item
        forecasts.forEach(item => {
            const tr = document.createElement('tr');
            
            // Determine status badge
            let statusClass = 'badge-success';
            if (item.reorder_status === 'Reorder Now') {
                statusClass = 'badge-danger';
            } else if (item.reorder_status === 'Reorder Soon') {
                statusClass = 'badge-warning';
            }
            
            tr.innerHTML = `
                <td>${item.product_name || 'N/A'}</td>
                <td>${item.sku || 'N/A'}</td>
                <td>${item.current_stock || 0}</td>
                <td>${item.days_until_depletion !== undefined ? Math.round(item.days_until_depletion) : 'N/A'} days</td>
                <td><span class="badge ${statusClass}">${item.reorder_status || 'N/A'}</span></td>
                <td>
                    <button class="btn btn-sm btn-outline-primary me-1" data-product-id="${item.product_id}" data-action="view">
                        <i class="bi bi-eye"></i>
                    </button>
                    <button class="btn btn-sm btn-outline-secondary" data-product-id="${item.product_id}" data-action="reorder">
                        <i class="bi bi-arrow-repeat"></i> Reorder
                    </button>
                </td>
            `;
            
            // Add event listeners
            tr.querySelectorAll('button').forEach(button => {
                button.addEventListener('click', (e) => {
                    const action = e.currentTarget.getAttribute('data-action');
                    const productId = e.currentTarget.getAttribute('data-product-id');
                    this.handleLowStockAction(action, productId);
                });
            });
            
            tbody.appendChild(tr);
        });
    },
    
    // Handle actions on low stock items
    handleLowStockAction(action, productId) {
        switch(action) {
            case 'view':
                // Navigate to inventory with product selected
                auth.showView('inventory');
                // TODO: Highlight/select the product in the inventory view
                break;
                
            case 'reorder':
                this.initiateReorder(productId);
                break;
        }
    },
    
    // Initiate reorder process
    initiateReorder(productId) {
        // TODO: Implement reorder functionality
        auth.showToast('Info', 'Reorder functionality coming soon!', 'info');
    },
    
    // Render inventory value by product chart
    renderInventoryValueChart(products) {
        const ctx = document.getElementById('inventory-value-chart');
        if (!ctx) return;
        
        // Filter products with positive inventory value
        const validProducts = products
            .filter(p => (p.quantity_on_hand * (p.cost_price || 0)) > 0)
            .sort((a, b) => (b.quantity_on_hand * b.cost_price) - (a.quantity_on_hand * a.cost_price))
            .slice(0, 10); // Top 10 most valuable items
        
        // Prepare data
        const labels = validProducts.map(p => p.name);
        const data = validProducts.map(p => (p.quantity_on_hand * (p.cost_price || 0)).toFixed(2));
        
        // Destroy existing chart
        if (this.inventoryValueChart) {
            this.inventoryValueChart.destroy();
        }
        // Also destroy any lingering Chart.js instance on this canvas
        const existingChart = Chart.getChart(ctx);
        if (existingChart) {
            existingChart.destroy();
        }
        
        this.inventoryValueChart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Inventory Value ($)',
                    data: data,
                    backgroundColor: 'rgba(54, 162, 235, 0.7)',
                    borderColor: 'rgba(54, 162, 235, 1)',
                    borderWidth: 1
                }]
            },
            options: {
                indexAxis: 'y',
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                return `$${parseFloat(context.raw).toLocaleString()}`;
                            }
                        }
                    }
                },
                scales: {
                    x: {
                        beginAtZero: true,
                        ticks: {
                            callback: function(value) {
                                return '$' + value.toLocaleString();
                            }
                        }
                    }
                }
            }
        });
    },
    
    // Render stock levels chart
    renderStockLevelsChart(products) {
        const ctx = document.getElementById('stock-levels-chart');
        if (!ctx) return;
        
        // Categorize stock levels
        const categories = {
            'Low (<10)': products.filter(p => p.quantity_on_hand < 10).length,
            'Medium (10-50)': products.filter(p => p.quantity_on_hand >= 10 && p.quantity_on_hand <= 50).length,
            'High (>50)': products.filter(p => p.quantity_on_hand > 50).length
        };
        
        // Create chart
        if (this.stockLevelsChart) {
            this.stockLevelsChart.destroy();
        }
        
        this.stockLevelsChart = new Chart(ctx, {
            type: 'pie',
            data: {
                labels: Object.keys(categories),
                datasets: [{
                    data: Object.values(categories),
                    backgroundColor: [
                        'rgba(255, 99, 132, 0.7)',
                        'rgba(255, 206, 86, 0.7)',
                        'rgba(75, 192, 192, 0.7)'
                    ],
                    borderColor: [
                        'rgba(255, 99, 132, 1)',
                        'rgba(255, 206, 86, 1)',
                        'rgba(75, 192, 192, 1)'
                    ],
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { position: 'right' }
                }
            }
        });
    },
    
    // Render product performance table
    renderProductPerformanceTable(products) {
    const tbody = document.getElementById('product-performance-data');
    if (!tbody) return;

    // Clear existing rows
    tbody.innerHTML = '';

    if (!products || products.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="text-center py-4">No product data available</td></tr>';
        return;
    }

    // Sort by revenue and take top 10
    const topProducts = [...products]
        .sort((a, b) => (b.quantity_sold * (b.selling_price || 0)) - (a.quantity_sold * (a.selling_price || 0)))
        .slice(0, 10);

    // Add rows
    topProducts.forEach(product => {
        const revenue = (product.quantity_sold || 0) * (product.selling_price || 0);
        const cost = (product.quantity_sold || 0) * (product.cost_price || 0);
        const profit = revenue - cost;
        const margin = revenue > 0 ? (profit / revenue) * 100 : 0;

        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${product.name || 'N/A'}</td>
            <td>${product.sku || 'N/A'}</td>
            <td>${product.quantity_sold || 0}</td>
            <td>$${revenue.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}</td>
            <td>${margin.toFixed(1)}%</td>
            <td>${product.turnover_rate ? product.turnover_rate.toFixed(2) : 'N/A'}</td>
        `;
        tbody.appendChild(tr);
    });
},

// Clear dashboard data
clearData() {
    // Destroy charts if they exist
    if (this.salesChart) {
        this.salesChart.destroy();
        this.salesChart = null;
    }

    if (this.topProductsChart) {
        this.topProductsChart.destroy();
        this.topProductsChart = null;
    }

    if (this.inventoryValueChart) {
        this.inventoryValueChart.destroy();
        this.inventoryValueChart = null;
    }

    if (this.stockLevelsChart) {
        this.stockLevelsChart.destroy();
        this.stockLevelsChart = null;
    }

    // Clear tables
    const tables = ['low-stock-items', 'product-performance-data'];
    tables.forEach(id => {
        const tbody = document.getElementById(id);
        if (tbody) tbody.innerHTML = '';
    });

    // Clear KPI cards
    const kpiElements = [
        'total-products',
        'inventory-value',
        'revenue-30days',
        'low-stock-count'
    ];

    kpiElements.forEach(id => {
        const el = document.getElementById(id);
        if (el) el.textContent = '--';
    });
}

});
}
