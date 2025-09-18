// Reports Module - Handles the Reports & Analytics functionality
class Reports {
    constructor() {
        console.log('🏃‍♂️ [REPORTS] Reports module initialized');
        this.charts = {
            inventoryValueChart: null,
            stockLevelsChart: null
        };
        this.dataLoaded = false; // Track if data has been loaded
        
        // Initialize when reports view becomes visible
        this.setupReportsView();
    }

    setupReportsView() {
        console.log('🏃‍♂️ [REPORTS] Setting up reports view listeners');
        
        // Add event listener for when reports view is shown
        const reportsLink = document.querySelector('.reports-link');
        if (reportsLink) {
            console.log('🏃‍♂️ [REPORTS] Found reports link, adding click listener');
            reportsLink.addEventListener('click', (e) => {
                console.log('🏃‍♂️ [REPORTS] Reports link clicked!');
                // Wait for the view to be shown, then load data
                setTimeout(() => {
                    const reportsView = document.getElementById('reports-view');
                    if (reportsView && !reportsView.classList.contains('d-none')) {
                        console.log('🏃‍♂️ [REPORTS] Reports view is now visible, loading data...');
                        if (!this.dataLoaded) {
                            this.loadReportsData();
                        } else {
                            console.log('🏃‍♂️ [REPORTS] Data already loaded, skipping...');
                        }
                    } else {
                        console.log('🏃‍♂️ [REPORTS] Reports view not visible yet, retrying...');
                        setTimeout(() => this.checkAndLoadReports(), 100);
                    }
                }, 100);
            });
        } else {
            console.warn('🏃‍♂️ [REPORTS] Reports link not found');
        }
    }

    checkAndLoadReports() {
        const reportsView = document.getElementById('reports-view');
        if (reportsView && !reportsView.classList.contains('d-none')) {
            console.log('🏃‍♂️ [REPORTS] Reports view is now visible on retry, loading data...');
            if (!this.dataLoaded) {
                this.loadReportsData();
            }
        } else {
            console.log('🏃‍♂️ [REPORTS] Reports view still not visible');
        }
    }

    async loadReportsData() {
        const startTime = Date.now();
        let timeoutId;
        
        try {
            console.log('📊 [REPORTS] Starting to load reports data...');
            console.log('📊 [REPORTS] Current user token:', localStorage.getItem('auth_token') ? 'Present' : 'Missing');
            console.log('📊 [REPORTS] API Base URL:', apiService.baseUrl);
            
            this.showLoading(true);

            // Add timeout to prevent infinite loading
            timeoutId = setTimeout(() => {
                console.error('⏰ [REPORTS] Request timeout after 10 seconds');
                this.showLoading(false);
                this.showErrorMessage();
            }, 10000);

            // Get products data for charts and table
            console.log('📊 [REPORTS] Calling apiService.getProducts()...');
            
            // Test direct API call first
            const testResponse = await fetch(`${apiService.baseUrl}/products/`, {
                headers: apiService.getHeaders()
            });
            console.log('📊 [REPORTS] Direct API test response status:', testResponse.status);
            console.log('📊 [REPORTS] Direct API test response ok:', testResponse.ok);
            
            if (!testResponse.ok) {
                const errorText = await testResponse.text();
                console.error('📊 [REPORTS] API Error Response:', errorText);
                throw new Error(`API Error: ${testResponse.status} - ${errorText}`);
            }

            const products = await apiService.getProducts();
            console.log('📊 [REPORTS] Raw products response:', products);
            console.log('📊 [REPORTS] Products type:', typeof products);
            console.log('📊 [REPORTS] Products is array:', Array.isArray(products));
            console.log('📊 [REPORTS] Products length:', products?.length || 'N/A');

            // Clear timeout since we got a response
            clearTimeout(timeoutId);

            // Log first few products for detailed inspection
            if (products && products.length > 0) {
                console.log('📊 [REPORTS] First 3 products:', products.slice(0, 3));
                console.log('📊 [REPORTS] Sample product structure:', {
                    keys: Object.keys(products[0] || {}),
                    sampleData: products[0]
                });

                console.log('📊 [REPORTS] Starting chart rendering...');
                        // Fetch performance data from dashboard endpoint (has real revenue/quantities)
        console.log('📊 [REPORTS] Fetching top products for performance table...');
        let performanceData = [];
        try {
            const rawPerformanceData = await apiService.getTopSellingProducts(90, 15); // Last 90 days, top 15
            console.log('📊 [REPORTS] Raw performance data received:', rawPerformanceData);
            
            // Transform the data to match expected format
            performanceData = rawPerformanceData.map(item => ({
                id: item.id,
                name: item.name,
                quantity_sold: item.total_sold || 0,
                total_revenue: item.revenue || 0
            }));
            
            console.log('📊 [REPORTS] Transformed performance data:', performanceData.length, 'products');
        } catch (error) {
            console.error('📊 [REPORTS] Error fetching performance data:', error);
            performanceData = [];
        }

        // Render charts and table
        this.renderInventoryValueChart(products);
        this.renderStockLevelsChart(products);
        this.renderProductPerformanceTable(products, performanceData);
                console.log('📊 [REPORTS] All rendering functions called');
            } else {
                console.warn('⚠️ [REPORTS] No products data available for reports');
                console.log('📊 [REPORTS] Showing no data message');
                this.showNoDataMessage();
            }

            this.showLoading(false);
            this.dataLoaded = true; // Mark as loaded
            const endTime = Date.now();
            console.log(`📊 [REPORTS] Loading process completed in ${endTime - startTime}ms`);
        } catch (error) {
            clearTimeout(timeoutId);
            console.error('❌ [REPORTS] Error loading reports data:', error);
            console.error('❌ [REPORTS] Error stack:', error.stack);
            console.error('❌ [REPORTS] Error name:', error.name);
            console.error('❌ [REPORTS] Error message:', error.message);
            this.showLoading(false);
            this.showErrorMessage();
        }
    }

