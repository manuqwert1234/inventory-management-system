// Inventory Table Module - Extends the Inventory class with table rendering and actions

Object.assign(Inventory.prototype, {
    // Render inventory table with product data
    renderInventoryTable(products) {
        if (!this.inventoryTable) return;
        
        // Clear existing rows
        this.inventoryTable.innerHTML = '';
        
        if (!products || products.length === 0) {
            const tr = document.createElement('tr');
            tr.innerHTML = '<td colspan="8" class="text-center py-4">No products found. Add your first product to get started.</td>';
            this.inventoryTable.appendChild(tr);
            return;
        }
        
        // Add rows for each product
        products.forEach(product => {
            this.addProductToTable(product);
        });
    },
    
    // Add a single product row to the table
    addProductToTable(product) {
        if (!this.inventoryTable) return;
        
        const tr = document.createElement('tr');
        tr.setAttribute('data-product-id', product.id);
        
        // Format date
        const lastUpdated = product.last_updated 
            ? new Date(product.last_updated).toLocaleDateString()
            : 'N/A';
        
        // Format currency
        const formatCurrency = (value) => {
            return new Intl.NumberFormat('en-US', {
                style: 'currency',
                currency: 'USD',
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
            }).format(value || 0);
        };
        
        // Determine stock status
        const stockStatus = this.getStockStatus(product.quantity_on_hand);
        
        tr.innerHTML = `
            <td>${product.sku || 'N/A'}</td>
            <td>${product.name || 'N/A'}</td>
            <td class="text-end">${product.quantity_on_hand || 0}</td>
            <td class="text-end">${formatCurrency(product.cost_price || 0)}</td>
            <td class="text-end">${formatCurrency(product.selling_price || 0)}</td>
            <td><span class="badge ${stockStatus.class}">${stockStatus.text}</span></td>
            <td>${lastUpdated}</td>
            <td class="text-center">
                <div class="btn-group btn-group-sm">
                    <button type="button" class="btn btn-outline-primary" data-action="view" data-product-id="${product.id}" title="View Details">
                        <i class="bi bi-eye"></i>
                    </button>
                    <button type="button" class="btn btn-outline-secondary" data-action="edit" data-product-id="${product.id}" title="Edit">
                        <i class="bi bi-pencil"></i>
                    </button>
                    <button type="button" class="btn btn-outline-success" data-action="sold" data-product-id="${product.id}" 
                        ${product.quantity_on_hand <= 0 ? 'disabled' : ''} title="Mark as Sold">
                        <i class="bi bi-cart-check"></i>
                    </button>
                    <button type="button" class="btn btn-outline-danger" data-action="delete" data-product-id="${product.id}" title="Delete">
                        <i class="bi bi-trash"></i>
                    </button>
                </div>
            </td>
        `;
        
        // Event listeners are handled by the parent initializeTableEventListeners method
        // which uses event delegation
        
        // Make row clickable
        tr.style.cursor = 'pointer';
        tr.addEventListener('click', () => this.viewProductDetails(product.id));
        
        this.inventoryTable.appendChild(tr);
    },
    
    // Get stock status class based on quantity
    getStockStatus(quantity) {
        if (quantity === 0) {
            return { class: 'bg-danger text-white', text: 'Out of Stock' };
        } else if (quantity <= 5) {
            return { class: 'bg-warning text-dark', text: 'Low Stock' };
        } else {
            return { class: 'bg-success text-white', text: 'In Stock' };
        }
    },
    
    // Edit product
    async editProduct(productId) {
        try {
            this.showLoading(true);
            const product = await apiService.getProduct(productId);
            this.showProductForm(product);
        } catch (error) {
            console.error('Error loading product:', error);
            auth.showToast('Error', 'Failed to load product details', 'danger');
        } finally {
            this.showLoading(false);
        }
    },
    
    // View product details
    viewProductDetails(productId) {
        // TODO: Implement detailed product view
        console.log('View product details:', productId);
    },
    
    // Confirm product deletion
    confirmDeleteProduct(product) {
        if (confirm(`Are you sure you want to delete "${product.name}"? This action cannot be undone.`)) {
            this.deleteProduct(product.id);
        }
    },
    
    // Delete product
    async deleteProduct(productId) {
        try {
            this.showLoading(true);
            await apiService.deleteProduct(productId);
            auth.showToast('Success', 'Product deleted successfully', 'success');
            
            // Remove from table
            const row = document.querySelector(`tr[data-product-id="${productId}"]`);
            if (row) {
                row.remove();
            }
            
            // If no products left, show empty message
            if (this.inventoryTable.querySelectorAll('tr').length === 0) {
                const tr = document.createElement('tr');
                tr.innerHTML = '<td colspan="8" class="text-center py-4">No products found.</td>';
                this.inventoryTable.appendChild(tr);
            }
            
        } catch (error) {
            console.error('Error deleting product:', error);
            auth.showToast('Error', `Failed to delete product: ${error}`, 'danger');
        } finally {
            this.showLoading(false);
        }
    },
    
    // Mark product as sold
    async markAsSold(productId) {
        if (!productId) return;
        
        try {
            // Get the current quantity
            const product = await apiService.getProduct(productId);
            if (!product) {
                throw new Error('Product not found');
            }
            
            // Decrease quantity by 1
            const newQuantity = Math.max(0, (product.quantity_on_hand || 0) - 1);
            
            // Update the product
            const updatedProduct = await apiService.updateProduct(productId, {
                ...product,
                quantity_on_hand: newQuantity
            });
            
            // Update the table row
            const row = document.querySelector(`tr[data-product-id="${productId}"]`);
            if (row) {
                // Update quantity cell
                const qtyCell = row.querySelector('td:nth-child(3)');
                if (qtyCell) qtyCell.textContent = newQuantity;
                
                // Update status badge
                const statusBadge = row.querySelector('.badge');
                if (statusBadge) {
                    const status = this.getStockStatus(newQuantity);
                    statusBadge.className = `badge ${status.class}`;
                    statusBadge.textContent = status.text;
                }
                
                // Disable sold button if quantity is 0
                const soldBtn = row.querySelector('[data-action="sold"]');
                if (soldBtn) {
                    soldBtn.disabled = newQuantity <= 0;
                }
            }
            
            // Show success message
            auth.showToast('Success', 'Product marked as sold', 'success');
            
            // Update dashboard if it exists
            if (window.dashboard) {
                window.dashboard.loadDashboardData();
            }
            
        } catch (error) {
            console.error('Error marking product as sold:', error);
            auth.showToast('Error', 'Failed to mark product as sold', 'danger');
        }
    },
    
    // Handle table actions
    handleTableAction(e) {
        const actionBtn = e.target.closest('[data-action]');
        if (!actionBtn) return;
        
        const action = actionBtn.getAttribute('data-action');
        const productId = actionBtn.getAttribute('data-product-id');
        
        if (!productId) return;
        
        switch (action) {
            case 'view':
                this.viewProductDetails(productId);
                break;
            case 'edit':
                this.editProduct(productId);
                break;
            case 'sold':
                this.markAsSold(productId);
                break;
            case 'delete':
                // Get the product name for confirmation
                const productName = actionBtn.closest('tr').querySelector('td:nth-child(2)')?.textContent || 'this product';
                this.confirmDeleteProduct({ id: productId, name: productName });
                break;
        }
    },
    
    // Initialize event listeners for the table
    initializeTableEventListeners() {
        if (this.inventoryTableElement) {
            // Use event delegation for action buttons on the entire table
            this.inventoryTableElement.addEventListener('click', (e) => this.handleTableAction(e));
        } else if (this.inventoryTable) {
            // Fallback to tbody if table element not found
            this.inventoryTable.addEventListener('click', (e) => this.handleTableAction(e));
        }
    },
    
    // Clear inventory data
    clearData() {
        if (this.inventoryTable) {
            this.inventoryTable.innerHTML = '';
        }
    }
});
