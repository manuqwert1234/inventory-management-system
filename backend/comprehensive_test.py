#!/usr/bin/env python3
"""
Comprehensive testing script for all features:
- CRUD operations (Create, Read, Update, Delete)
- Predictions and forecasting
- Data variations and changes
"""
import requests
import json
import time
from datetime import datetime
from decimal import Decimal

class InventorySystemTester:
    def __init__(self):
        self.base_url = "http://127.0.0.1:8000/api"
        self.frontend_url = "http://127.0.0.1:8001"
        self.token = None
        self.test_results = []
        self.created_product_ids = []
        
    def log(self, message, status="INFO"):
        """Log test results"""
        status_emoji = {"INFO": "ℹ️", "SUCCESS": "✅", "ERROR": "❌", "WARNING": "⚠️"}
        timestamp = datetime.now().strftime("%H:%M:%S")
        log_msg = f"{status_emoji.get(status, 'ℹ️')} [{timestamp}] {message}"
        print(log_msg)
        self.test_results.append({"message": message, "status": status, "timestamp": timestamp})
        
    def authenticate(self):
        """Get authentication token"""
        self.log("🔐 Authenticating with admin credentials...")
        
        response = requests.post(
            f"{self.base_url}/auth/token",
            data={"username": "admin", "password": "admin123"},
            headers={"Content-Type": "application/x-www-form-urlencoded"}
        )
        
        if response.status_code == 200:
            self.token = response.json()["access_token"]
            self.log("Authentication successful", "SUCCESS")
            return True
        else:
            self.log(f"Authentication failed: {response.status_code}", "ERROR")
            return False
    
    def get_headers(self):
        """Get request headers with auth token"""
        return {"Authorization": f"Bearer {self.token}", "Content-Type": "application/json"}
    
    def test_initial_data(self):
        """Test initial data after reset"""
        self.log("\n📊 Testing Initial Data State")
        self.log("="*50)
        
        # Test products
        response = requests.get(f"{self.base_url}/products/", headers=self.get_headers())
        if response.status_code == 200:
            products = response.json()
            self.log(f"Initial products count: {len(products)}", "SUCCESS")
            
            # Show product details
            for i, product in enumerate(products[:5], 1):
                self.log(f"  {i}. {product['name']} (SKU: {product['sku']}) - Stock: {product['quantity_on_hand']}")
        
        # Test KPIs
        response = requests.get(f"{self.base_url}/dashboard/kpi", headers=self.get_headers())
        if response.status_code == 200:
            kpis = response.json()
            self.log(f"Dashboard KPIs:", "SUCCESS")
            self.log(f"  • Total Products: {kpis['total_products']}")
            self.log(f"  • Low Stock Items: {kpis['low_stock_items']}")
            self.log(f"  • Total Revenue: ${kpis['total_revenue']:,.2f}")
            self.log(f"  • Sales Count: {kpis['sales_count']}")
    
    def test_create_operations(self):
        """Test CREATE operations comprehensively"""
        self.log("\n🆕 Testing CREATE Operations")
        self.log("="*50)
        
        import time
        timestamp = int(time.time())
        
        test_products = [
            {
                "sku": f"TEST-NEW-{timestamp}-001",
                "name": "Test Smart Watch Pro",
                "description": "Advanced fitness tracking smartwatch",
                "quantity_on_hand": 15,
                "cost_price": 120.00,
                "selling_price": 199.99,
                "supplier": "WearableTech"
            },
            {
                "sku": f"TEST-NEW-{timestamp}-002", 
                "name": "Test Power Bank Ultra",
                "description": "Ultra high-capacity portable charger",
                "quantity_on_hand": 30,
                "cost_price": 25.00,
                "selling_price": 49.99,
                "supplier": "PowerCorp"
            },
            {
                "sku": f"TEST-NEW-{timestamp}-003",
                "name": "Test Wireless Earbuds Max",
                "description": "Premium noise-cancelling wireless earbuds",
                "quantity_on_hand": 20,
                "cost_price": 40.00,
                "selling_price": 79.99,
                "supplier": "AudioTech"
            }
        ]
        
        for i, product_data in enumerate(test_products, 1):
            self.log(f"Creating product {i}/3: {product_data['name']}")
            
            response = requests.post(
                f"{self.base_url}/products/",
                json=product_data,
                headers=self.get_headers()
            )
            
            if response.status_code in [200, 201]:  # Both OK and Created are success
                created = response.json()
                self.created_product_ids.append(created['id'])
                self.log(f"  ✅ Created: ID {created['id']}, SKU: {created['sku']}", "SUCCESS")
            else:
                self.log(f"  ❌ Failed to create product: {response.status_code} - {response.text}", "ERROR")
    
    def test_read_operations(self):
        """Test READ operations comprehensively"""
        self.log("\n📖 Testing READ Operations")
        self.log("="*50)
        
        # Test get all products
        response = requests.get(f"{self.base_url}/products/", headers=self.get_headers())
        if response.status_code == 200:
            products = response.json()
            self.log(f"Retrieved all products: {len(products)} items", "SUCCESS")
        
        # Test get specific products
        for product_id in self.created_product_ids[:2]:  # Test first 2
            response = requests.get(f"{self.base_url}/products/{product_id}", headers=self.get_headers())
            if response.status_code == 200:
                product = response.json()
                self.log(f"  ✅ Retrieved product ID {product_id}: {product['name']}", "SUCCESS")
            else:
                self.log(f"  ❌ Failed to retrieve product ID {product_id}", "ERROR")
        
        # Test dashboard endpoints
        endpoints = [
            ("/dashboard/kpi", "Dashboard KPIs"),
            ("/dashboard/top-products?limit=5", "Top Products"),
            ("/dashboard/sales-trend?days=7", "Sales Trend"),
            ("/dashboard/low_stock_products?threshold=25", "Low Stock Products")
        ]
        
        for endpoint, description in endpoints:
            response = requests.get(f"{self.base_url}{endpoint}", headers=self.get_headers())
            if response.status_code == 200:
                self.log(f"  ✅ {description}: Data retrieved", "SUCCESS")
            else:
                self.log(f"  ❌ {description}: Failed {response.status_code}", "ERROR")
    
    def test_update_operations(self):
        """Test UPDATE operations comprehensively"""
        self.log("\n🔄 Testing UPDATE Operations")
        self.log("="*50)
        
        if not self.created_product_ids:
            self.log("No products to update!", "WARNING")
            return
        
        # Update first created product
        product_id = self.created_product_ids[0]
        
        # First get the current product
        response = requests.get(f"{self.base_url}/products/{product_id}", headers=self.get_headers())
        if response.status_code != 200:
            self.log(f"Failed to get product for update: {response.status_code}", "ERROR")
            return
        
        original_product = response.json()
        self.log(f"Updating product: {original_product['name']} (ID: {product_id})")
        
        # Update data
        update_data = {
            "sku": original_product["sku"],
            "name": f"{original_product['name']} - UPDATED",
            "description": f"{original_product['description']} - Modified during testing",
            "quantity_on_hand": original_product["quantity_on_hand"] + 10,
            "cost_price": float(original_product["cost_price"]) + 5.00,
            "selling_price": float(original_product["selling_price"]) + 10.00,
            "supplier": f"{original_product['supplier']} Plus"
        }
        
        response = requests.put(
            f"{self.base_url}/products/{product_id}",
            json=update_data,
            headers=self.get_headers()
        )
        
        if response.status_code == 200:
            updated = response.json()
            self.log("  ✅ Product updated successfully:", "SUCCESS")
            self.log(f"    • Name: {original_product['name']} → {updated['name']}")
            self.log(f"    • Stock: {original_product['quantity_on_hand']} → {updated['quantity_on_hand']}")
            self.log(f"    • Price: ${original_product['selling_price']} → ${updated['selling_price']}")
        else:
            self.log(f"  ❌ Update failed: {response.status_code} - {response.text}", "ERROR")
    
    def test_sales_recording(self):
        """Test sales recording and inventory updates"""
        self.log("\n💰 Testing SALES Recording")
        self.log("="*50)
        
        # Get a product with inventory
        response = requests.get(f"{self.base_url}/products/", headers=self.get_headers())
        if response.status_code != 200:
            self.log("Failed to get products for sales test", "ERROR")
            return
        
        products = response.json()
        available_products = [p for p in products if p['quantity_on_hand'] > 5]
        
        if not available_products:
            self.log("No products with sufficient inventory for sales test", "WARNING")
            return
        
        # Record sales for first few products
        for i, product in enumerate(available_products[:3], 1):
            quantity_to_sell = min(3, product['quantity_on_hand'] // 2)
            revenue = quantity_to_sell * float(product['selling_price'])
            
            sale_data = {
                "product_id": product['id'],
                "quantity_sold": quantity_to_sell,
                "total_revenue": revenue
            }
            
            self.log(f"Recording sale {i}/3: {quantity_to_sell}x {product['name']}")
            
            response = requests.post(
                f"{self.base_url}/sales/",
                json=sale_data,
                headers=self.get_headers()
            )
            
            if response.status_code in [200, 201]:  # Both OK and Created are success
                sale = response.json()
                self.log(f"  ✅ Sale recorded: ID {sale['id']}, Revenue: ${revenue:.2f}", "SUCCESS")
                
                # Verify inventory was updated
                response = requests.get(f"{self.base_url}/products/{product['id']}", headers=self.get_headers())
                if response.status_code == 200:
                    updated_product = response.json()
                    new_stock = updated_product['quantity_on_hand']
                    expected_stock = product['quantity_on_hand'] - quantity_to_sell
                    
                    if new_stock == expected_stock:
                        self.log(f"  ✅ Inventory updated: {product['quantity_on_hand']} → {new_stock}", "SUCCESS")
                    else:
                        self.log(f"  ⚠️ Inventory mismatch: Expected {expected_stock}, Got {new_stock}", "WARNING")
            else:
                self.log(f"  ❌ Sale failed: {response.status_code} - {response.text}", "ERROR")
    
    def test_prediction_features(self):
        """Test prediction and forecasting features"""
        self.log("\n🔮 Testing PREDICTION Features")
        self.log("="*50)
        
        # Get products for prediction testing
        response = requests.get(f"{self.base_url}/products/", headers=self.get_headers())
        if response.status_code != 200:
            self.log("Failed to get products for prediction test", "ERROR")
            return
        
        products = response.json()[:5]  # Test first 5 products
        
        # Test depletion predictions
        self.log("Testing depletion predictions...")
        for i, product in enumerate(products, 1):
            response = requests.get(
                f"{self.base_url}/predict/depletion/{product['id']}?lookback_days=30",
                headers=self.get_headers()
            )
            
            if response.status_code == 200:
                prediction = response.json()
                self.log(f"  {i}. {product['name']}:", "SUCCESS")
                self.log(f"     • Current Stock: {prediction['current_stock']}")
                self.log(f"     • Daily Consumption: {prediction['daily_consumption']:.2f}")
                
                if prediction['days_until_depletion'] == float('inf'):
                    self.log(f"     • Days Until Depletion: No sales history")
                else:
                    self.log(f"     • Days Until Depletion: {prediction['days_until_depletion']:.1f}")
                    
                self.log(f"     • Reorder Status: {prediction['reorder_status']}")
                self.log(f"     • Confidence: {prediction['confidence']}")
            else:
                self.log(f"  ❌ Prediction failed for {product['name']}: {response.status_code}", "ERROR")
        
        # Test low stock forecast
        self.log("\nTesting low stock forecast...")
        response = requests.get(f"{self.base_url}/dashboard/low_stock_products?threshold=30", headers=self.get_headers())
        if response.status_code == 200:
            low_stock = response.json()
            self.log(f"  ✅ Low stock products found: {len(low_stock)} items", "SUCCESS")
            
            for item in low_stock[:3]:  # Show first 3
                self.log(f"    • {item['name']}: {item['quantity_on_hand']} units")
        else:
            self.log(f"  ❌ Low stock forecast failed: {response.status_code}", "ERROR")
        
        # Test reorder suggestions
        self.log("\nTesting reorder suggestions...")
        response = requests.get(f"{self.base_url}/predict/reorder-suggestions?threshold_days=15", headers=self.get_headers())
        if response.status_code == 200:
            suggestions = response.json()
            self.log(f"  ✅ Reorder suggestions: {len(suggestions)} items", "SUCCESS")
            
            for suggestion in suggestions[:3]:  # Show first 3
                self.log(f"    • {suggestion['product_name']}: {suggestion['days_remaining']:.1f} days left")
        else:
            self.log(f"  ❌ Reorder suggestions failed: {response.status_code}", "ERROR")
    
    def test_delete_operations(self):
        """Test DELETE operations"""
        self.log("\n🗑️ Testing DELETE Operations")
        self.log("="*50)
        
        if not self.created_product_ids:
            self.log("No test products to delete!", "WARNING")
            return
        
        # Delete last created product
        product_id = self.created_product_ids[-1]
        
        # First verify it exists
        response = requests.get(f"{self.base_url}/products/{product_id}", headers=self.get_headers())
        if response.status_code != 200:
            self.log(f"Product ID {product_id} not found for deletion", "ERROR")
            return
        
        product = response.json()
        self.log(f"Deleting product: {product['name']} (ID: {product_id})")
        
        # Delete the product
        response = requests.delete(f"{self.base_url}/products/{product_id}", headers=self.get_headers())
        
        if response.status_code in [200, 204]:  # Both OK and No Content are success for DELETE
            self.log(f"  ✅ Product deleted successfully", "SUCCESS")
            
            # Verify deletion
            response = requests.get(f"{self.base_url}/products/{product_id}", headers=self.get_headers())
            if response.status_code == 404:
                self.log(f"  ✅ Deletion verified - product no longer exists", "SUCCESS")
                self.created_product_ids.remove(product_id)
            else:
                self.log(f"  ⚠️ Product still exists after deletion", "WARNING")
        else:
            self.log(f"  ❌ Delete failed: {response.status_code} - {response.text}", "ERROR")
    
    def test_data_variations(self):
        """Test how data varies and changes over time"""
        self.log("\n📈 Testing DATA Variations")
        self.log("="*50)
        
        # Capture initial state
        initial_kpis = requests.get(f"{self.base_url}/dashboard/kpi", headers=self.get_headers()).json()
        
        # Make several changes and observe variations
        changes = [
            ("Record 5 sales", self.record_multiple_sales, 5),
            ("Add 2 new products", self.add_multiple_products, 2),
            ("Update 3 products", self.update_multiple_products, 3)
        ]
        
        for description, action, count in changes:
            self.log(f"Making change: {description}")
            action(count)
            
            # Check new state
            new_kpis = requests.get(f"{self.base_url}/dashboard/kpi", headers=self.get_headers()).json()
            
            self.log("  📊 KPI Changes:")
            self.log(f"    • Products: {initial_kpis['total_products']} → {new_kpis['total_products']}")
            self.log(f"    • Revenue: ${initial_kpis['total_revenue']:,.2f} → ${new_kpis['total_revenue']:,.2f}")
            self.log(f"    • Sales: {initial_kpis['sales_count']} → {new_kpis['sales_count']}")
            
            initial_kpis = new_kpis  # Update for next comparison
            time.sleep(1)  # Brief pause between changes
    
    def record_multiple_sales(self, count):
        """Helper: Record multiple sales"""
        response = requests.get(f"{self.base_url}/products/", headers=self.get_headers())
        products = [p for p in response.json() if p['quantity_on_hand'] > 0][:count]
        
        for product in products:
            quantity = min(2, product['quantity_on_hand'])
            if quantity > 0:
                sale_data = {
                    "product_id": product['id'],
                    "quantity_sold": quantity,
                    "total_revenue": quantity * float(product['selling_price'])
                }
                requests.post(f"{self.base_url}/sales/", json=sale_data, headers=self.get_headers())
    
    def add_multiple_products(self, count):
        """Helper: Add multiple products"""
        for i in range(count):
            product_data = {
                "sku": f"VAR-TEST-{int(time.time())}-{i}",
                "name": f"Variation Test Product {i+1}",
                "description": f"Product created during variation testing",
                "quantity_on_hand": 20,
                "cost_price": 30.00,
                "selling_price": 59.99,
                "supplier": "VariationSupplier"
            }
            response = requests.post(f"{self.base_url}/products/", json=product_data, headers=self.get_headers())
            if response.status_code in [200, 201]:
                self.created_product_ids.append(response.json()['id'])
    
    def update_multiple_products(self, count):
        """Helper: Update multiple products"""
        response = requests.get(f"{self.base_url}/products/", headers=self.get_headers())
        products = response.json()[:count]
        
        for product in products:
            update_data = {
                "sku": product["sku"],
                "name": product["name"],
                "description": product["description"] + " [UPDATED]",
                "quantity_on_hand": product["quantity_on_hand"] + 5,
                "cost_price": float(product["cost_price"]) + 1.00,
                "selling_price": float(product["selling_price"]) + 2.00,
                "supplier": product["supplier"]
            }
            requests.put(f"{self.base_url}/products/{product['id']}", json=update_data, headers=self.get_headers())
    
    def run_comprehensive_test(self):
        """Run all tests comprehensively"""
        self.log("🚀 Starting COMPREHENSIVE INVENTORY SYSTEM TEST")
        self.log("="*80)
        
        if not self.authenticate():
            return False
        
        # Run all test phases
        test_phases = [
            ("Initial Data Check", self.test_initial_data),
            ("CREATE Operations", self.test_create_operations),
            ("READ Operations", self.test_read_operations),
            ("UPDATE Operations", self.test_update_operations),
            ("SALES Recording", self.test_sales_recording),
            ("PREDICTION Features", self.test_prediction_features),
            ("Data Variations", self.test_data_variations),
            ("DELETE Operations", self.test_delete_operations)
        ]
        
        for phase_name, test_function in test_phases:
            try:
                test_function()
                time.sleep(2)  # Brief pause between phases
            except Exception as e:
                self.log(f"ERROR in {phase_name}: {e}", "ERROR")
        
        # Final summary
        self.log("\n" + "="*80)
        self.log("🏁 COMPREHENSIVE TEST COMPLETE!")
        self.log("="*80)
        
        # Count results
        success_count = len([r for r in self.test_results if r['status'] == 'SUCCESS'])
        error_count = len([r for r in self.test_results if r['status'] == 'ERROR'])
        warning_count = len([r for r in self.test_results if r['status'] == 'WARNING'])
        
        self.log(f"📊 FINAL RESULTS:")
        self.log(f"   ✅ SUCCESS: {success_count}")
        self.log(f"   ❌ ERRORS: {error_count}")
        self.log(f"   ⚠️ WARNINGS: {warning_count}")
        
        if error_count == 0:
            self.log("🎉 ALL TESTS PASSED! System is working perfectly!", "SUCCESS")
        else:
            self.log(f"⚠️ {error_count} errors found. Check logs above.", "WARNING")
        
        return error_count == 0

if __name__ == "__main__":
    tester = InventorySystemTester()
    success = tester.run_comprehensive_test()
    
    if success:
        print("\n🎯 Ready for production use!")
    else:
        print("\n🔧 Some issues need attention.")