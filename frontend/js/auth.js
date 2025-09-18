// Authentication Module
class Auth {
    constructor() {
        this.loginForm = document.getElementById('login-form');
        this.logoutLink = document.getElementById('logout-link');
        this.appView = document.getElementById('app-view');
        this.loginView = document.getElementById('login-view');
        this.usernameDisplay = document.getElementById('username-display');
        
        // Only initialize if we're on the app page
        if (window.location.pathname.endsWith('index.html') || 
            window.location.pathname === '/') {
            this.initializeEventListeners();
            this.checkAuthState();
        }
        
        // If we're on the login page, just initialize the form handler
        if (window.location.pathname.endsWith('login.html') && this.loginForm) {
            this.initializeLoginForm();
        }
    }

    initializeEventListeners() {
        // Login form submission
        if (this.loginForm) {
            this.loginForm.addEventListener('submit', (e) => this.handleLogin(e));
        }

        // Logout link
        if (this.logoutLink) {
            this.logoutLink.addEventListener('click', (e) => this.handleLogout(e));
        }

        // Also add logout functionality to the user dropdown button
        const userDropdown = document.getElementById('userDropdown');
        if (userDropdown) {
            // Add double-click to logout directly from username
            userDropdown.addEventListener('dblclick', (e) => {
                e.preventDefault();
                e.stopPropagation();
                this.handleLogout(e);
            });
            
            // Add title to indicate double-click functionality
            userDropdown.title = 'Double-click to logout quickly, or click once to open menu';
        }
    }

    // Check if user is already authenticated
    checkAuthState() {
        if (apiService.isAuthenticated()) {
            this.showApp();
        } else {
            this.showLogin();
        }
    }

    // Initialize login form handler for login page
    initializeLoginForm() {
        if (!this.loginForm) return;
        
        this.loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const username = document.getElementById('username').value;
            const password = document.getElementById('password').value;
            const loginButton = this.loginForm.querySelector('button[type="submit"]');
            const loginSpinner = this.loginForm.querySelector('.spinner-border');
            const loginButtonText = this.loginForm.querySelector('#login-button-text');
            const loginError = document.getElementById('login-error');
            
            try {
                console.log('Login attempt started');
                // Show loading state
                loginButton.disabled = true;
                if (loginButtonText) {
                    loginButtonText.textContent = 'Signing in...';
                }
                if (loginSpinner) {
                    loginSpinner.classList.remove('d-none');
                }
                if (loginError) {
                    loginError.classList.add('d-none');
                }
                
                // Call login API directly
                console.log('Calling login API');
                const response = await fetch('http://127.0.0.1:8000/api/auth/token', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/x-www-form-urlencoded',
                        'accept': 'application/json',
                    },
                    body: `username=${encodeURIComponent(username)}&password=${encodeURIComponent(password)}`,
                });
                
                const data = await response.json().catch(() => ({}));
                
                if (!response.ok) {
                    throw new Error(data.detail || 'Login failed');
                }
                
                console.log('Login successful, storing token');
                // Store the token
                localStorage.setItem('auth_token', data.access_token);
                
