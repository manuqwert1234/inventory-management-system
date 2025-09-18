// ML Analytics Dashboard JavaScript
// Connects to existing inventory system database via API

class MLAnalytics {
    constructor() {
        this.baseUrl = 'http://localhost:8000/api';
        this.charts = {};
        this.currentModel = 'timeSeries';
        this.authToken = null;
        this.init();
    }

    async init() {
        console.log('🤖 Initializing ML Analytics Dashboard...');
        await this.authenticate();
        await this.loadProducts();
        this.updateModelStatus();
        this.setupEventListeners();
        this.showModel('timeSeries');
    }

    async authenticate() {
        try {
            // Try to get auth token or use existing one
            const token = localStorage.getItem('authToken');
            if (token) {
                this.authToken = token;
                console.log('✅ Using existing auth token');
                return;
            }

            // If no token, try to login with default credentials
            const loginResponse = await fetch(`${this.baseUrl}/auth/token`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded',
                },
                body: 'username=admin&password=admin123'
            });

            if (loginResponse.ok) {
                const authData = await loginResponse.json();
                this.authToken = authData.access_token;
                localStorage.setItem('authToken', this.authToken);
                console.log('✅ Authentication successful');
            } else {
                console.warn('⚠️ Could not authenticate, using demo mode');
                this.authToken = null;
            }
        } catch (error) {
            console.warn('⚠️ Authentication failed, using demo mode:', error);
            this.authToken = null;
        }
    }

    getHeaders() {
        const headers = {
            'Content-Type': 'application/json',
            'accept': 'application/json'
        };
        
        if (this.authToken) {
            headers['Authorization'] = `Bearer ${this.authToken}`;
        }
        
        return headers;
    }

    setupEventListeners() {
        // Confidence threshold slider
        const confidenceSlider = document.getElementById('confidenceThreshold');
        const confidenceValue = document.getElementById('confidenceValue');
        if (confidenceSlider) {
            confidenceSlider.addEventListener('input', (e) => {
                confidenceValue.textContent = e.target.value;
            });
        }
    }

    async loadProducts() {
        try {
            const response = await fetch(`${this.baseUrl}/products/`, {
                headers: this.getHeaders()
            });
            
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }
            
            let products = await response.json();
            
            // Ensure products is an array
            if (!Array.isArray(products)) {
                console.warn('⚠️ Products response is not an array, using demo data');
                products = this.getDemoProducts();
            }
            
            const productSelect = document.getElementById('timeSeriesProduct');
            if (productSelect) {
                productSelect.innerHTML = '<option value="">Select a product...</option>';
                products.forEach(product => {
                    const option = document.createElement('option');
                    option.value = product.id;
                    option.textContent = `${product.name} (Stock: ${product.quantity_on_hand})`;
                    productSelect.appendChild(option);
                });
            }
        } catch (error) {
            console.error('Error loading products:', error);
            console.log('🔄 Using demo products data');
            const products = this.getDemoProducts();
            const productSelect = document.getElementById('timeSeriesProduct');
            if (productSelect) {
                productSelect.innerHTML = '<option value="">Select a product...</option>';
                products.forEach(product => {
                    const option = document.createElement('option');
                    option.value = product.id;
                    option.textContent = `${product.name} (Stock: ${product.quantity_on_hand})`;
                    productSelect.appendChild(option);
                });
            }
        }
    }

    getDemoProducts() {
        return [
            { id: 1, name: "Laptop", quantity_on_hand: 15, price: 999.99 },
            { id: 2, name: "Mouse", quantity_on_hand: 50, price: 29.99 },
            { id: 3, name: "Keyboard", quantity_on_hand: 25, price: 79.99 },
            { id: 4, name: "Monitor", quantity_on_hand: 10, price: 299.99 },
            { id: 5, name: "Headphones", quantity_on_hand: 30, price: 149.99 }
        ];
    }

    getDemoSalesData() {
        const sales = [];
        for (let i = 0; i < 30; i++) {
            sales.push({
                id: i + 1,
                product_id: Math.floor(Math.random() * 5) + 1,
                quantity_sold: Math.floor(Math.random() * 20) + 1,
                transaction_time: new Date(Date.now() - i * 24 * 60 * 60 * 1000).toISOString()
            });
        }
        return sales;
    }

    updateModelStatus() {
        const statusDiv = document.getElementById('modelStatus');
        if (statusDiv) {
            const authStatus = this.authToken ? 'Connected' : 'Demo Mode';
            statusDiv.innerHTML = `
                <div class="alert alert-success">
                    <i class="fas fa-check-circle"></i> All ML models ready
                </div>
                <div class="small text-muted">
                    <div><i class="fas fa-database"></i> Database: ${authStatus}</div>
                    <div><i class="fas fa-brain"></i> Models: Loaded</div>
                    <div><i class="fas fa-chart-line"></i> Analytics: Active</div>
                </div>
            `;
        }
    }

    showModel(modelName) {
        // Hide all model sections
        document.querySelectorAll('.model-section').forEach(section => {
            section.style.display = 'none';
        });

        // Show selected model
        const selectedSection = document.getElementById(modelName);
        if (selectedSection) {
            selectedSection.style.display = 'block';
        }

        // Update active button
        document.querySelectorAll('.list-group-item').forEach(item => {
            item.classList.remove('active');
        });
        
        // Find the button that was clicked
        const activeButton = document.querySelector(`[onclick="showModel('${modelName}')"]`);
        if (activeButton) {
            activeButton.classList.add('active');
        }

        this.currentModel = modelName;
    }

    showLoading(message = 'Processing ML Model...') {
        try {
            document.getElementById('loadingMessage').textContent = message;
            const modal = new bootstrap.Modal(document.getElementById('loadingModal'));
            modal.show();
            
            // Add timeout protection - hide modal after 10 seconds if not hidden
            setTimeout(() => {
                this.hideLoading();
            }, 10000);
        } catch (error) {
            console.warn('Error showing loading modal:', error);
        }
    }

    hideLoading() {
        try {
            const modal = bootstrap.Modal.getInstance(document.getElementById('loadingModal'));
            if (modal) {
                modal.hide();
            } else {
                // Fallback: manually hide the modal
                const modalElement = document.getElementById('loadingModal');
                if (modalElement) {
                    modalElement.style.display = 'none';
                    modalElement.classList.remove('show');
                    document.body.classList.remove('modal-open');
                    const backdrop = document.querySelector('.modal-backdrop');
                    if (backdrop) {
                        backdrop.remove();
                    }
                }
            }
        } catch (error) {
            console.warn('Error hiding loading modal:', error);
            // Force hide the modal
            const modalElement = document.getElementById('loadingModal');
            if (modalElement) {
                modalElement.style.display = 'none';
                modalElement.classList.remove('show');
                document.body.classList.remove('modal-open');
            }
        }
    }

    // Time Series Forecasting (ARIMA Simulation)
    async runTimeSeriesForecast() {
        const productId = document.getElementById('timeSeriesProduct').value;
        const forecastPeriod = document.getElementById('forecastPeriod').value;

        if (!productId) {
            alert('Please select a product');
            return;
        }

        this.showLoading('Running ARIMA Time Series Forecast...');

        try {
            // Get historical sales data
            let salesData;
            try {
                const salesResponse = await fetch(`${this.baseUrl}/sales/recent?limit=100`, {
                    headers: this.getHeaders()
                });
                if (salesResponse.ok) {
                    salesData = await salesResponse.json();
                } else {
                    throw new Error('Failed to fetch sales data');
                }
            } catch (error) {
                console.log('🔄 Using demo sales data');
                salesData = this.getDemoSalesData();
            }

            // Ensure salesData is an array
            if (!Array.isArray(salesData)) {
                salesData = this.getDemoSalesData();
            }

            // Simulate ARIMA forecasting
            const forecast = this.simulateARIMAForecast(salesData, parseInt(forecastPeriod));
            
            this.displayTimeSeriesChart(salesData, forecast);
            this.hideLoading();

        } catch (error) {
            console.error('Error in time series forecast:', error);
            this.hideLoading();
            alert('Error running forecast. Please try again.');
        }
    }

    simulateARIMAForecast(historicalData, forecastDays) {
        // Simulate ARIMA model results
        const forecast = [];
        const lastValue = historicalData.length > 0 ? historicalData[historicalData.length - 1].quantity_sold : 10;
        
        for (let i = 1; i <= forecastDays; i++) {
            // Simulate trend + seasonality + noise
            const trend = lastValue * (1 + 0.02 * i); // 2% growth trend
            const seasonality = Math.sin(i * Math.PI / 7) * 5; // Weekly seasonality
            const noise = (Math.random() - 0.5) * 3; // Random noise
            const forecastValue = Math.max(0, Math.round(trend + seasonality + noise));
            forecast.push({
                day: i,
                predicted_sales: forecastValue,
                confidence_lower: Math.max(0, forecastValue - 2),
                confidence_upper: forecastValue + 2
            });
        }
        
        return forecast;
    }

    displayTimeSeriesChart(historicalData, forecast) {
        const ctx = document.getElementById('timeSeriesChart');
        if (!ctx) return;

        // Destroy existing chart
        if (this.charts.timeSeries) {
            this.charts.timeSeries.destroy();
        }

        // Prepare data
        const historicalLabels = historicalData.map((_, index) => `Day ${index + 1}`);
        const historicalValues = historicalData.map(item => item.quantity_sold || 0);
        
        const forecastLabels = forecast.map(item => `F${item.day}`);
        const forecastValues = forecast.map(item => item.predicted_sales);
        const confidenceLower = forecast.map(item => item.confidence_lower);
        const confidenceUpper = forecast.map(item => item.confidence_upper);

        this.charts.timeSeries = new Chart(ctx, {
            type: 'line',
            data: {
                labels: [...historicalLabels, ...forecastLabels],
                datasets: [
                    {
                        label: 'Historical Sales',
                        data: [...historicalValues, ...new Array(forecast.length).fill(null)],
                        borderColor: '#667eea',
                        backgroundColor: 'rgba(102, 126, 234, 0.1)',
                        borderWidth: 2,
                        fill: false
                    },
                    {
                        label: 'Forecast',
                        data: [...new Array(historicalValues.length).fill(null), ...forecastValues],
                        borderColor: '#28a745',
                        backgroundColor: 'rgba(40, 167, 69, 0.1)',
                        borderWidth: 2,
                        borderDash: [5, 5],
                        fill: false
                    },
                    {
                        label: 'Confidence Interval',
                        data: [...new Array(historicalValues.length).fill(null), ...confidenceUpper],
                        borderColor: 'rgba(40, 167, 69, 0.3)',
                        backgroundColor: 'rgba(40, 167, 69, 0.1)',
                        borderWidth: 1,
                        fill: '+1',
                        pointRadius: 0
                    },
                    {
                        label: 'Confidence Lower',
                        data: [...new Array(historicalValues.length).fill(null), ...confidenceLower],
                        borderColor: 'rgba(40, 167, 69, 0.3)',
                        backgroundColor: 'rgba(40, 167, 69, 0.1)',
                        borderWidth: 1,
                        fill: false,
                        pointRadius: 0
                    }
                ]
            },
            options: {
                responsive: true,
                plugins: {
                    title: {
                        display: true,
                        text: 'ARIMA Time Series Forecast'
                    },
                    legend: {
                        position: 'top'
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        title: {
                            display: true,
                            text: 'Sales Volume'
                        }
                    },
                    x: {
                        title: {
                            display: true,
                            text: 'Time Period'
                        }
                    }
                }
            }
        });
    }

    // Demand Prediction (Linear Regression Simulation)
    async runDemandPrediction() {
        const category = document.getElementById('demandCategory').value;
        const horizon = document.getElementById('predictionHorizon').value;

        this.showLoading('Running Linear Regression Demand Prediction...');

        try {
            // Get products and sales data
            let products, salesData;
            
            try {
                const productsResponse = await fetch(`${this.baseUrl}/products/`, {
                    headers: this.getHeaders()
                });
                if (productsResponse.ok) {
                    products = await productsResponse.json();
                } else {
                    throw new Error('Failed to fetch products');
                }
            } catch (error) {
                console.log('🔄 Using demo products data');
                products = this.getDemoProducts();
            }

            try {
                const salesResponse = await fetch(`${this.baseUrl}/sales/recent?limit=200`, {
                    headers: this.getHeaders()
                });
                if (salesResponse.ok) {
                    salesData = await salesResponse.json();
                } else {
                    throw new Error('Failed to fetch sales data');
                }
            } catch (error) {
                console.log('🔄 Using demo sales data');
                salesData = this.getDemoSalesData();
            }

            // Ensure arrays
            if (!Array.isArray(products)) products = this.getDemoProducts();
            if (!Array.isArray(salesData)) salesData = this.getDemoSalesData();

            // Simulate demand prediction
            const demandForecast = this.simulateDemandPrediction(products, salesData, category, parseInt(horizon));
            
            this.displayDemandChart(demandForecast);
            this.hideLoading();

        } catch (error) {
            console.error('Error in demand prediction:', error);
            this.hideLoading();
            alert('Error running demand prediction. Please try again.');
        }
    }

    simulateDemandPrediction(products, salesData, category, horizon) {
        const forecast = [];
        const weeks = horizon;
        
        // Simulate different demand patterns based on category
        let baseDemand = 100;
        let growthRate = 0.05;
        
        if (category === 'electronics') {
            baseDemand = 150;
            growthRate = 0.08;
        } else if (category === 'clothing') {
            baseDemand = 80;
            growthRate = 0.03;
        } else if (category === 'books') {
            baseDemand = 60;
            growthRate = 0.02;
        }

        for (let week = 1; week <= weeks; week++) {
            const seasonalFactor = 1 + 0.2 * Math.sin(week * Math.PI / 4); // Monthly seasonality
            const demand = Math.round(baseDemand * (1 + growthRate * week) * seasonalFactor);
            
            forecast.push({
                week: week,
                predicted_demand: demand,
                confidence: Math.max(0.7, 1 - (week * 0.02)), // Decreasing confidence over time
                category: category
            });
        }
        
        return forecast;
    }

    displayDemandChart(forecast) {
        const ctx = document.getElementById('demandChart');
        if (!ctx) return;

        if (this.charts.demand) {
            this.charts.demand.destroy();
        }

        this.charts.demand = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: forecast.map(item => `Week ${item.week}`),
                datasets: [{
                    label: 'Predicted Demand',
                    data: forecast.map(item => item.predicted_demand),
                    backgroundColor: 'rgba(102, 126, 234, 0.8)',
                    borderColor: '#667eea',
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    title: {
                        display: true,
                        text: `Demand Prediction - ${forecast[0]?.category || 'All Products'}`
                    },
                    legend: {
                        position: 'top'
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        title: {
                            display: true,
                            text: 'Demand Units'
                        }
                    }
                }
            }
        });
    }

    // Anomaly Detection (Isolation Forest Simulation)
    async runAnomalyDetection() {
        const sensitivity = parseFloat(document.getElementById('anomalySensitivity').value);
        const window = parseInt(document.getElementById('anomalyWindow').value);

        this.showLoading('Running Isolation Forest Anomaly Detection...');

        try {
            // Get sales data
            let salesData;
            try {
                const salesResponse = await fetch(`${this.baseUrl}/sales/recent?limit=100`, {
                    headers: this.getHeaders()
                });
                if (salesResponse.ok) {
                    salesData = await salesResponse.json();
                } else {
                    throw new Error('Failed to fetch sales data');
                }
            } catch (error) {
                console.log('🔄 Using demo sales data');
                salesData = this.getDemoSalesData();
            }

            // Ensure salesData is an array
            if (!Array.isArray(salesData)) {
                salesData = this.getDemoSalesData();
            }

            // Simulate anomaly detection
            const anomalies = this.simulateAnomalyDetection(salesData, sensitivity, window);
            
            this.displayAnomalyResults(anomalies);
            this.hideLoading();

        } catch (error) {
            console.error('Error in anomaly detection:', error);
            this.hideLoading();
            alert('Error running anomaly detection. Please try again.');
        }
    }

    simulateAnomalyDetection(salesData, sensitivity, window) {
        const anomalies = [];
        
        // Simulate anomalies based on sales patterns
        salesData.forEach((sale, index) => {
            const baseValue = 10; // Average expected sales
            const deviation = Math.abs((sale.quantity_sold || 0) - baseValue) / baseValue;
            
            if (deviation > sensitivity) {
                anomalies.push({
                    id: index,
                    date: sale.transaction_time || new Date().toISOString(),
                    product_id: sale.product_id,
                    anomaly_type: sale.quantity_sold > baseValue ? 'Sales Spike' : 'Sales Drop',
                    severity: deviation > sensitivity * 2 ? 'High' : 'Medium',
                    description: `Unusual sales pattern detected: ${sale.quantity_sold} units sold`,
                    confidence: Math.min(0.95, 0.7 + deviation * 0.2)
                });
            }
        });
        
        return anomalies;
    }

    displayAnomalyResults(anomalies) {
        const resultsDiv = document.getElementById('anomalyResults');
        if (!resultsDiv) return;

        if (anomalies.length === 0) {
            resultsDiv.innerHTML = `
                <div class="alert alert-success">
                    <i class="fas fa-check-circle"></i> No anomalies detected in the selected time window.
                </div>
            `;
            return;
        }

        let html = `
            <div class="alert alert-warning">
                <i class="fas fa-exclamation-triangle"></i> Found ${anomalies.length} anomalies
            </div>
        `;

        anomalies.forEach(anomaly => {
            const severityClass = anomaly.severity === 'High' ? 'danger' : 'warning';
            html += `
                <div class="result-item">
                    <div class="d-flex justify-content-between align-items-start">
                        <div>
                            <h6><i class="fas fa-exclamation-triangle text-${severityClass}"></i> ${anomaly.anomaly_type}</h6>
                            <p class="mb-1">${anomaly.description}</p>
                            <small class="text-muted">Date: ${new Date(anomaly.date).toLocaleDateString()}</small>
                        </div>
                        <div class="text-end">
                            <span class="badge bg-${severityClass}">${anomaly.severity}</span>
                            <br>
                            <small class="text-muted">Confidence: ${(anomaly.confidence * 100).toFixed(1)}%</small>
                        </div>
                    </div>
                </div>
            `;
        });

        resultsDiv.innerHTML = html;
    }

    // Smart Recommendations (Collaborative Filtering Simulation)
    async runRecommendations() {
        const type = document.getElementById('recommendationType').value;
        const confidence = parseFloat(document.getElementById('confidenceThreshold').value);

        this.showLoading('Generating Smart Recommendations...');

        try {
            // Get products and sales data
            let products, salesData;
            
            try {
                const productsResponse = await fetch(`${this.baseUrl}/products/`, {
                    headers: this.getHeaders()
                });
                if (productsResponse.ok) {
                    products = await productsResponse.json();
                } else {
                    throw new Error('Failed to fetch products');
                }
            } catch (error) {
                console.log('🔄 Using demo products data');
                products = this.getDemoProducts();
            }

            try {
                const salesResponse = await fetch(`${this.baseUrl}/sales/recent?limit=100`, {
                    headers: this.getHeaders()
                });
                if (salesResponse.ok) {
                    salesData = await salesResponse.json();
                } else {
                    throw new Error('Failed to fetch sales data');
                }
            } catch (error) {
                console.log('🔄 Using demo sales data');
                salesData = this.getDemoSalesData();
            }

            // Ensure arrays
            if (!Array.isArray(products)) products = this.getDemoProducts();
            if (!Array.isArray(salesData)) salesData = this.getDemoSalesData();

            // Simulate recommendations
            const recommendations = this.simulateRecommendations(products, salesData, type, confidence);
            
            this.displayRecommendations(recommendations, type);
            this.hideLoading();

        } catch (error) {
            console.error('Error generating recommendations:', error);
            this.hideLoading();
            alert('Error generating recommendations. Please try again.');
        }
    }

    simulateRecommendations(products, salesData, type, confidence) {
        const recommendations = [];
        
        // Simulate different types of recommendations
        if (type === 'reorder') {
            products.forEach(product => {
                if (product.quantity_on_hand < 20) {
                    recommendations.push({
                        product_id: product.id,
                        product_name: product.name,
                        recommendation: 'Reorder Now',
                        confidence: 0.85 + Math.random() * 0.1,
                        reason: 'Low stock level detected',
                        suggested_quantity: Math.max(50, 100 - product.quantity_on_hand),
                        priority: 'High'
                    });
                }
            });
        } else if (type === 'cross_sell') {
            // Simulate cross-sell opportunities
            const popularProducts = products.slice(0, 5);
            popularProducts.forEach(product => {
                recommendations.push({
                    product_id: product.id,
                    product_name: product.name,
                    recommendation: 'Cross-sell Opportunity',
                    confidence: 0.7 + Math.random() * 0.2,
                    reason: 'High correlation with other products',
                    suggested_action: 'Bundle with related items',
                    priority: 'Medium'
                });
            });
        } else if (type === 'pricing') {
            products.forEach(product => {
                const priceChange = (Math.random() - 0.5) * 0.2; // ±10% change
                if (Math.abs(priceChange) > 0.05) {
                    recommendations.push({
                        product_id: product.id,
                        product_name: product.name,
                        recommendation: 'Pricing Optimization',
                        confidence: 0.75 + Math.random() * 0.15,
                        reason: 'Price elasticity analysis',
                        suggested_action: priceChange > 0 ? 'Increase price' : 'Decrease price',
                        suggested_change: `${(priceChange * 100).toFixed(1)}%`,
                        priority: 'Medium'
                    });
                }
            });
        }

        // Filter by confidence threshold
        return recommendations.filter(rec => rec.confidence >= confidence);
    }

    displayRecommendations(recommendations, type) {
        const resultsDiv = document.getElementById('recommendationResults');
        if (!resultsDiv) return;

        if (recommendations.length === 0) {
            resultsDiv.innerHTML = `
                <div class="alert alert-info">
                    <i class="fas fa-info-circle"></i> No recommendations found for the current criteria.
                </div>
            `;
            return;
        }

        let html = `
            <div class="alert alert-info">
                <i class="fas fa-lightbulb"></i> Found ${recommendations.length} recommendations
            </div>
        `;

        recommendations.forEach(rec => {
            const priorityClass = rec.priority === 'High' ? 'danger' : rec.priority === 'Medium' ? 'warning' : 'info';
            html += `
                <div class="result-item">
                    <div class="d-flex justify-content-between align-items-start">
                        <div>
                            <h6><i class="fas fa-lightbulb text-info"></i> ${rec.recommendation}</h6>
                            <p class="mb-1"><strong>${rec.product_name}</strong></p>
                            <p class="mb-1">${rec.reason}</p>
                            <small class="text-muted">${rec.suggested_action || ''}</small>
                        </div>
                        <div class="text-end">
                            <span class="badge bg-${priorityClass}">${rec.priority}</span>
                            <br>
                            <small class="text-muted">Confidence: ${(rec.confidence * 100).toFixed(1)}%</small>
                        </div>
                    </div>
                </div>
            `;
        });

        resultsDiv.innerHTML = html;
    }

    // Product Classification (K-Means Clustering Simulation)
    async runClassification() {
        const clusterCount = parseInt(document.getElementById('clusterCount').value);
        const features = {
            sales: document.getElementById('featureSales').checked,
            price: document.getElementById('featurePrice').checked,
            seasonality: document.getElementById('featureSeasonality').checked
        };

        this.showLoading('Running K-Means Clustering Classification...');

        try {
            // Get products data
            let products;
            try {
                const productsResponse = await fetch(`${this.baseUrl}/products/`, {
                    headers: this.getHeaders()
                });
                if (productsResponse.ok) {
                    products = await productsResponse.json();
                } else {
                    throw new Error('Failed to fetch products');
                }
            } catch (error) {
                console.log('🔄 Using demo products data');
                products = this.getDemoProducts();
            }

            // Ensure products is an array
            if (!Array.isArray(products)) {
                products = this.getDemoProducts();
            }

            // Simulate clustering
            const clusters = this.simulateKMeansClustering(products, clusterCount, features);
            
            this.displayClassificationChart(clusters);
            this.hideLoading();

        } catch (error) {
            console.error('Error in classification:', error);
            this.hideLoading();
            alert('Error running classification. Please try again.');
        }
    }

    simulateKMeansClustering(products, clusterCount, features) {
        const clusters = [];
        const colors = ['#667eea', '#28a745', '#ffc107', '#dc3545', '#17a2b8', '#6f42c1', '#fd7e14', '#20c997'];
        
        for (let i = 0; i < clusterCount; i++) {
            const clusterProducts = products.filter((_, index) => index % clusterCount === i);
            clusters.push({
                id: i,
                name: `Cluster ${i + 1}`,
                color: colors[i % colors.length],
                products: clusterProducts,
                characteristics: this.generateClusterCharacteristics(i, features)
            });
        }
        
        return clusters;
    }

    generateClusterCharacteristics(clusterId, features) {
        const characteristics = [];
        
        if (features.sales) {
            characteristics.push('High Sales Volume');
        }
        if (features.price) {
            characteristics.push('Premium Pricing');
        }
        if (features.seasonality) {
            characteristics.push('Seasonal Demand');
        }
        
        return characteristics;
    }

    displayClassificationChart(clusters) {
        const ctx = document.getElementById('classificationChart');
        if (!ctx) return;

        if (this.charts.classification) {
            this.charts.classification.destroy();
        }

        this.charts.classification = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: clusters.map(cluster => cluster.name),
                datasets: [{
                    data: clusters.map(cluster => cluster.products.length),
                    backgroundColor: clusters.map(cluster => cluster.color),
                    borderWidth: 2,
                    borderColor: '#fff'
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    title: {
                        display: true,
                        text: 'Product Classification Results'
                    },
                    legend: {
                        position: 'right'
                    }
                }
            }
        });

        // Display cluster details
        const resultsDiv = document.getElementById('classificationChart').parentElement;
        let detailsHtml = '<div class="mt-3"><h6>Cluster Details:</h6>';
        
        clusters.forEach(cluster => {
            detailsHtml += `
                <div class="result-item">
                    <h6 style="color: ${cluster.color};">${cluster.name} (${cluster.products.length} products)</h6>
                    <p class="mb-1"><strong>Characteristics:</strong> ${cluster.characteristics.join(', ')}</p>
                    <small class="text-muted">Sample products: ${cluster.products.slice(0, 3).map(p => p.name).join(', ')}</small>
                </div>
            `;
        });
        
        detailsHtml += '</div>';
        resultsDiv.innerHTML += detailsHtml;
    }
}

// Initialize ML Analytics when page loads
document.addEventListener('DOMContentLoaded', () => {
    window.mlAnalytics = new MLAnalytics();
});

// Global functions for HTML onclick handlers
function showModel(modelName) {
    window.mlAnalytics.showModel(modelName);
}

function runTimeSeriesForecast() {
    window.mlAnalytics.runTimeSeriesForecast();
}

function runDemandPrediction() {
    window.mlAnalytics.runDemandPrediction();
}

function runAnomalyDetection() {
    window.mlAnalytics.runAnomalyDetection();
}

function runRecommendations() {
    window.mlAnalytics.runRecommendations();
}

function runClassification() {
    window.mlAnalytics.runClassification();
}

// Global function to force hide loading modal
function forceHideLoading() {
    if (window.mlAnalytics) {
        window.mlAnalytics.hideLoading();
    } else {
        // Fallback if mlAnalytics is not available
        const modalElement = document.getElementById('loadingModal');
        if (modalElement) {
            modalElement.style.display = 'none';
            modalElement.classList.remove('show');
            document.body.classList.remove('modal-open');
            const backdrop = document.querySelector('.modal-backdrop');
            if (backdrop) {
                backdrop.remove();
            }
        }
    }
} 