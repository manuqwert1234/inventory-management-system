// Sales Module
class Sales {
    constructor() {
        this.saleForm = document.getElementById('sale-form');
        this.productSelect = document.getElementById('sale-product');
        // tbody that will hold recent sale rows
        this.recentSalesTbody = document.getElementById('recent-sales');
        
        this.initializeEventListeners();
        this.loadProducts();
    }

    initializeEventListeners() {
        // Sale form submission
        if (this.saleForm) {
            this.saleForm.addEventListener('submit', (e) => this.handleSaleFormSubmit(e));
        }
        
        // When product selection changes, update max quantity
        if (this.productSelect) {
            this.productSelect.addEventListener('change', (e) => this.updateMaxQuantity(e.target.value));
        }
        
        // When quantity changes, update total price
        const quantityInput = document.getElementById('sale-quantity');
        if (quantityInput) {
            quantityInput.addEventListener('input', () => this.updateTotalPrice());
        }
    }

    // Load products for the sales form
    async loadProducts() {
        try {
            const products = await apiService.getProducts();
            this.populateProductSelect(products);
            
            // Load recent sales
            this.loadRecentSales();
            
        } catch (error) {
            console.error('Error loading products:', error);
            auth.showToast('Error', 'Failed to load products', 'danger');
        }
    }

    // Populate product select dropdown
    populateProductSelect(products) {
        if (!this.productSelect) return;
        
        // Clear existing options except the first one
        this.productSelect.innerHTML = '<option value="" selected disabled>Select a product</option>';
        
        if (!products || products.length === 0) {
            const option = document.createElement('option');
            option.value = '';
            option.textContent = 'No products available';
            option.disabled = true;
            this.productSelect.appendChild(option);
            return;
        }
        
        // Add products to select
        products.forEach(product => {
            if (product.quantity_on_hand > 0) { // Only show products with available stock
                const option = document.createElement('option');
                option.value = product.id;
                option.textContent = `${product.name} (${product.quantity_on_hand} available)`;
                option.dataset.quantity = product.quantity_on_hand;
                option.dataset.price = product.selling_price;
                this.productSelect.appendChild(option);
            }
        });
    }

    // Update max quantity based on selected product
    updateMaxQuantity(productId) {
        const quantityInput = document.getElementById('sale-quantity');
        if (!quantityInput || !productId) return;
        
        const selectedOption = this.productSelect.querySelector(`option[value="${productId}"]`);
        if (selectedOption) {
            const maxQuantity = parseInt(selectedOption.dataset.quantity) || 0;
            quantityInput.max = maxQuantity;
            quantityInput.value = Math.min(1, maxQuantity);
            
            // Update total price display
            this.updateTotalPrice();
        }
    }

    // Update total price display
    updateTotalPrice() {
        const productId = this.productSelect.value;
        const quantity = parseInt(document.getElementById('sale-quantity').value) || 0;
        
        if (!productId || quantity <= 0) {
            return;
        }
        
        const selectedOption = this.productSelect.querySelector(`option[value="${productId}"]`);
        if (selectedOption) {
            const price = parseFloat(selectedOption.dataset.price) || 0;
            const total = (price * quantity).toFixed(2);
            
            // Update or create total price display
            let totalElement = document.getElementById('sale-total');
            if (!totalElement) {
                totalElement = document.createElement('div');
                totalElement.id = 'sale-total';
                totalElement.className = 'mt-2 text-end fw-bold';
                this.saleForm.appendChild(totalElement);
            }
            
            totalElement.textContent = `Total: $${total}`;
        }
    }

