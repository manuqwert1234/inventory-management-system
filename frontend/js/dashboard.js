// Dashboard Module - Core Class and Initialization
class Dashboard {
    constructor() {
        // Initialize chart instances
        this.salesChart = null;
        this.topProductsChart = null;
        this.inventoryValueChart = null;
        this.stockLevelsChart = null;
        
        // Bind methods
        this.initializeEventListeners = this.initializeEventListeners.bind(this);
        this.handleLogout = this.handleLogout.bind(this);
        this.clearData = this.clearData.bind(this);
        
        // Initialize
        this.initializeEventListeners();
    }
    
    initializeEventListeners() {
        console.log('Initializing dashboard event listeners');
        
        // Add click event listener to username display for logout
        const usernameDisplay = document.getElementById('username-display');
        if (usernameDisplay) {
            usernameDisplay.addEventListener('click', (e) => {
                e.preventDefault();
                this.handleLogout();
            });
            
            // Add cursor pointer to indicate it's clickable
            usernameDisplay.style.cursor = 'pointer';
            usernameDisplay.title = 'Click to logout';
        } else {
            console.warn('Username display element not found');
        }
    }
    
    handleLogout() {
        // Clear any dashboard data and charts
        this.clearData();
        
        // Clear any stored authentication data
        if (window.auth) {
            window.auth.logout();
        } else if (window.localStorage) {
            localStorage.removeItem('auth_token');
            localStorage.removeItem('user');
        }
        
        // Redirect to login page
        window.location.href = '/login.html';
    }
    
    clearData() {
        // Clear chart instances
        if (this.salesChart) this.salesChart.destroy();
        if (this.topProductsChart) this.topProductsChart.destroy();
        if (this.inventoryValueChart) this.inventoryValueChart.destroy();
        if (this.stockLevelsChart) this.stockLevelsChart.destroy();
        
        // Reset chart references
        this.salesChart = null;
        this.topProductsChart = null;
        this.inventoryValueChart = null;
        this.stockLevelsChart = null;
        
        console.log('Dashboard data cleared');
        
        // Clear any other dashboard data or state here
        const kpiCards = document.querySelectorAll('.kpi-card .kpi-value');
        kpiCards.forEach(card => {
            card.textContent = '--';
        });
    }

    // Show/hide loading state
    showLoading(show) {
        const loadingElement = document.getElementById('dashboard-loading');
        if (loadingElement) {
            loadingElement.style.display = show ? 'block' : 'none';
        }
    }

    // Load all dashboard data
    async loadDashboardData() {
        try {
            console.log('🚀 Starting loadDashboardData...');
            this.showLoading(true);
            
            // First get products to calculate inventory value and render product-related charts
            console.log('📦 Fetching products...');
            const products = await apiService.getProducts();
            console.log('✅ Products received:', products?.length || 0, 'items');
            
            // Calculate total inventory value
            const inventoryValue = products.reduce((total, product) => {
                return total + (product.quantity_on_hand * (product.cost_price || 0));
            }, 0);
            console.log('💰 Calculated inventory value:', inventoryValue);
            
            // Get dashboard summary
            console.log('📈 Fetching dashboard summary...');
            const summary = await apiService.getDashboardSummary();
            console.log('✅ Dashboard summary received:', summary);
            
            // Add inventory value to summary
            const summaryWithInventory = {
                ...summary,
                inventory_value: inventoryValue
            };
            
            console.log('🔄 Final data for updateKPICards:', summaryWithInventory);
            console.log('🎯 DOM Elements exist:', {
                totalProducts: !!document.getElementById('total-products'),
                revenue: !!document.getElementById('revenue-30days'),
                lowStock: !!document.getElementById('low-stock-count'),
                inventoryValue: !!document.getElementById('inventory-value')
            });
            
            console.log('📝 Calling updateKPICards...');
            this.updateKPICards(summaryWithInventory);
            
            // Render inventory-related charts
            this.renderInventoryValueChart(products);
            this.renderStockLevelsChart(products);
            this.renderProductPerformanceTable(products);
            
            // Then load other data in parallel
            const [salesData, lowStock] = await Promise.allSettled([
                apiService.getSalesOverTime(30),
                apiService.getLowStockForecast(10, 90)
            ]);
            
            // Update sales chart if data is available
            if (salesData.status === 'fulfilled') {
                this.renderSalesChart(salesData.value);
            }
            
            // Update low stock table if data is available
            if (lowStock.status === 'fulfilled' && lowStock.value?.forecasts) {
                this.renderLowStockTable(lowStock.value.forecasts);
            }
            
        } catch (error) {
            console.error('Error in loadDashboardData:', error);
            auth.showToast('Error', 'Failed to load some dashboard data', 'warning');
        } finally {
            this.showLoading(false);
        }
    }

