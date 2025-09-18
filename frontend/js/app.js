// Main Application Module
class App {
    constructor() {
        this.modules = {};
        this.initializeApp();
    }

    // Initialize the application
    initializeApp() {
        // Check authentication state
        this.checkAuthState();
        
        // Initialize modules
        this.initializeModules();
        
        // Set up global error handling
        this.setupErrorHandling();
    }

    // Check if user is authenticated
    checkAuthState() {
        if (!apiService.isAuthenticated()) {
            // If not authenticated and not on login page, redirect to login
            if (!window.location.pathname.endsWith('login.html')) {
                window.location.href = 'login.html';
            }
        } else if (window.location.pathname.endsWith('login.html')) {
            // If authenticated but on login page, redirect to dashboard
            window.location.href = 'index.html';
        }
    }

    // Initialize all application modules
    initializeModules() {
        // Initialize modules if they exist on the page
        if (document.getElementById('dashboard-view')) {
            this.modules.dashboard = new Dashboard();
        }
        
        if (document.getElementById('inventory-view')) {
            this.modules.inventory = new Inventory();
        }
        
        if (document.getElementById('sales-view')) {
            this.modules.sales = new Sales();
        }
        
        if (document.getElementById('reports-view')) {
            console.log('🚀 [APP] Initializing Reports module...');
            this.modules.reports = new Reports();
            window.reportsModule = this.modules.reports; // Make globally accessible
        }
        
        if (document.getElementById('ml-analytics-view')) {
            console.log('🤖 [APP] Initializing ML Analytics module...');
            this.modules.mlAnalytics = new MLAnalytics();
            window.mlAnalytics = this.modules.mlAnalytics; // Make globally accessible
        }
    }

    // Set up global error handling
    setupErrorHandling() {
        // Global error handler for uncaught exceptions
        window.onerror = (message, source, lineno, colno, error) => {
            console.error('Uncaught error:', { message, source, lineno, colno, error });
            
            // Show user-friendly error message
            if (typeof auth !== 'undefined') {
                auth.showToast(
                    'Application Error',
                    'An unexpected error occurred. Please try again.',
                    'danger'
                );
            }
            
            // Don't suppress the error
            return false;
        };
        
        // Handle unhandled promise rejections
        window.addEventListener('unhandledrejection', (event) => {
            console.error('Unhandled promise rejection:', event.reason);
            
            // Show user-friendly error message
            if (typeof auth !== 'undefined') {
                auth.showToast(
                    'Error',
                    event.reason?.message || 'An error occurred while processing your request.',
                    'danger'
                );
            }
            
            // Prevent the default handler from running
            event.preventDefault();
        });
    }

    // Clear all application data (on logout)
    clearAppData() {
        // Clear data from all modules
        Object.values(this.modules).forEach(module => {
            if (typeof module.clearData === 'function') {
                module.clearData();
            }
        });
    }
}

// Initialize the application when the DOM is fully loaded
document.addEventListener('DOMContentLoaded', () => {
    // Initialize the app
    window.app = new App();
    
    // Initialize tooltips
    const tooltipTriggerList = [].slice.call(document.querySelectorAll('[data-bs-toggle="tooltip"]'));
    tooltipTriggerList.map(function (tooltipTriggerEl) {
        return new bootstrap.Tooltip(tooltipTriggerEl);
    });
    
    // Initialize popovers
    const popoverTriggerList = [].slice.call(document.querySelectorAll('[data-bs-toggle="popover"]'));
    popoverTriggerList.map(function (popoverTriggerEl) {
        return new bootstrap.Popover(popoverTriggerEl);
    });
});