                // Redirect to index.html
                console.log('Redirecting to index.html');
                window.location.href = 'index.html';
                
            } catch (error) {
                console.error('Login error:', error);
                
                // Show error message
                if (loginError) {
                    loginError.textContent = error.message || 'Invalid username or password. Please try again.';
                    loginError.classList.remove('d-none');
                }
                
            } finally {
                // Reset button state
                if (loginButton) {
                    loginButton.disabled = false;
                    if (loginButtonText) {
                        loginButtonText.textContent = 'Sign in';
                    }
                    if (loginSpinner) {
                        loginSpinner.classList.add('d-none');
                    }
                }
            }
        });
    }
    
    // Handle login form submission (for app page)
    async handleLogin(e) {
        e.preventDefault();
        
        const username = document.getElementById('username').value;
        const password = document.getElementById('password').value;
        
        try {
            console.log('Login attempt started');
            // Show loading state
            const submitButton = this.loginForm.querySelector('button[type="submit"]');
            const originalButtonText = submitButton.innerHTML;
            submitButton.disabled = true;
            submitButton.innerHTML = '<span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span> Signing in...';
            
            // Call login API
            console.log('Calling apiService.login()');
            await apiService.login(username, password);
            console.log('apiService.login() successful');
            
            // Update UI
            if (this.usernameDisplay) {
                this.usernameDisplay.textContent = username;
            }
            
            console.log('Calling showApp()');
            this.showApp();
            console.log('showApp() completed');
            
            // Show success message
            this.showToast('Success', 'Logged in successfully!', 'success');
            
            // Load initial data
            if (typeof dashboard !== 'undefined') {
                console.log('Loading dashboard data');
                dashboard.loadDashboardData();
            }
        } catch (error) {
            console.error('Login failed:', error);
            this.showToast('Login Failed', error || 'Invalid username or password', 'danger');
            
            // Reset form
            if (this.loginForm) {
                this.loginForm.reset();
                const submitButton = this.loginForm.querySelector('button[type="submit"]');
                submitButton.disabled = false;
                submitButton.innerHTML = originalButtonText || 'Login';
            }
        }
    }

    // Handle logout
    handleLogout(e) {
        e.preventDefault();
        
        // Clear session
        apiService.logout();
        
        // Reset UI
        this.showLogin();
        
        // Clear any sensitive data
        if (typeof dashboard !== 'undefined') {
            dashboard.clearData();
        }
        
        // Show logout message
        this.showToast('Logged Out', 'You have been successfully logged out.', 'info');
    }

    // Show the main application view
    showApp() {
        console.log('showApp() called');
        console.log('loginView:', this.loginView);
        console.log('appView:', this.appView);
        
        if (this.loginView) {
            console.log('Hiding login view');
            this.loginView.classList.add('d-none');
        }
        
        if (this.appView) {
            console.log('Showing app view');
            this.appView.classList.remove('d-none');
        } else {
            console.error('appView element not found!');
        }
        
        // Initialize the default view (dashboard)
        console.log('Calling showView("dashboard")');
        this.showView('dashboard');
    }

    // Show the login view
    showLogin() {
        if (this.appView) this.appView.classList.add('d-none');
        if (this.loginView) this.loginView.classList.remove('d-none');
        
        // Clear any sensitive data from the DOM
        if (this.loginForm) this.loginForm.reset();
    }

    // Show a specific view in the app
    showView(viewName) {
        // Hide all views
        const views = ['dashboard', 'inventory', 'sales', 'reports', 'ml-analytics'];
        views.forEach(view => {
            const element = document.getElementById(`${view}-view`);
            if (element && !element.classList.contains('d-none')) {
                // If we are hiding the reports view, run cleanup to destroy charts
                if (view === 'reports' && typeof app !== 'undefined' && app.modules && app.modules.reports) {
                    console.log('🧹 [AUTH] Hiding reports view, running cleanup');
                    app.modules.reports.cleanup();
                }
                // If we are hiding the ML Analytics view, run cleanup to destroy charts
                if (view === 'ml-analytics' && typeof app !== 'undefined' && app.modules && app.modules.mlAnalytics) {
                    console.log('🧹 [AUTH] Hiding ML Analytics view, running cleanup');
                    app.modules.mlAnalytics.cleanup();
                }
                element.classList.add('d-none');
            }
            
            // Update active nav link
            const navLink = document.querySelector(`.${view}-link`);
            if (navLink) navLink.classList.remove('active');
        });
        
        // Show the selected view
        const selectedView = document.getElementById(`${viewName}-view`);
        if (selectedView) selectedView.classList.remove('d-none');
        
        // Update active nav link
        const activeNavLink = document.querySelector(`.${viewName}-link`);
        if (activeNavLink) activeNavLink.classList.add('active');
        
        // Load data for the selected view
        this.loadViewData(viewName);
    }

    // Load data for the selected view
    loadViewData(viewName) {
        switch(viewName) {
            case 'dashboard':
                console.log('🎯 Switching to dashboard view...');
                console.log('🔍 Checking for dashboard object:', typeof dashboard !== 'undefined');
                if (typeof dashboard !== 'undefined') {
                    console.log('✅ Dashboard object found, calling loadDashboardData()');
                    dashboard.loadDashboardData();
                } else {
                    console.error('❌ Dashboard object not found! Trying to create it...');
                    // Try to get dashboard from app modules
                    if (typeof app !== 'undefined' && app.modules && app.modules.dashboard) {
                        console.log('✅ Found dashboard in app.modules, calling loadDashboardData()');
                        app.modules.dashboard.loadDashboardData();
                    } else {
                        console.error('❌ Dashboard not found in app.modules either!');
                    }
                }
                break;
            case 'inventory':
                if (typeof inventory !== 'undefined') {
                    inventory.loadInventory();
                }
                break;
            case 'sales':
                if (typeof sales !== 'undefined') {
                    sales.loadSalesData();
                }
                break;
            case 'reports':
                console.log('🎯 Switching to reports view...');
                if (typeof app !== 'undefined' && app.modules && app.modules.reports) {
                    console.log('✅ Found reports in app.modules, calling loadReportsData()');
                    app.modules.reports.loadReportsData();
                } else {
                    console.error('❌ Reports module not found in app.modules');
                    // Fallback to dashboard function if available
                    if (typeof dashboard !== 'undefined' && dashboard.loadReportsData) {
                        console.log('🔄 Falling back to dashboard.loadReportsData()');
                        dashboard.loadReportsData();
                    }
                }
                break;
            case 'ml-analytics':
                console.log('🤖 Switching to ML Analytics view...');
                if (typeof app !== 'undefined' && app.modules && app.modules.mlAnalytics) {
                    console.log('✅ Found ML Analytics in app.modules, initializing...');
                    // ML Analytics is already initialized in the constructor
                    // Just ensure the view is properly displayed
                    if (app.modules.mlAnalytics.currentModel) {
                        app.modules.mlAnalytics.showModel(app.modules.mlAnalytics.currentModel);
                    }
                } else {
                    console.error('❌ ML Analytics module not found in app.modules');
                }
                break;
        }
    }

    // Show toast notification
    showToast(title, message, type = 'info') {
        const toastElement = document.getElementById('toast');
        const toastTitle = document.getElementById('toast-title');
        const toastMessage = document.getElementById('toast-message');
        
        if (!toastElement || !toastTitle || !toastMessage) return;
        
        // Set toast content and style
        toastTitle.textContent = title;
        toastMessage.textContent = message;
        
        // Set toast type (changes the color)
        const toast = new bootstrap.Toast(toastElement);
        
        // Show the toast
        toast.show();
    }
}

// Initialize auth when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.auth = new Auth();
    
    // Set up navigation links
    document.querySelectorAll('[data-view]').forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const viewName = e.currentTarget.getAttribute('data-view');
            auth.showView(viewName);
        });
    });
});
