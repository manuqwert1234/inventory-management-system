// Inventory Management Module - Core Class
class Inventory {
    constructor() {
        this.productModal = new bootstrap.Modal(document.getElementById('product-modal'));
        this.productForm = document.getElementById('product-form');
        this.inventoryTable = document.getElementById('inventory-items');
        this.inventoryTableElement = document.getElementById('inventory-table');
        this.addProductBtn = document.getElementById('add-product-btn');
        
        this.initializeEventListeners();
    }

    initializeEventListeners() {
        // Add product button
        if (this.addProductBtn) {
            this.addProductBtn.addEventListener('click', () => this.showProductForm());
        }

        // Product form submission
        if (this.productForm) {
            this.productForm.addEventListener('submit', (e) => this.handleProductFormSubmit(e));
        }
        
        // Wait for DOM to be ready before initializing table listeners
        setTimeout(() => {
            if (typeof this.initializeTableEventListeners === 'function') {
                this.initializeTableEventListeners();
            }
        }, 100);
    }

    // Load inventory data
    async loadInventory() {
        try {
            this.showLoading(true);
            const products = await apiService.getProducts();
            this.renderInventoryTable(products);
        } catch (error) {
            console.error('Error loading inventory:', error);
            auth.showToast('Error', 'Failed to load inventory data', 'danger');
        } finally {
            this.showLoading(false);
        }
    }

    // Show loading state
    showLoading(show) {
        const loadingElement = document.getElementById('inventory-loading');
        if (loadingElement) {
            loadingElement.style.display = show ? 'block' : 'none';
        }
    }

    // Render inventory table rows
    renderInventoryTable(products) {
        if (!this.inventoryTable) return;
        const tbody = this.inventoryTable.querySelector('tbody');
        if (!tbody) return;

        // Clear existing rows
        tbody.innerHTML = '';

        if (!products || products.length === 0) {
            const emptyRow = document.createElement('tr');
            const emptyCell = document.createElement('td');
            emptyCell.colSpan = 8;
            emptyCell.classList.add('text-center');
            emptyCell.textContent = 'No products found';
            emptyRow.appendChild(emptyCell);
            tbody.appendChild(emptyRow);
            return;
        }

        products.forEach((p) => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${p.sku}</td>
                <td>${p.name}</td>
                <td>${p.quantity_on_hand}</td>
                <td>$${p.cost_price.toFixed(2)}</td>
                <td>$${p.selling_price.toFixed(2)}</td>
                <td>${p.supplier || '-'}</td>
                <td>${new Date(p.last_updated).toLocaleDateString()}</td>
                <td>
                    <button class="btn btn-sm btn-primary edit-product" data-id="${p.id}">Edit</button>
                </td>`;
            tbody.appendChild(row);
        });
    }

    // Show product form (for adding/editing)
    showProductForm(product = null) {
        const form = this.productForm;
        const modalTitle = document.getElementById('product-modal-title');
        
        form.reset();
        
        if (product) {
            // Edit mode
            modalTitle.textContent = 'Edit Product';
            document.getElementById('product-id').value = product.id;
            document.getElementById('product-sku').value = product.sku || '';
            document.getElementById('product-name').value = product.name || '';
            document.getElementById('product-description').value = product.description || '';
            document.getElementById('product-quantity').value = product.quantity_on_hand || 0;
            document.getElementById('product-supplier').value = product.supplier || '';
            document.getElementById('product-cost').value = product.cost_price || '';
            document.getElementById('product-price').value = product.selling_price || '';
            document.getElementById('product-sku').disabled = true;
        } else {
            // Add new mode
            modalTitle.textContent = 'Add New Product';
            document.getElementById('product-id').value = '';
            document.getElementById('product-sku').disabled = false;
        }
        
        this.productModal.show();
    }

    // Handle product form submission
    async handleProductFormSubmit(e) {
        e.preventDefault();
        
        const form = e.target;
        const productId = document.getElementById('product-id').value;
        const isEdit = !!productId;
        
        // Get form data
        const productData = {
            sku: document.getElementById('product-sku').value.trim(),
            name: document.getElementById('product-name').value.trim(),
            description: document.getElementById('product-description').value.trim(),
            quantity_on_hand: parseInt(document.getElementById('product-quantity').value) || 0,
            supplier: document.getElementById('product-supplier').value.trim(),
            cost_price: parseFloat(document.getElementById('product-cost').value) || 0,
            selling_price: parseFloat(document.getElementById('product-price').value) || 0
        };
        
        // Basic validation
        if (!productData.sku || !productData.name) {
            auth.showToast('Validation Error', 'SKU and Name are required fields', 'warning');
            return;
        }
        
        // Validate price fields: up to 8 digits before decimal and 2 after
        const priceRegex = /^\d{1,8}(\.\d{1,2})?$/;
        if (!priceRegex.test(productData.cost_price) || !priceRegex.test(productData.selling_price)) {
            auth.showToast('Validation Error', 'Prices must be positive and formatted like 12345678.99 (max 8 digits before decimal, 2 after).', 'warning');
            return;
        }

        if (productData.cost_price <= 0 || productData.selling_price <= 0) {
            auth.showToast('Validation Error', 'Prices must be greater than zero', 'warning');
            return;
        }
        
        try {
            // Show loading state
            const submitButton = form.querySelector('button[type="submit"]');
            const originalButtonText = submitButton.innerHTML;
            submitButton.disabled = true;
            submitButton.innerHTML = '<span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span> Saving...';
            
            // Save product
            let savedProduct;
            if (isEdit) {
                savedProduct = await apiService.updateProduct(productId, productData);
                auth.showToast('Success', 'Product updated successfully', 'success');
            } else {
                savedProduct = await apiService.createProduct(productData);
                auth.showToast('Success', 'Product added successfully', 'success');
            }
            
            // Close modal and reset form
            const modal = bootstrap.Modal.getInstance(document.getElementById('product-modal'));
            if (modal) {
                modal.hide();
            }
            
            // Reset form and refresh table
            form.reset();
            await this.loadInventory();
            
        } catch (error) {
            console.error('Error saving product:', error);
            const errorMessage = typeof error === 'object' ? (error.message || 'Unknown error') : error;
            auth.showToast('Error', `Failed to save product: ${errorMessage}`, 'danger');
        } finally {
            // Reset button state
            const submitButton = form.querySelector('button[type="submit"]');
            if (submitButton) {
                submitButton.disabled = false;
                submitButton.innerHTML = isEdit ? 'Update Product' : 'Add Product';
            }
        }
    }
}

// Initialize inventory when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.inventory = new Inventory();
});
