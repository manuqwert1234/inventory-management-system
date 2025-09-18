// API Service for handling all backend communications
class ApiService {
    constructor() {
        this.baseUrl = 'http://127.0.0.1:8000/api';
        this.token = localStorage.getItem('auth_token') || null;
    }

    // Set the authentication token
    setAuthToken(token) {
        this.token = token;
        if (token) {
            localStorage.setItem('auth_token', token);
        } else {
            localStorage.removeItem('auth_token');
        }
    }

    // Get headers with auth token
    getHeaders() {
        const headers = {
            'Content-Type': 'application/json',
            'accept': 'application/json',
        };

        if (this.token) {
            headers['Authorization'] = `Bearer ${this.token}`;
        }

        return headers;
    }

    // Handle API response
    async handleResponse(response) {
        const data = await response.json().catch(() => ({}));
        
        if (!response.ok) {
            const error = data.detail || response.statusText;
            return Promise.reject(error);
        }

        return data;
    }

    // Authentication API
    async login(username, password) {
        const response = await fetch(`${this.baseUrl}/auth/token`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
                'accept': 'application/json',
            },
            body: `username=${encodeURIComponent(username)}&password=${encodeURIComponent(password)}`,
        });

        const data = await this.handleResponse(response);
        this.setAuthToken(data.access_token);
        return data;
    }

    // Logout
    logout() {
        this.setAuthToken(null);
    }

    // Check if user is authenticated
    isAuthenticated() {
        return !!this.token;
    }

    // Products API
    async getProducts() {
        const response = await fetch(`${this.baseUrl}/products/`, {
            headers: this.getHeaders(),
        });
        return this.handleResponse(response);
    }

    async getProduct(productId) {
        const response = await fetch(`${this.baseUrl}/products/${productId}`, {
            headers: this.getHeaders(),
        });
        return this.handleResponse(response);
    }

    async createProduct(productData) {
        const response = await fetch(`${this.baseUrl}/products/`, {
            method: 'POST',
            headers: this.getHeaders(),
            body: JSON.stringify(productData),
        });
        return this.handleResponse(response);
    }

    async updateProduct(productId, productData) {
        const response = await fetch(`${this.baseUrl}/products/${productId}`, {
            method: 'PUT',
            headers: this.getHeaders(),
            body: JSON.stringify(productData),
        });
        return this.handleResponse(response);
    }

    async deleteProduct(productId) {
        const response = await fetch(`${this.baseUrl}/products/${productId}`, {
            method: 'DELETE',
            headers: this.getHeaders(),
        });
        return this.handleResponse(response);
    }

    // Sales API
    async recordSale(saleData) {
        const response = await fetch(`${this.baseUrl}/sales/`,  {
            method: 'POST',
            headers: this.getHeaders(),
            body: JSON.stringify(saleData),
        });
        return this.handleResponse(response);
    }

    async getRecentSales(limit = 10) {
        const response = await fetch(`${this.baseUrl}/sales/recent?limit=${limit}`, {
            headers: this.getHeaders(),
        });
        return this.handleResponse(response);
    }

    // Dashboard API
    async getDashboardSummary() {
        const response = await fetch(`${this.baseUrl}/dashboard/kpi`, {
            headers: this.getHeaders(),
        });
        return this.handleResponse(response);
    }

    async getTopSellingProducts(days = 90, limit = 5) {
        const response = await fetch(
            `${this.baseUrl}/dashboard/top-products?limit=${limit}`, 
            { headers: this.getHeaders() }
        );
        return this.handleResponse(response);
    }

    async getSalesOverTime(days = 30) {
        try {
            const response = await fetch(
                `${this.baseUrl}/dashboard/sales-trend?days=${days}`, 
                { headers: this.getHeaders() }
            );
            const result = await this.handleResponse(response);
            
            // Transform the data to match the expected format
            if (result && Array.isArray(result.data)) {
                return result.data.map(item => ({
                    date: item.date,
                    revenue: item.revenue || 0,
                    quantity: item.quantity || 0
                }));
            }
            
            // If data is not in expected format, log a warning and return empty array
            console.warn('Unexpected sales data format:', result);
            return [];
        } catch (error) {
            console.error('Error fetching sales data:', error);
            return [];
        }
    }

    async getLowStockProducts(threshold = 10) {
        const response = await fetch(
            `${this.baseUrl}/dashboard/low_stock_products?threshold=${threshold}`, 
            { headers: this.getHeaders() }
        );
        return this.handleResponse(response);
    }

    // Predictions API
    async getDepletionPrediction(productId, lookbackDays = 90) {
        const response = await fetch(
            `${this.baseUrl}/predict/depletion/${productId}?lookback_days=${lookbackDays}`, 
            { headers: this.getHeaders() }
        );
        return this.handleResponse(response);
    }

    async getLowStockForecast(threshold = 10, lookbackDays = 90) {
        try {
            // First get all products that are low in stock
            const products = await this.getLowStockProducts(threshold);
            
            // For each low stock product, get its depletion prediction
            const forecasts = await Promise.all(
                products.map(async (product) => {
                    try {
                        const response = await fetch(
                            `${this.baseUrl}/predict/depletion/${product.id}?lookback_days=${lookbackDays}`, 
                            { headers: this.getHeaders() }
                        );
                        const data = await this.handleResponse(response);
                        return {
                            product_id: product.id,
                            product_name: product.name,
                            current_stock: product.quantity_on_hand,
                            days_until_depletion: data.days_until_depletion || 0,
                            reorder_status: data.reorder_status || 'Low Stock'
                        };
                    } catch (error) {
                        console.error(`Error getting forecast for product ${product.id}:`, error);
                        return {
                            product_id: product.id,
                            product_name: product.name,
                            current_stock: product.quantity_on_hand,
                            days_until_depletion: 0,
                            reorder_status: 'Error getting forecast'
                        };
                    }
                })
            );
            
            return { forecasts };
        } catch (error) {
            console.error('Error in getLowStockForecast:', error);
            return { forecasts: [] };
        }
    }
}

// Create a singleton instance
const apiService = new ApiService();