    // Handle sale form submission
    async handleSaleFormSubmit(e) {
        e.preventDefault();
        
        const productId = this.productSelect.value;
        const quantity = parseInt(document.getElementById('sale-quantity').value) || 0;
        
        if (!productId || quantity <= 0) {
            auth.showToast('Validation Error', 'Please select a product and valid quantity', 'warning');
            return;
        }
        
        // Prepare button reference outside try for scope
        const submitButton = this.saleForm.querySelector('button[type="submit"]');
        const originalButtonText = submitButton ? submitButton.innerHTML : 'Record Sale';
        try {
            // Show loading state
            submitButton.disabled = true;
            submitButton.innerHTML = '<span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span> Processing...';
            
            // Record sale
            const saleData = {
                product_id: parseInt(productId),
                quantity_sold: quantity
            };
            
            const result = await apiService.recordSale(saleData);
            
            // Show success message
            auth.showToast('Success', 'Sale recorded successfully', 'success');
            
            // Reset form
            this.saleForm.reset();
            
            // Update UI
            this.loadProducts(); // Reload products to update stock levels
            this.loadRecentSales(); // Refresh recent sales
            
            // Refresh dashboard if it's visible
            if (typeof dashboard !== 'undefined') {
                dashboard.loadDashboardData();
            }
            
        } catch (error) {
            console.error('Error recording sale:', error);
            auth.showToast('Error', `Failed to record sale: ${error}`, 'danger');
        } finally {
            // Reset button state
            const submitButton = this.saleForm.querySelector('button[type="submit"]');
            if (submitButton) {
                submitButton.disabled = false;
                submitButton.innerHTML = originalButtonText || 'Record Sale';
            }
        }
    }

    // Load sales data (wrapper used by auth.js)
    async loadSalesData() {
        await Promise.all([this.loadProducts(), this.loadRecentSales()]);
    }

    // Load recent sales
    async loadRecentSales() {
        if (!this.recentSalesTbody) return;
        
        try {
            const sales = await apiService.getRecentSales(10);
            this.renderRecentSales(sales);
        } catch (error) {
            console.error('Error loading recent sales:', error);
            // Don't show error toast as it might be distracting
        }
    }

    // Format currency helper method
    formatCurrency(amount) {
        try {
            const num = typeof amount === 'string' ? parseFloat(amount) : amount;
            return new Intl.NumberFormat('en-US', {
                style: 'currency',
                currency: 'USD',
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
            }).format(num || 0);
        } catch (e) {
            console.error('Error formatting currency:', e, 'Value:', amount);
            return `$${amount || '0.00'}`;
        }
    }

    // Render recent sales table
    renderRecentSales(sales) {
        if (!this.recentSalesTbody) {
            console.error('Recent sales table body not found');
            return;
        }
        
        // Clear existing rows
        this.recentSalesTbody.innerHTML = '';
        
        if (!sales || sales.length === 0) {
            this.recentSalesTbody.innerHTML = `
                <tr>
                    <td colspan="4" class="text-center py-3 text-muted">
                        No recent sales found
                    </td>
                </tr>`;
            return;
        }
        
        try {
            // Add each sale as a row
            sales.forEach(sale => {
                if (!sale) return;
                
                const tr = document.createElement('tr');
                
                // Format date
                const saleDate = new Date(sale.sale_date || sale.date || new Date());
                const formattedDate = saleDate.toLocaleDateString();
                
                // Get product name with fallback
                const productName = sale.product_name || 
                                  sale.product?.name || 
                                  sale.product_id || 
                                  'N/A';
                
                // Get quantity with fallback
                const quantity = sale.quantity || sale.quantity_sold || 1;
                
                // Format amount with fallback
                const amount = sale.amount || sale.total_amount || 0;
                const formattedAmount = this.formatCurrency(amount);
                
                tr.innerHTML = `
                    <td>${formattedDate}</td>
                    <td>${productName}</td>
                    <td>${quantity}</td>
                    <td>${formattedAmount}</td>
                `;
                
                this.recentSalesTbody.appendChild(tr);
            });
            
            console.log('Rendered recent sales:', sales.length, 'items');
            
        } catch (error) {
            console.error('Error rendering recent sales:', error, 'Sales data:', sales);
            this.recentSalesTbody.innerHTML = `
                <tr>
                    <td colspan="4" class="text-center text-danger py-3">
                        Error loading sales data. Please refresh the page.
                    </td>
                </tr>`;
        }
    }

    // Clear sales data
    clearData() {
        if (this.recentSalesTbody) {
            this.recentSalesTbody.innerHTML = '';
        }
        
        if (this.productSelect) {
            this.productSelect.innerHTML = '<option value="" selected disabled>Select a product</option>';
        }
    }
}

// Initialize sales when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.sales = new Sales();
});