    showLoading(show) {
        console.log('📊 [REPORTS] showLoading called with:', show);
        const loadingElements = document.querySelectorAll('#reports-view .card-body');
        console.log('📊 [REPORTS] Found loading elements:', loadingElements.length);
        
        loadingElements.forEach(el => {
            if (show) {
                // Store original content if not already stored
                if (!el.dataset.originalContent) {
                    el.dataset.originalContent = el.innerHTML;
                    console.log('📊 [REPORTS] Stored original content for:', el.parentElement.querySelector('.card-title')?.textContent);
                }
                // Add loading overlay without destroying original content
                const loadingOverlay = document.createElement('div');
                loadingOverlay.className = 'loading-overlay position-absolute top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center bg-white bg-opacity-75';
                loadingOverlay.style.zIndex = '1000';
                loadingOverlay.innerHTML = '<div class="text-center"><div class="spinner-border text-primary" role="status"></div><p class="mt-2">Loading...</p></div>';
                
                // Make card-body relative positioned for overlay
                el.style.position = 'relative';
                el.appendChild(loadingOverlay);
            } else {
                // Remove loading overlay and restore original content if needed
                const overlay = el.querySelector('.loading-overlay');
                if (overlay) {
                    overlay.remove();
                }
                
                // Restore original content if it was replaced
                if (el.dataset.originalContent && el.children.length === 0) {
                    console.log('📊 [REPORTS] Restoring original content');
                    el.innerHTML = el.dataset.originalContent;
                }
            }
        });
    }

    showNoDataMessage() {
        const inventoryChart = document.getElementById('inventory-value-chart');
        const stockChart = document.getElementById('stock-levels-chart');
        const performanceTable = document.getElementById('product-performance-data');

        if (inventoryChart) {
            inventoryChart.parentElement.innerHTML = '<div class="text-center p-4 text-muted">No inventory data available</div>';
        }
        if (stockChart) {
            stockChart.parentElement.innerHTML = '<div class="text-center p-4 text-muted">No stock data available</div>';
        }
        if (performanceTable) {
            performanceTable.innerHTML = '<tr><td colspan="6" class="text-center py-4 text-muted">No performance data available</td></tr>';
        }
    }

