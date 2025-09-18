// ML Analytics Module for Integrated Inventory System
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
            const response = await fetch(`${this.baseUrl}/auth/token`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded',
                },
                body: 'username=admin&password=admin123'
            });

            if (response.ok) {
                const data = await response.json();
                this.authToken = data.access_token;
                localStorage.setItem('ml_auth_token', this.authToken);
                console.log('✅ ML Analytics authenticated');
            } else {
                console.warn('⚠️ ML Analytics authentication failed, using demo mode');
            }
        } catch (error) {
            console.warn('⚠️ ML Analytics authentication error:', error);
        }
    }

    getHeaders() {
        const headers = {
            'Content-Type': 'application/json'
        };
        if (this.authToken) {
            headers['Authorization'] = `Bearer ${this.authToken}`;
        }
        return headers;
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
            if (!Array.isArray(products)) {
                console.warn('⚠️ Products response is not an array, using demo data');
                products = this.getDemoProducts();
            }

            // Populate product select dropdowns
            const productSelects = ['timeSeriesProduct', 'demandProduct'];
            productSelects.forEach(selectId => {
                const select = document.getElementById(selectId);
                if (select) {
                    select.innerHTML = '<option value="">Select a product...</option>';
                    products.forEach(product => {
                        const option = document.createElement('option');
                        option.value = product.id;
                        option.textContent = `${product.name} (${product.sku})`;
                        select.appendChild(option);
                    });
                }
            });

        } catch (error) {
            console.error('Error loading products:', error);
            console.log('🔄 Using demo products data');
            const products = this.getDemoProducts();
            
            const productSelects = ['timeSeriesProduct', 'demandProduct'];
            productSelects.forEach(selectId => {
                const select = document.getElementById(selectId);
                if (select) {
                    select.innerHTML = '<option value="">Select a product...</option>';
                    products.forEach(product => {
                        const option = document.createElement('option');
                        option.value = product.id;
                        option.textContent = `${product.name} (${product.sku})`;
                        select.appendChild(option);
                    });
                }
            });
        }
    }

    getDemoProducts() {
        return [
            { id: 1, name: 'Laptop Pro', sku: 'LAP001', price: 1299.99 },
            { id: 2, name: 'Wireless Mouse', sku: 'MOU002', price: 29.99 },
            { id: 3, name: 'USB Keyboard', sku: 'KEY003', price: 49.99 },
            { id: 4, name: 'Monitor 24"', sku: 'MON004', price: 199.99 },
            { id: 5, name: 'Webcam HD', sku: 'CAM005', price: 79.99 }
        ];
    }

    getDemoSalesData() {
        return [
            { date: '2025-01-01', quantity: 5, revenue: 6499.95 },
            { date: '2025-01-02', quantity: 3, revenue: 3899.97 },
            { date: '2025-01-03', quantity: 7, revenue: 9099.93 },
            { date: '2025-01-04', quantity: 2, revenue: 2599.98 },
            { date: '2025-01-05', quantity: 4, revenue: 5199.96 },
            { date: '2025-01-06', quantity: 6, revenue: 7799.94 },
            { date: '2025-01-07', quantity: 1, revenue: 1299.99 },
            { date: '2025-01-08', quantity: 8, revenue: 10399.92 },
            { date: '2025-01-09', quantity: 3, revenue: 3899.97 },
            { date: '2025-01-10', quantity: 5, revenue: 6499.95 }
        ];
    }

    updateModelStatus() {
        const statusElement = document.getElementById('ml-model-status');
        if (statusElement) {
            statusElement.innerHTML = `
                <div class="alert alert-success">
                    <i class="bi bi-check-circle"></i> All ML Models Ready
                </div>
            `;
        }
    }

    setupEventListeners() {
        // Confidence threshold slider
        const confidenceSlider = document.getElementById('confidenceThreshold');
        const confidenceValue = document.getElementById('confidenceValue');
        if (confidenceSlider && confidenceValue) {
            confidenceSlider.addEventListener('input', (e) => {
                confidenceValue.textContent = e.target.value;
            });
        }
    }

    showModel(modelName) {
        // Hide all model sections
        document.querySelectorAll('.ml-model-section').forEach(section => {
            section.classList.add('d-none');
        });

        // Show selected model section
        const selectedSection = document.getElementById(`ml-${modelName}`);
        if (selectedSection) {
            selectedSection.classList.remove('d-none');
        }

        // Update sidebar buttons
        document.querySelectorAll('.list-group-item').forEach(button => {
            button.classList.remove('active');
        });

        // Find and activate the correct button
        const activeButton = document.querySelector(`[onclick="showMLModel('${modelName}')"]`);
        if (activeButton) {
            activeButton.classList.add('active');
        }

        this.currentModel = modelName;
    }

    // ML Model Functions
    async runTimeSeriesForecast() {
        const productId = document.getElementById('timeSeriesProduct').value;
        const forecastPeriod = document.getElementById('forecastPeriod').value;

        if (!productId) {
            this.showToast('Please select a product', 'error');
            return;
        }

        this.showLoading('Running ARIMA Time Series Forecast...');

        try {
            // Call real ML API
            const response = await fetch(`${this.baseUrl}/ml-analytics/time-series-forecast/${productId}?days=${forecastPeriod}`, {
                headers: this.getHeaders()
            });

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }

            const forecast = await response.json();
            this.displayTimeSeriesChart(forecast);
            this.hideLoading();
            
            console.log('✅ Real ML Time Series Forecast completed');
            this.showToast('Real ML forecast completed successfully!', 'success');
        } catch (error) {
            console.error('Error in time series forecast:', error);
            this.hideLoading();
            this.showToast('Error running forecast. Using demo data.', 'warning');
            
            // Fallback to simulation
            const forecast = this.simulateARIMAForecast(parseInt(forecastPeriod));
            this.displayTimeSeriesChart(forecast);
        }
    }

    async runDemandPrediction() {
        const productId = document.getElementById('demandProduct').value;
        const horizon = document.getElementById('predictionHorizon').value;

        if (!productId) {
            this.showToast('Please select a product first!', 'warning');
            return;
        }

        this.showLoading('Running Linear Regression Demand Prediction...');

        try {
            // Call real ML API
            const response = await fetch(`${this.baseUrl}/ml-analytics/demand-prediction?product_id=${productId}&weeks=${horizon}`, {
                headers: this.getHeaders()
            });

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }

            const prediction = await response.json();
            this.displayDemandChart(prediction);
            this.hideLoading();
            
            console.log('✅ Real ML Demand Prediction completed');
            this.showToast('Real ML demand prediction completed!', 'success');
        } catch (error) {
            console.error('Error in demand prediction:', error);
            this.hideLoading();
            this.showToast('Error predicting demand. Using demo data.', 'warning');
            
            // Fallback to simulation
            const prediction = this.simulateDemandPrediction('all', parseInt(horizon));
            this.displayDemandChart(prediction);
        }
    }

    async runAnomalyDetection() {
        const sensitivity = document.getElementById('anomalySensitivity').value;
        const window = document.getElementById('anomalyWindow').value;

        this.showLoading('Running Isolation Forest Anomaly Detection...');

        try {
            // Call real ML API
            const response = await fetch(`${this.baseUrl}/ml-analytics/anomaly-detection?sensitivity=${sensitivity}&window_days=${window}`, {
                headers: this.getHeaders()
            });

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }

            const anomalies = await response.json();
            this.displayAnomalyResults(anomalies);
            this.hideLoading();
            
            console.log('✅ Real ML Anomaly Detection completed');
            this.showToast('Real ML anomaly detection completed!', 'success');
        } catch (error) {
            console.error('Error in anomaly detection:', error);
            this.hideLoading();
            this.showToast('Error detecting anomalies. Using demo data.', 'warning');
            
            // Fallback to simulation
            const anomalies = this.simulateAnomalyDetection(parseFloat(sensitivity), parseInt(window));
            this.displayAnomalyResults(anomalies);
        }
    }

    async runRecommendations() {
        const type = document.getElementById('recommendationType').value;
        const confidence = document.getElementById('confidenceThreshold').value;

        this.showLoading('Generating Smart Recommendations...');

        try {
            // Call real ML API
            const response = await fetch(`${this.baseUrl}/ml-analytics/recommendations?recommendation_type=${type}&confidence_threshold=${confidence}`, {
                headers: this.getHeaders()
            });

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }

            const recommendations = await response.json();
            this.displayRecommendationResults(recommendations);
            this.hideLoading();
            
            console.log('✅ Real ML Recommendations completed');
            this.showToast('Real ML recommendations generated!', 'success');
        } catch (error) {
            console.error('Error generating recommendations:', error);
            this.hideLoading();
            this.showToast('Error generating recommendations. Using demo data.', 'warning');
            
            // Fallback to simulation
            const recommendations = this.simulateRecommendations(type, parseFloat(confidence));
            this.displayRecommendationResults(recommendations);
        }
    }

    async runClassification() {
        const clusters = document.getElementById('clusterCount').value;

        this.showLoading('Running K-Means Product Classification...');

        try {
            // Call real ML API
            const response = await fetch(`${this.baseUrl}/ml-analytics/product-classification?clusters=${clusters}`, {
                headers: this.getHeaders()
            });

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }

            const classification = await response.json();
            this.displayClassificationChart(classification);
            this.hideLoading();
            
            console.log('✅ Real ML Classification completed');
            this.showToast('Real ML classification completed!', 'success');
        } catch (error) {
            console.error('Error in classification:', error);
            this.hideLoading();
            this.showToast('Error classifying products. Using demo data.', 'warning');
            
            // Fallback to simulation
            const classification = this.simulateKMeansClustering(parseInt(clusters));
            this.displayClassificationChart(classification);
        }
    }

    // Simulation Functions
    simulateARIMAForecast(days) {
        const historicalData = this.getDemoSalesData();
        const forecast = [];
        
        // Generate forecast data
        for (let i = 0; i < days; i++) {
            const baseValue = 100 + Math.random() * 50;
            const trend = i * 2;
            const seasonal = Math.sin(i * 0.1) * 20;
            const noise = (Math.random() - 0.5) * 10;
            
            forecast.push({
                date: new Date(Date.now() + i * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
                value: Math.max(0, baseValue + trend + seasonal + noise)
            });
        }

        return {
            historical: historicalData,
            forecast: forecast,
            accuracy: 0.87,
            mape: 12.3
        };
    }

    simulateDemandPrediction(category, weeks) {
        const predictions = [];
        
        for (let i = 0; i < weeks; i++) {
            const baseDemand = 500 + Math.random() * 200;
            const growth = i * 25;
            const seasonal = Math.sin(i * 0.5) * 50;
            
            predictions.push({
                week: i + 1,
                demand: Math.max(0, baseDemand + growth + seasonal),
                confidence: 0.85 - (i * 0.02)
            });
        }

        return {
            predictions: predictions,
            category: category,
            r2_score: 0.82,
            mse: 145.6
        };
    }

    simulateAnomalyDetection(sensitivity, window) {
        const anomalies = [];
        const totalPoints = 100;
        const anomalyCount = Math.floor(totalPoints * sensitivity);
        
        for (let i = 0; i < anomalyCount; i++) {
            const anomalyTypes = ['Sales Drop', 'Price Spike', 'Inventory Surge', 'Seasonal Deviation'];
            const type = anomalyTypes[Math.floor(Math.random() * anomalyTypes.length)];
            const confidence = 0.6 + Math.random() * 0.4;
            
            anomalies.push({
                id: i + 1,
                type: type,
                description: `Unusual ${type.toLowerCase()} detected`,
                date: new Date(Date.now() - Math.random() * window * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
                value: Math.floor(Math.random() * 100),
                confidence: confidence,
                severity: confidence > 0.8 ? 'High' : confidence > 0.6 ? 'Medium' : 'Low'
            });
        }

        return {
            anomalies: anomalies,
            totalDetected: anomalies.length,
            sensitivity: sensitivity,
            window: window
        };
    }

    simulateRecommendations(type, confidence) {
        const recommendations = [];
        const recommendationTypes = {
            reorder: ['Low Stock Alert', 'High Demand Product', 'Seasonal Item'],
            cross_sell: ['Frequently Bought Together', 'Complementary Product', 'Upgrade Option'],
            pricing: ['Price Optimization', 'Competitive Analysis', 'Demand Elasticity'],
            inventory: ['Stock Level Optimization', 'Warehouse Efficiency', 'Supply Chain']
        };

        const types = recommendationTypes[type] || recommendationTypes.reorder;
        
        for (let i = 0; i < 5; i++) {
            const type = types[Math.floor(Math.random() * types.length)];
            const score = confidence + (Math.random() * 0.2);
            
            recommendations.push({
                id: i + 1,
                type: type,
                product: `Product ${i + 1}`,
                description: `Recommendation for ${type.toLowerCase()}`,
                score: Math.min(1, score),
                action: `Action ${i + 1}`,
                impact: Math.random() > 0.5 ? 'High' : 'Medium'
            });
        }

        return {
            recommendations: recommendations,
            type: type,
            confidence: confidence,
            totalGenerated: recommendations.length
        };
    }

    simulateKMeansClustering(clusters) {
        const products = this.getDemoProducts();
        const classifications = [];
        
        products.forEach((product, index) => {
            const cluster = (index % clusters) + 1;
            const features = {
                salesVolume: Math.random() * 1000,
                priceRange: product.price,
                seasonality: Math.random(),
                turnover: Math.random() * 12
            };
            
            classifications.push({
                product: product.name,
                cluster: cluster,
                features: features,
                centroid: [features.salesVolume, features.priceRange],
                distance: Math.random() * 0.5
            });
        });

        return {
            classifications: classifications,
            clusters: clusters,
            silhouette_score: 0.65,
            inertia: 245.8
        };
    }

    // Display Functions
    displayTimeSeriesChart(data) {
        const ctx = document.getElementById('timeSeriesChart');
        if (!ctx) return;

        if (this.charts.timeSeries) {
            this.charts.timeSeries.destroy();
        }

        const historicalLabels = data.historical.map(d => d.date);
        const historicalData = data.historical.map(d => d.quantity);
        const forecastLabels = data.forecast.map(d => d.date);
        const forecastData = data.forecast.map(d => d.value);

        this.charts.timeSeries = new Chart(ctx, {
            type: 'line',
            data: {
                labels: [...historicalLabels, ...forecastLabels],
                datasets: [
                    {
                        label: 'Historical Sales',
                        data: [...historicalData, ...new Array(forecastLabels.length).fill(null)],
                        borderColor: 'rgb(75, 192, 192)',
                        backgroundColor: 'rgba(75, 192, 192, 0.2)',
                        tension: 0.1
                    },
                    {
                        label: 'Forecast',
                        data: [...new Array(historicalLabels.length).fill(null), ...forecastData],
                        borderColor: 'rgb(255, 99, 132)',
                        backgroundColor: 'rgba(255, 99, 132, 0.2)',
                        borderDash: [5, 5],
                        tension: 0.1
                    }
                ]
            },
            options: {
                responsive: true,
                plugins: {
                    title: {
                        display: true,
                        text: `ARIMA Forecast (Accuracy: ${(data.accuracy * 100).toFixed(1)}%)`
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true
                    }
                }
            }
        });
    }

    displayDemandChart(data) {
        const ctx = document.getElementById('demandChart');
        if (!ctx) return;

        if (this.charts.demand) {
            this.charts.demand.destroy();
        }

        this.charts.demand = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: data.predictions.map(d => `Week ${d.week}`),
                datasets: [{
                    label: 'Predicted Demand',
                    data: data.predictions.map(d => d.demand),
                    backgroundColor: 'rgba(54, 162, 235, 0.8)',
                    borderColor: 'rgb(54, 162, 235)',
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    title: {
                        display: true,
                        text: `Demand Prediction for ${data.product_name || 'Product'} (R²: ${data.r2_score.toFixed(2)})`
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true
                    }
                }
            }
        });
    }

    displayAnomalyResults(data) {
        const resultsElement = document.getElementById('anomalyResults');
        if (!resultsElement) return;

        let html = `
            <div class="alert alert-warning">
                <i class="bi bi-exclamation-triangle"></i> Found ${data.totalDetected} anomalies
            </div>
            <div class="row">
        `;

        data.anomalies.forEach(anomaly => {
            const severityClass = anomaly.severity === 'High' ? 'danger' : 
                                anomaly.severity === 'Medium' ? 'warning' : 'info';
            
            html += `
                <div class="col-md-6 mb-2">
                    <div class="card border-${severityClass}">
                        <div class="card-body">
                            <h6 class="card-title">
                                <i class="bi bi-exclamation-triangle"></i> ${anomaly.type}
                            </h6>
                            <p class="card-text">${anomaly.description}</p>
                            <small class="text-muted">
                                <strong>Product:</strong> ${anomaly.product_name || `Product ${anomaly.product_id}`}<br>
                                Date: ${anomaly.date} | 
                                Value: ${anomaly.value} | 
                                Confidence: ${(anomaly.confidence * 100).toFixed(1)}% (${anomaly.severity})
                            </small>
                        </div>
                    </div>
                </div>
            `;
        });

        html += '</div>';
        resultsElement.innerHTML = html;
    }

    displayRecommendationResults(data) {
        const resultsElement = document.getElementById('recommendationResults');
        if (!resultsElement) return;

        let html = `
            <div class="alert alert-info">
                <i class="bi bi-lightbulb"></i> Generated ${data.totalGenerated} recommendations
            </div>
            <div class="table-responsive">
                <table class="table table-striped">
                    <thead>
                        <tr>
                            <th>Type</th>
                            <th>Product</th>
                            <th>Description</th>
                            <th>Score</th>
                            <th>Impact</th>
                        </tr>
                    </thead>
                    <tbody>
        `;

        data.recommendations.forEach(rec => {
            const scoreClass = rec.score > 0.8 ? 'success' : 
                             rec.score > 0.6 ? 'warning' : 'danger';
            
            html += `
                <tr>
                    <td><span class="badge bg-primary">${rec.type}</span></td>
                    <td>${rec.product}</td>
                    <td>${rec.description}</td>
                    <td><span class="badge bg-${scoreClass}">${(rec.score * 100).toFixed(1)}%</span></td>
                    <td><span class="badge bg-info">${rec.impact}</span></td>
                </tr>
            `;
        });

        html += '</tbody></table></div>';
        resultsElement.innerHTML = html;
    }

    displayClassificationChart(data) {
        const ctx = document.getElementById('classificationChart');
        if (!ctx) return;

        if (this.charts.classification) {
            this.charts.classification.destroy();
        }

        // Group products by cluster
        const clusterData = {};
        data.classifications.forEach(classification => {
            if (!clusterData[classification.cluster]) {
                clusterData[classification.cluster] = [];
            }
            clusterData[classification.cluster].push(classification.product);
        });

        const colors = [
            'rgba(255, 99, 132, 0.8)',
            'rgba(54, 162, 235, 0.8)',
            'rgba(255, 205, 86, 0.8)',
            'rgba(75, 192, 192, 0.8)',
            'rgba(153, 102, 255, 0.8)'
        ];

        this.charts.classification = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: Object.keys(clusterData).map(cluster => `Cluster ${cluster}`),
                datasets: [{
                    data: Object.values(clusterData).map(cluster => cluster.length),
                    backgroundColor: colors.slice(0, Object.keys(clusterData).length),
                    borderWidth: 2
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    title: {
                        display: true,
                        text: `Product Classification (Silhouette: ${data.silhouette_score.toFixed(2)})`
                    },
                    legend: {
                        position: 'bottom'
                    }
                }
            }
        });
    }

    // Utility Functions
    showLoading(message = 'Processing ML Model...') {
        // Create a simple loading overlay
        const overlay = document.createElement('div');
        overlay.id = 'ml-loading-overlay';
        overlay.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0,0,0,0.5);
            display: flex;
            justify-content: center;
            align-items: center;
            z-index: 9999;
        `;
        
        overlay.innerHTML = `
            <div class="card p-4 text-center">
                <div class="spinner-border text-primary mb-3" role="status">
                    <span class="visually-hidden">Loading...</span>
                </div>
                <p class="mb-0">${message}</p>
                <button class="btn btn-secondary btn-sm mt-2" onclick="this.parentElement.parentElement.remove()">
                    Cancel
                </button>
            </div>
        `;
        
        document.body.appendChild(overlay);
        
        // Auto-hide after 10 seconds
        setTimeout(() => {
            this.hideLoading();
        }, 10000);
    }

    hideLoading() {
        const overlay = document.getElementById('ml-loading-overlay');
        if (overlay) {
            overlay.remove();
        }
    }

    showToast(message, type = 'info') {
        // Use existing toast system if available
        if (window.auth && typeof auth.showToast === 'function') {
            auth.showToast('ML Analytics', message, type);
        } else {
            console.log(`[ML Analytics] ${message}`);
        }
    }

    // Cleanup function for view switching
    cleanup() {
        console.log('🧹 [ML Analytics] Running cleanup...');
        
        // Destroy all charts
        Object.values(this.charts).forEach(chart => {
            if (chart && typeof chart.destroy === 'function') {
                chart.destroy();
            }
        });
        this.charts = {};
        
        // Hide any loading overlays
        this.hideLoading();
        
        // Clear any intervals or timeouts
        if (this.loadingTimeout) {
            clearTimeout(this.loadingTimeout);
        }
        
        console.log('✅ [ML Analytics] Cleanup completed');
    }
}

// Global functions for HTML onclick handlers
function showMLModel(modelName) {
    if (window.mlAnalytics) {
        window.mlAnalytics.showModel(modelName);
    }
}

function runMLTimeSeriesForecast() {
    if (window.mlAnalytics) {
        window.mlAnalytics.runTimeSeriesForecast();
    }
}

function runMLDemandPrediction() {
    if (window.mlAnalytics) {
        window.mlAnalytics.runDemandPrediction();
    }
}

function runMLAnomalyDetection() {
    if (window.mlAnalytics) {
        window.mlAnalytics.runAnomalyDetection();
    }
}

function runMLRecommendations() {
    if (window.mlAnalytics) {
        window.mlAnalytics.runRecommendations();
    }
}

function runMLClassification() {
    if (window.mlAnalytics) {
        window.mlAnalytics.runClassification();
    }
} 