    // Update KPI cards with summary data
    updateKPICards(summary) {
        console.log('Updating KPI cards with:', summary);
        
        const formatCurrency = (value) => {
            try {
                // Convert string to number if needed
                const numValue = typeof value === 'string' ? parseFloat(value) : value;
                return new Intl.NumberFormat('en-US', {
                    style: 'currency',
                    currency: 'USD',
                    minimumFractionDigits: 0,
                    maximumFractionDigits: 0
                }).format(numValue);
            } catch (e) {
                console.error('Error formatting currency:', e, 'Value:', value);
                return `$${value}`;
            }
        };

        try {
            console.log('🎯 updateKPICards called with:', summary);
            
            // Update Total Products
            const totalProductsEl = document.getElementById('total-products');
            console.log('📊 Total Products - Element:', !!totalProductsEl, 'Data:', summary.total_products);
            if (totalProductsEl && summary.total_products !== undefined) {
                totalProductsEl.textContent = summary.total_products.toLocaleString();
                console.log('✅ Updated total products to:', totalProductsEl.textContent);
            }

            // Update Revenue (30 days) 
            const revenueEl = document.getElementById('revenue-30days');
            console.log('💰 Revenue - Element:', !!revenueEl, 'Data:', summary.total_revenue);
            if (revenueEl && summary.total_revenue !== undefined) {
                revenueEl.textContent = formatCurrency(summary.total_revenue);
                console.log('✅ Updated revenue to:', revenueEl.textContent);
            }

            // Update Low Stock Count
            const lowStockEl = document.getElementById('low-stock-count');
            console.log('⚠️ Low Stock - Element:', !!lowStockEl, 'Data:', summary.low_stock_items);
            if (lowStockEl && summary.low_stock_items !== undefined) {
                lowStockEl.textContent = summary.low_stock_items.toLocaleString();
                console.log('✅ Updated low stock to:', lowStockEl.textContent);
            }

            // Update Inventory Value (if available)
            const inventoryValueEl = document.getElementById('inventory-value');
            console.log('🏭 Inventory Value - Element:', !!inventoryValueEl, 'Data:', summary.inventory_value);
            if (inventoryValueEl) {
                inventoryValueEl.textContent = summary.inventory_value !== undefined ? 
                    formatCurrency(summary.inventory_value) : 'N/A';
                console.log('✅ Updated inventory value to:', inventoryValueEl.textContent);
            }

            console.log('KPI cards updated successfully');
        } catch (error) {
            console.error('Error updating KPI cards:', error);
        }
    }

    // Load reports-specific data
    async loadReportsData() {
        try {
            console.log('🚀 Starting loadReportsData...');
            
            // Fetch products data
            console.log('📦 Fetching products for reports...');
            const products = await apiService.getProducts();
            console.log('✅ Products received for reports:', products?.length || 0, 'items');
            
            // Render charts for the reports view
            if (products && products.length > 0) {
                this.renderInventoryValueChart(products);
                this.renderStockLevelsChart(products);
                this.renderProductPerformanceTable(products);
                console.log('✅ Reports charts rendered successfully');
            } else {
                console.warn('⚠️ No products data available for reports');
            }
            
        } catch (error) {
            console.error('❌ Error in loadReportsData:', error);
            
            // Show user-friendly error
            if (typeof auth !== 'undefined' && auth.showToast) {
                auth.showToast('Error', 'Failed to load reports data', 'error');
            }
        }
    }
}

// Initialize dashboard when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.dashboard = new Dashboard();
});
