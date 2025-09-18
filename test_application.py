#!/usr/bin/env python3

"""
Comprehensive Application Test Script
Tests the frontend-backend integration and identifies issues
"""

import requests
import json
import sys
from datetime import datetime

class ApplicationTester:
    def __init__(self):
        self.base_url = "http://127.0.0.1:8000/api"
        self.frontend_url = "http://127.0.0.1:3000"
        self.token = None
        self.test_results = []

    def log_result(self, test_name, status, message, details=None):
        """Log test result"""
        result = {
            'test': test_name,
            'status': status,
            'message': message,
            'details': details,
            'timestamp': datetime.now().isoformat()
        }
        self.test_results.append(result)
        
        # Print colored output
        color = '\033[92m' if status == 'PASS' else '\033[91m' if status == 'FAIL' else '\033[93m'
        reset = '\033[0m'
        print(f"{color}[{status}]{reset} {test_name}: {message}")
        
        if details and status == 'FAIL':
            print(f"    Details: {details}")

    def test_api_authentication(self):
        """Test API authentication"""
        try:
            response = requests.post(f"{self.base_url}/auth/token", 
                data={
                    'username': 'admin',
                    'password': 'admin123'
                },
                headers={'Content-Type': 'application/x-www-form-urlencoded'}
            )
            
            if response.status_code == 200:
                data = response.json()
                self.token = data.get('access_token')
                self.log_result('API Authentication', 'PASS', 
                    f'Successfully authenticated. Token type: {data.get("token_type")}')
                return True
            else:
                self.log_result('API Authentication', 'FAIL', 
                    f'Authentication failed with status {response.status_code}',
                    response.text)
                return False
        except Exception as e:
            self.log_result('API Authentication', 'FAIL', 
                f'Authentication request failed: {str(e)}')
            return False

    def test_api_endpoints(self):
        """Test various API endpoints"""
        if not self.token:
            self.log_result('API Endpoints', 'SKIP', 'Skipped due to authentication failure')
            return

        headers = {
            'Authorization': f'Bearer {self.token}',
            'Content-Type': 'application/json'
        }

        # Test endpoints
        endpoints = [
            ('/products/', 'Products'),
            ('/dashboard/kpi', 'Dashboard KPI'),
            ('/dashboard/top-products?limit=5', 'Top Products'),
            ('/dashboard/sales-trend?days=30', 'Sales Trend')
        ]

        for endpoint, name in endpoints:
            try:
                response = requests.get(f"{self.base_url}{endpoint}", headers=headers)
                if response.status_code == 200:
                    data = response.json()
                    if isinstance(data, list):
                        count = len(data)
                        self.log_result(f'API - {name}', 'PASS', 
                            f'Retrieved {count} items')
                    else:
                        self.log_result(f'API - {name}', 'PASS', 
                            f'Retrieved data: {list(data.keys()) if isinstance(data, dict) else "valid response"}')
                else:
                    self.log_result(f'API - {name}', 'FAIL', 
                        f'HTTP {response.status_code}', response.text[:200])
            except Exception as e:
                self.log_result(f'API - {name}', 'FAIL', 
                    f'Request failed: {str(e)}')

    def test_frontend_files(self):
        """Test if frontend files are accessible"""
        frontend_files = [
            'index.html',
            'test_debug.html',
            'js/api.js',
            'js/auth.js',
            'js/app.js',
            'js/dashboard.js',
            'js/dashboard-charts.js',
            'js/inventory.js',
            'js/sales.js',
            'js/reports.js'
        ]

        for file_path in frontend_files:
            try:
                response = requests.get(f"{self.frontend_url}/{file_path}")
                if response.status_code == 200:
                    size = len(response.content)
                    self.log_result(f'Frontend File - {file_path}', 'PASS', 
                        f'Accessible ({size} bytes)')
                else:
                    self.log_result(f'Frontend File - {file_path}', 'FAIL', 
                        f'HTTP {response.status_code}')
            except Exception as e:
                self.log_result(f'Frontend File - {file_path}', 'FAIL', 
                    f'Request failed: {str(e)}')

    def analyze_data_issues(self):
        """Analyze data for common issues"""
        if not self.token:
            return

        try:
            # Get products data
            response = requests.get(f"{self.base_url}/products/", 
                headers={'Authorization': f'Bearer {self.token}'})
            
            if response.status_code == 200:
                products = response.json()
                
                # Analyze product data
                total_products = len(products)
                products_with_inventory = len([p for p in products if p.get('quantity_on_hand', 0) > 0])
                products_with_cost = len([p for p in products if p.get('cost_price') and float(p['cost_price']) > 0])
                products_with_price = len([p for p in products if p.get('selling_price') and float(p['selling_price']) > 0])
                
                total_inventory_value = sum(
                    p.get('quantity_on_hand', 0) * float(p.get('cost_price', 0))
                    for p in products
                )

                # Log analysis
                self.log_result('Data Analysis - Products', 'INFO', 
                    f'Total: {total_products}, With inventory: {products_with_inventory}, '
                    f'With cost: {products_with_cost}, With price: {products_with_price}')

                self.log_result('Data Analysis - Inventory Value', 'INFO', 
                    f'Total inventory value: ${total_inventory_value:,.2f}')

                # Check for potential issues
                if products_with_inventory < total_products * 0.1:
                    self.log_result('Data Issue - Low Inventory', 'WARN', 
                        f'Only {products_with_inventory}/{total_products} products have inventory > 0. '
                        'Charts may appear empty.')

                if total_inventory_value == 0:
                    self.log_result('Data Issue - Zero Inventory Value', 'WARN', 
                        'Total inventory value is $0. Inventory value charts will be empty.')

        except Exception as e:
            self.log_result('Data Analysis', 'FAIL', f'Analysis failed: {str(e)}')

    def generate_summary(self):
        """Generate test summary"""
        print("\n" + "="*80)
        print("TEST SUMMARY")
        print("="*80)
        
        passed = len([r for r in self.test_results if r['status'] == 'PASS'])
        failed = len([r for r in self.test_results if r['status'] == 'FAIL'])
        warnings = len([r for r in self.test_results if r['status'] == 'WARN'])
        info = len([r for r in self.test_results if r['status'] == 'INFO'])
        
        print(f"✅ PASSED: {passed}")
        print(f"❌ FAILED: {failed}")
        print(f"⚠️  WARNINGS: {warnings}")
        print(f"ℹ️  INFO: {info}")
        
        if failed > 0:
            print("\n🔧 ISSUES TO FIX:")
            for result in self.test_results:
                if result['status'] == 'FAIL':
                    print(f"  • {result['test']}: {result['message']}")
        
        if warnings > 0:
            print("\n⚠️  POTENTIAL ISSUES:")
            for result in self.test_results:
                if result['status'] == 'WARN':
                    print(f"  • {result['test']}: {result['message']}")

        return {
            'passed': passed,
            'failed': failed,
            'warnings': warnings,
            'total': len(self.test_results)
        }

    def run_all_tests(self):
        """Run all tests"""
        print("🧪 Starting Comprehensive Application Tests")
        print("="*80)

        # Test API
        if self.test_api_authentication():
            self.test_api_endpoints()

        # Test frontend
        self.test_frontend_files()

        # Analyze data
        self.analyze_data_issues()

        # Generate summary
        summary = self.generate_summary()
        
        return summary['failed'] == 0

def main():
    tester = ApplicationTester()
    success = tester.run_all_tests()
    
    if success:
        print("\n🎉 All tests passed! Your application should be working correctly.")
        sys.exit(0)
    else:
        print("\n🔧 Some tests failed. Please address the issues above.")
        sys.exit(1)

if __name__ == "__main__":
    main()