    showErrorMessage() {
        console.log('📊 [REPORTS] Showing error message');
        const inventoryChart = document.getElementById('inventory-value-chart');
        const stockChart = document.getElementById('stock-levels-chart');
        const performanceTable = document.getElementById('product-performance-data');

        const errorMsg = '<div class="text-center p-4 text-danger"><i class="bi bi-exclamation-circle"></i><br/>Error loading data<br/><small>Check console for details</small></div>';

        if (inventoryChart) {
            inventoryChart.parentElement.innerHTML = errorMsg;
        }
        if (stockChart) {
            stockChart.parentElement.innerHTML = errorMsg;
        }
        if (performanceTable) {
            performanceTable.innerHTML = '<tr><td colspan="6" class="text-center py-4 text-danger"><i class="bi bi-exclamation-circle"></i> Error loading performance data - Check console for details</td></tr>';
        }
    }

    // Render inventory value by product chart
    renderInventoryValueChart(products) {
        console.log('📊 [INVENTORY-CHART] Starting inventory value chart rendering...');
        
        // Debug: Check if reports view is visible
        const reportsView = document.getElementById('reports-view');
        console.log('📊 [INVENTORY-CHART] Reports view element:', reportsView);
        console.log('📊 [INVENTORY-CHART] Reports view classes:', reportsView?.className);
        console.log('📊 [INVENTORY-CHART] Reports view hidden?', reportsView?.classList.contains('d-none'));
        
        const ctx = document.getElementById('inventory-value-chart');
        console.log('📊 [INVENTORY-CHART] Canvas element:', ctx);
        
        // Debug: Check if element exists in DOM at all
        const allCanvas = document.querySelectorAll('canvas');
        console.log('📊 [INVENTORY-CHART] All canvas elements in DOM:', allCanvas.length);
        allCanvas.forEach((canvas, i) => {
            console.log(`📊 [INVENTORY-CHART] Canvas ${i}:`, canvas.id, canvas);
        });
        
        if (!ctx) {
            console.error('❌ [INVENTORY-CHART] Inventory value chart canvas not found');
            return;
        }

        console.log('📊 [INVENTORY-CHART] Processing products for chart...');
        console.log('📊 [INVENTORY-CHART] Input products:', products.length);

        // Filter products with positive inventory value
        const validProducts = products
            .filter(p => {
                const inventoryValue = (p.quantity_on_hand * (p.cost_price || 0));
                console.log(`📊 [INVENTORY-CHART] Product ${p.name}: qty=${p.quantity_on_hand}, cost=${p.cost_price}, value=${inventoryValue}`);
                return inventoryValue > 0;
            })
            .sort((a, b) => (b.quantity_on_hand * (b.cost_price || 0)) - (a.quantity_on_hand * (a.cost_price || 0)))
            .slice(0, 10); // Top 10 most valuable items

        console.log('📊 [INVENTORY-CHART] Valid products after filtering:', validProducts.length);
        console.log('📊 [INVENTORY-CHART] Valid products:', validProducts);

        // Prepare data
        const labels = validProducts.map(p => p.name || 'Unknown Product');
        const data = validProducts.map(p => (p.quantity_on_hand * (p.cost_price || 0)));

        console.log('📊 [INVENTORY-CHART] Chart labels:', labels);
        console.log('📊 [INVENTORY-CHART] Chart data:', data);

        // Destroy existing chart
        if (this.charts.inventoryValueChart) {
            console.log('📊 [INVENTORY-CHART] Destroying existing chart from this.charts');
            this.charts.inventoryValueChart.destroy();
            this.charts.inventoryValueChart = null;
        }
        
        // Also check if there's any Chart.js instance on this canvas
        const existingChart = Chart.getChart(ctx);
        if (existingChart) {
            console.log('📊 [INVENTORY-CHART] Found existing Chart.js instance, destroying');
            existingChart.destroy();
        }

        // Set canvas dimensions
        ctx.style.height = '400px';
        ctx.parentElement.style.height = '400px';
        
        console.log('📊 [INVENTORY-CHART] Creating chart with data:', { labels, data });
        
        // Create chart
        try {
            this.charts.inventoryValueChart = new Chart(ctx, {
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
            console.log('✅ [INVENTORY-CHART] Chart created successfully:', this.charts.inventoryValueChart);
        } catch (error) {
            console.error('❌ [INVENTORY-CHART] Error creating chart:', error);
        }
    }

    // Render stock levels chart
    renderStockLevelsChart(products) {
        console.log('📊 [STOCK-CHART] Starting stock levels chart rendering...');
        const ctx = document.getElementById('stock-levels-chart');
        console.log('📊 [STOCK-CHART] Canvas element:', ctx);
        
        if (!ctx) {
            console.error('❌ [STOCK-CHART] Stock levels chart canvas not found');
            return;
        }

        console.log('📊 [STOCK-CHART] Processing products for stock levels...');
        console.log('📊 [STOCK-CHART] Input products:', products.length);

        // Categorize stock levels
        const categories = {
            'Low (<10)': products.filter(p => p.quantity_on_hand < 10).length,
            'Medium (10-50)': products.filter(p => p.quantity_on_hand >= 10 && p.quantity_on_hand <= 50).length,
            'High (>50)': products.filter(p => p.quantity_on_hand > 50).length
        };

        console.log('📊 [STOCK-CHART] Stock categories:', categories);

        // Destroy existing chart
        if (this.charts.stockLevelsChart) {
            console.log('📊 [STOCK-CHART] Destroying existing chart from this.charts');
            this.charts.stockLevelsChart.destroy();
            this.charts.stockLevelsChart = null;
        }
        
        // Also check if there's any Chart.js instance on this canvas
        const existingChart = Chart.getChart(ctx);
        if (existingChart) {
            console.log('📊 [STOCK-CHART] Found existing Chart.js instance, destroying');
            existingChart.destroy();
        }

        // Set canvas dimensions
        ctx.style.height = '400px';
        ctx.parentElement.style.height = '400px';
        
        console.log('📊 [STOCK-CHART] Creating chart with categories:', categories);
        
        // Create chart
        try {
            this.charts.stockLevelsChart = new Chart(ctx, {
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
            console.log('✅ [STOCK-CHART] Chart created successfully:', this.charts.stockLevelsChart);
        } catch (error) {
            console.error('❌ [STOCK-CHART] Error creating chart:', error);
        }
    }

    // Render product performance table
    renderProductPerformanceTable(products, performanceData = []) {
        console.log('📊 [PERFORMANCE-TABLE] Starting product performance table rendering...');
        const tbody = document.getElementById('product-performance-data');
        console.log('📊 [PERFORMANCE-TABLE] Table body element:', tbody);
        console.log('📊 [PERFORMANCE-TABLE] Performance data available:', performanceData.length, 'products');
        
        if (!tbody) {
            console.error('❌ [PERFORMANCE-TABLE] Product performance table not found');
            return;
        }

        // Clear existing rows
        tbody.innerHTML = '';

        if (!performanceData || performanceData.length === 0) {
            console.log('📊 [PERFORMANCE-TABLE] No performance data, showing empty message');
            tbody.innerHTML = '<tr><td colspan="6" class="text-center py-4">No performance data available</td></tr>';
            return;
        }

        console.log('📊 [PERFORMANCE-TABLE] Processing performance data...');

        // Create product lookup for additional info
        const productLookup = {};
        products.forEach(product => {
            productLookup[product.id] = product;
        });

        // Add rows using the performance data (which has real quantities and revenue)
        performanceData.forEach(perfProduct => {
            const product = productLookup[perfProduct.id] || perfProduct;
            
            // Calculate profit margin if we have cost data
            const costPrice = product.cost_price || 0;
            const totalCost = (perfProduct.quantity_sold || 0) * costPrice;
            const profit = (perfProduct.total_revenue || 0) - totalCost;
            const profitMargin = (perfProduct.total_revenue || 0) > 0 ? (profit / perfProduct.total_revenue) * 100 : 0;
            
            // Calculate turnover rate (sales / current inventory)
            const currentInventory = product.quantity_on_hand || 0;
            const turnoverRate = currentInventory > 0 ? (perfProduct.quantity_sold || 0) / currentInventory : 
                                (perfProduct.quantity_sold || 0);

            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${perfProduct.name || product.name || 'N/A'}</td>
                <td>${perfProduct.sku || product.sku || 'N/A'}</td>
                <td>${(perfProduct.quantity_sold || 0).toLocaleString()}</td>
                <td>$${(perfProduct.total_revenue || 0).toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}</td>
                <td>${costPrice > 0 ? profitMargin.toFixed(1) + '%' : 'N/A'}</td>
                <td>${turnoverRate.toFixed(2)}</td>
            `;
            tbody.appendChild(tr);
        });

        console.log('📊 [PERFORMANCE-TABLE] Table rendered with', performanceData.length, 'products');
    }

    // Clean up when reports view is hidden
    cleanup() {
        if (this.charts.inventoryValueChart) {
            this.charts.inventoryValueChart.destroy();
            this.charts.inventoryValueChart = null;
        }
        if (this.charts.stockLevelsChart) {
            this.charts.stockLevelsChart.destroy();
            this.charts.stockLevelsChart = null;
        }
    }
}

// Make reports available globally for testing
window.reportsModule = null;

// Global testing function for debugging
window.testReports = function() {
    console.log('🧪 [TEST] Manual test triggered for reports');
    if (window.app && window.app.modules && window.app.modules.reports) {
        console.log('🧪 [TEST] Reports module found, calling loadReportsData');
        window.app.modules.reports.loadReportsData();
    } else {
        console.log('🧪 [TEST] Reports module not found');
        console.log('🧪 [TEST] Available modules:', Object.keys(window.app?.modules || {}));
    }
};

// Force show reports view and test
window.forceShowReports = function() {
    console.log('🧪 [FORCE] Forcing reports view to be visible...');
    
    // Hide all views first
    const allViews = document.querySelectorAll('[id$="-view"]');
    allViews.forEach(view => {
        view.classList.add('d-none');
        console.log('🧪 [FORCE] Hiding view:', view.id);
    });
    
    // Show reports view
    const reportsView = document.getElementById('reports-view');
    if (reportsView) {
        reportsView.classList.remove('d-none');
        console.log('🧪 [FORCE] Reports view shown, classes:', reportsView.className);
        
        // Now test the charts
        setTimeout(() => {
            console.log('🧪 [FORCE] Testing charts after forcing view...');
            testReports();
        }, 100);
    } else {
        console.error('🧪 [FORCE] Reports view not found!');
    }
};

// Debug: Inspect reports view DOM structure
window.inspectReportsDOM = function() {
    console.log('🔍 [DOM] Inspecting reports view DOM structure...');
    
    const reportsView = document.getElementById('reports-view');
    if (!reportsView) {
        console.error('🔍 [DOM] Reports view not found!');
        return;
    }
    
    console.log('🔍 [DOM] Reports view element:', reportsView);
    console.log('🔍 [DOM] Reports view innerHTML length:', reportsView.innerHTML.length);
    console.log('🔍 [DOM] Reports view children count:', reportsView.children.length);
    
    // Log all children
    Array.from(reportsView.children).forEach((child, i) => {
        console.log(`🔍 [DOM] Child ${i}:`, child.tagName, child.id, child.className);
    });
    
    // Look for canvas elements specifically
    const canvasElements = reportsView.querySelectorAll('canvas');
    console.log('🔍 [DOM] Canvas elements in reports view:', canvasElements.length);
    canvasElements.forEach((canvas, i) => {
        console.log(`🔍 [DOM] Canvas ${i}:`, canvas.id, canvas);
    });
    
    // Look for the specific IDs we need
    const inventoryChart = document.getElementById('inventory-value-chart');
    const stockChart = document.getElementById('stock-levels-chart');
    const performanceTable = document.getElementById('product-performance-data');
    
    console.log('🔍 [DOM] inventory-value-chart found:', !!inventoryChart);
    console.log('🔍 [DOM] stock-levels-chart found:', !!stockChart);
    console.log('🔍 [DOM] product-performance-data found:', !!performanceTable);
    
    // Check if they exist anywhere in the DOM
    const allInventoryCharts = document.querySelectorAll('[id*="inventory"]');
    const allStockCharts = document.querySelectorAll('[id*="stock"]');
    const allTables = document.querySelectorAll('tbody');
    
    console.log('🔍 [DOM] All elements with "inventory" in ID:', allInventoryCharts.length);
    console.log('🔍 [DOM] All elements with "stock" in ID:', allStockCharts.length);
    console.log('🔍 [DOM] All tbody elements:', allTables.length);
    
    // Show first few characters of innerHTML to see what's actually there
    console.log('🔍 [DOM] Reports view innerHTML preview:', reportsView.innerHTML.substring(0, 500));
};

// Test the fixed loading
window.testFixedLoading = function() {
    console.log('🧪 [FIX-TEST] Testing the fixed loading system...');
    
    // First inspect DOM
    inspectReportsDOM();
    
    // Force show reports
    forceShowReports();
    
    // Wait and inspect again
    setTimeout(() => {
        console.log('🧪 [FIX-TEST] After loading, re-inspecting DOM...');  
        inspectReportsDOM();
    }, 2000);
};

// Quick debug function to check everything  
window.quickDebug = function() {
    console.log('🔍 [DEBUG] Quick debug check...');
    console.log('🔍 [DEBUG] Chart.js available:', typeof Chart !== 'undefined');
    console.log('🔍 [DEBUG] Reports module:', !!window.app?.modules?.reports);
    
    const reportsView = document.getElementById('reports-view');
    console.log('🔍 [DEBUG] Reports view visible:', reportsView && !reportsView.classList.contains('d-none'));
    
    const canvas1 = document.getElementById('inventory-value-chart');
    const canvas2 = document.getElementById('stock-levels-chart');
    console.log('🔍 [DEBUG] Canvas elements found:', !!canvas1, !!canvas2);
    
    if (canvas1) {
        console.log('🔍 [DEBUG] Canvas 1 dimensions:', canvas1.width, 'x', canvas1.height);
        console.log('🔍 [DEBUG] Canvas 1 style:', canvas1.style.cssText);
    }
    
    if (window.app?.modules?.reports) {
        console.log('🔍 [DEBUG] Calling loadReportsData...');
        window.app.modules.reports.loadReportsData();
    }
};

// Force refresh to clear cache and test
window.refreshAndTest = function() {
    console.log('🔄 [REFRESH] Refreshing page to clear cache...');
    window.location.reload();
};

// Global function to test API directly
window.testAPI = async function() {
    console.log('🧪 [API-TEST] Testing API directly...');
    try {
        // Test auth token
        const token = localStorage.getItem('auth_token');
        console.log('🧪 [API-TEST] Auth token:', token ? 'Present' : 'Missing');
        
        if (!token) {
            console.log('🧪 [API-TEST] No auth token found, attempting login...');
            const loginResult = await apiService.login('admin', 'admin123');
            console.log('🧪 [API-TEST] Login result:', loginResult);
        }
        
        // Test products API
        console.log('🧪 [API-TEST] Testing products API...');
        const response = await fetch('http://127.0.0.1:8000/api/products/', {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('auth_token')}`,
                'Content-Type': 'application/json'
            }
        });
        
        console.log('🧪 [API-TEST] Response status:', response.status);
        console.log('🧪 [API-TEST] Response ok:', response.ok);
        
        if (response.ok) {
            const data = await response.json();
            console.log('🧪 [API-TEST] Products count:', data.length);
            console.log('🧪 [API-TEST] First product:', data[0]);
        } else {
            const errorText = await response.text();
            console.error('🧪 [API-TEST] Error:', errorText);
        }
    } catch (error) {
        console.error('🧪 [API-TEST] Exception:', error);
    }
};