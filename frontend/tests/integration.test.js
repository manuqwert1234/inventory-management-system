// Frontend Integration Tests
// Run with: npx playwright test

const { test, expect } = require('@playwright/test');

// Test configuration
const BASE_URL = 'http://localhost:8001';
const TEST_USER = {
  username: 'admin',
  password: 'admin123'
};

test.describe('Inventory Management System', () => {
  let page;
  
  test.beforeAll(async ({ browser }) => {
    // Launch browser and create a new page
    page = await browser.newPage();
    await page.goto(`${BASE_URL}/login.html`);
    
    // Login
    await page.fill('input#username', TEST_USER.username);
    await page.fill('input#password', TEST_USER.password);
    await page.click('button[type="submit"]');
    
    // Wait for navigation to dashboard
    await page.waitForURL(`${BASE_URL}/index.html#dashboard`);
  });
  
  test.afterAll(async () => {
    // Close the page after all tests
    await page.close();
  });
  
  test('should load the dashboard with KPIs and charts', async () => {
    // Verify dashboard elements
    await expect(page.locator('.kpi-card')).toHaveCount(4);
    await expect(page.locator('#sales-chart')).toBeVisible();
    await expect(page.locator('#top-products-chart')).toBeVisible();
    
    // Check if low stock table is visible
    await expect(page.locator('#low-stock-items')).toBeVisible();
  });
  
  test('should navigate to inventory page and display products', async () => {
    // Go to inventory page
    await page.click('a[href="#inventory"]');
    await page.waitForLoadState('networkidle');
    
    // Check if inventory table is visible
    await expect(page.locator('#inventory-items')).toBeVisible();
    
    // Check if products are loaded
    const productRows = page.locator('#inventory-items tbody tr');
    await expect(productRows).not.toHaveCount(0);
  });
  
  test('should add a new product', async () => {
    // Go to inventory page
    await page.click('a[href="#inventory"]');
    await page.waitForLoadState('networkidle');
    
    // Click add product button
    await page.click('#add-product-btn');
    
    // Fill product form
    const sku = `TEST-${Date.now()}`;
    await page.fill('#product-sku', sku);
    await page.fill('#product-name', 'Test Product');
    await page.fill('#product-description', 'Test Description');
    await page.fill('#product-quantity', '10');
    await page.fill('#product-supplier', 'Test Supplier');
    await page.fill('#product-cost', '9.99');
    await page.fill('#product-price', '19.99');
    
    // Submit form
    await page.click('#product-form button[type="submit"]');
    
    // Check for success message
    await expect(page.locator('.toast-body')).toContainText('Product added successfully');
    
    // Verify product was added
    await page.fill('input[type="search"]', sku);
    await expect(page.locator('#inventory-items tbody tr')).toHaveCount(1);
  });
  
  test('should record a sale', async () => {
    // Go to sales page
    await page.click('a[href="#sales"]');
    await page.waitForLoadState('networkidle');
    
    // Select a product
    await page.selectOption('#sale-product', { index: 1 });
    
    // Set quantity
    await page.fill('#sale-quantity', '1');
    
    // Submit sale
    await page.click('#sale-form button[type="submit"]');
    
    // Check for success message
    await expect(page.locator('.toast-body')).toContainText('Sale recorded successfully');
    
    // Verify recent sales table was updated
    await expect(page.locator('#recent-sales tbody tr')).not.toHaveCount(0);
  });
  
  test('should view and filter reports', async () => {
    // Go to reports page
    await page.click('a[href="#reports"]');
    await page.waitForLoadState('networkidle');
    
    // Check if reports elements are visible
    await expect(page.locator('#sales-report-chart')).toBeVisible();
    await expect(page.locator('#inventory-report-chart')).toBeVisible();
    
    // Test date filter
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const fromDate = thirtyDaysAgo.toISOString().split('T')[0];
    
    await page.fill('#report-start-date', fromDate);
    await page.click('#apply-report-filters');
    
    // Check if reports were updated
    await expect(page.locator('#sales-report-chart')).toBeVisible();
  });
});
