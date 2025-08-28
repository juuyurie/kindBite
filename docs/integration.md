# 🚀 Frontend Integration Guide for Kindbite API

This guide will help you integrate your Kindbite backend API with your frontend application.

## 📋 Prerequisites

1. **Backend running** - Your Kindbite API should be running on `http://localhost:3001`
2. **Frontend framework** - React, Vue, Angular, or vanilla JavaScript
3. **CORS enabled** - Backend should allow requests from your frontend domain

## 🔧 API Configuration

### Base Configuration
```javascript
const API_CONFIG = {
  BASE_URL: 'http://localhost:3001/api',
  ENDPOINTS: {
    AUTH: {
      REGISTER: '/users/register',
      LOGIN: '/users/login',
      PROFILE: '/users/profile'
    },
    USERS: {
      GET_ALL: '/users',
      GET_BY_ID: '/users/:id',
      UPDATE: '/users/:id',
      DELETE: '/users/:id'
    }
  }
};
```

## 🔐 Authentication Service

### Complete Authentication Service (Vanilla JavaScript)
```javascript
class KindbiteAuthService {
  constructor() {
    this.baseURL = 'http://localhost:3001/api';
    this.token = localStorage.getItem('auth_token');
    this.user = JSON.parse(localStorage.getItem('user') || 'null');
  }

  // Helper method for API requests
  async apiRequest(endpoint, options = {}) {
    const url = `${this.baseURL}${endpoint}`;
    
    const config = {
      headers: {
        'Content-Type': 'application/json',
        ...(this.token && { 'Authorization': `Bearer ${this.token}` }),
        ...options.headers
      },
      ...options
    };

    try {
      const response = await fetch(url, config);
      const data = await response.json();

      if (!data.success) {
        throw new Error(data.message || 'API request failed');
      }

      return data;
    } catch (error) {
      console.error('API Request Error:', error);
      throw error;
    }
  }

  // Register a new user
  async register(userData) {
    try {
      const data = await this.apiRequest('/users/register', {
        method: 'POST',
        body: JSON.stringify(userData)
      });

      // Save authentication data
      this.token = data.token;
      this.user = data.data;
      localStorage.setItem('auth_token', data.token);
      localStorage.setItem('user', JSON.stringify(data.data));

      return data;
    } catch (error) {
      throw new Error(`Registration failed: ${error.message}`);
    }
  }

  // Login user
  async login(credentials) {
    try {
      const data = await this.apiRequest('/users/login', {
        method: 'POST',
        body: JSON.stringify(credentials)
      });

      // Save authentication data
      this.token = data.token;
      this.user = data.data;
      localStorage.setItem('auth_token', data.token);
      localStorage.setItem('user', JSON.stringify(data.data));

      return data;
    } catch (error) {
      throw new Error(`Login failed: ${error.message}`);
    }
  }

  // Get current user profile
  async getProfile() {
    try {
      const data = await this.apiRequest('/users/profile');
      return data.data;
    } catch (error) {
      throw new Error(`Failed to get profile: ${error.message}`);
    }
  }

  // Update user profile
  async updateProfile(userData) {
    try {
      const data = await this.apiRequest(`/users/${this.user._id}`, {
        method: 'PUT',
        body: JSON.stringify(userData)
      });

      // Update stored user data
      this.user = data.data;
      localStorage.setItem('user', JSON.stringify(data.data));

      return data.data;
    } catch (error) {
      throw new Error(`Failed to update profile: ${error.message}`);
    }
  }

  // Logout user
  logout() {
    this.token = null;
    this.user = null;
    localStorage.removeItem('auth_token');
    localStorage.removeItem('user');
    
    // Redirect to login page or home
    window.location.href = '/login';
  }

  // Check if user is authenticated
  isAuthenticated() {
    return !!this.token && !!this.user;
  }

  // Get current user
  getCurrentUser() {
    return this.user;
  }

  // Get token
  getToken() {
    return this.token;
  }
}

// Create global instance
const authService = new KindbiteAuthService();
export default authService;
```

## 🎯 Usage Examples

### 1. User Registration
```javascript
// Registration form handler
async function handleRegistration(event) {
  event.preventDefault();
  
  const formData = new FormData(event.target);
  const userData = {
    name: formData.get('name'),
    email: formData.get('email'),
    password: formData.get('password'),
    phone: formData.get('phone'),
    address: {
      street: formData.get('street'),
      city: formData.get('city'),
      state: formData.get('state'),
      zipCode: formData.get('zipCode'),
      country: formData.get('country')
    },
    preferences: {
      dietaryRestrictions: ['vegetarian'], // Get from form checkboxes
      favoriteCuisines: ['italian'], // Get from form
      allergies: ['nuts'] // Get from form
    }
  };

  try {
    const result = await authService.register(userData);
    console.log('Registration successful:', result);
    
    // Show success message
    showNotification('Registration successful!', 'success');
    
    // Redirect to dashboard
    window.location.href = '/dashboard';
  } catch (error) {
    console.error('Registration failed:', error);
    showNotification(error.message, 'error');
  }
}
```

### 2. User Login
```javascript
// Login form handler
async function handleLogin(event) {
  event.preventDefault();
  
  const formData = new FormData(event.target);
  const credentials = {
    email: formData.get('email'),
    password: formData.get('password')
  };

  try {
    const result = await authService.login(credentials);
    console.log('Login successful:', result);
    
    // Show success message
    showNotification('Login successful!', 'success');
    
    // Redirect to dashboard
    window.location.href = '/dashboard';
  } catch (error) {
    console.error('Login failed:', error);
    showNotification(error.message, 'error');
  }
}
```

### 3. Protected Route Component
```javascript
// Protected route wrapper
class ProtectedRoute {
  constructor(redirectUrl = '/login') {
    this.redirectUrl = redirectUrl;
  }

  checkAuth() {
    if (!authService.isAuthenticated()) {
      window.location.href = this.redirectUrl;
      return false;
    }
    return true;
  }

  // Use this in your page load events
  init() {
    if (!this.checkAuth()) {
      return;
    }
    
    // Load protected content
    this.loadUserProfile();
  }

  async loadUserProfile() {
    try {
      const profile = await authService.getProfile();
      this.displayUserInfo(profile);
    } catch (error) {
      console.error('Failed to load profile:', error);
      authService.logout(); // Token might be invalid
    }
  }

  displayUserInfo(user) {
    // Update UI with user information
    document.getElementById('user-name').textContent = user.name;
    document.getElementById('user-email').textContent = user.email;
    document.getElementById('user-role').textContent = user.role;
  }
}
```

## 🎨 UI Components

### 1. Login Form HTML
```html
<form id="login-form" onsubmit="handleLogin(event)">
  <div class="form-group">
    <label for="email">Email</label>
    <input 
      type="email" 
      id="email" 
      name="email" 
      required 
      placeholder="Enter your email"
    />
  </div>
  
  <div class="form-group">
    <label for="password">Password</label>
    <input 
      type="password" 
      id="password" 
      name="password" 
      required 
      placeholder="Enter your password"
    />
  </div>
  
  <button type="submit" class="btn btn-primary">Login</button>
  
  <div id="error-message" class="error-message" style="display: none;"></div>
</form>
```

### 2. Registration Form HTML
```html
<form id="register-form" onsubmit="handleRegistration(event)">
  <div class="form-group">
    <label for="name">Full Name</label>
    <input 
      type="text" 
      id="name" 
      name="name" 
      required 
      placeholder="Enter your full name"
    />
  </div>
  
  <div class="form-group">
    <label for="email">Email</label>
    <input 
      type="email" 
      id="email" 
      name="email" 
      required 
      placeholder="Enter your email"
    />
  </div>
  
  <div class="form-group">
    <label for="password">Password</label>
    <input 
      type="password" 
      id="password" 
      name="password" 
      required 
      minlength="6"
      placeholder="Enter your password (min 6 characters)"
    />
  </div>
  
  <div class="form-group">
    <label for="phone">Phone Number</label>
    <input 
      type="tel" 
      id="phone" 
      name="phone" 
      placeholder="Enter your phone number"
    />
  </div>
  
  <fieldset>
    <legend>Address</legend>
    <div class="form-group">
      <label for="street">Street</label>
      <input type="text" id="street" name="street" placeholder="Street address" />
    </div>
    
    <div class="form-group">
      <label for="city">City</label>
      <input type="text" id="city" name="city" placeholder="City" />
    </div>
    
    <div class="form-group">
      <label for="state">State</label>
      <input type="text" id="state" name="state" placeholder="State" />
    </div>
    
    <div class="form-group">
      <label for="zipCode">ZIP Code</label>
      <input type="text" id="zipCode" name="zipCode" placeholder="ZIP Code" />
    </div>
    
    <div class="form-group">
      <label for="country">Country</label>
      <input type="text" id="country" name="country" placeholder="Country" />
    </div>
  </fieldset>
  
  <button type="submit" class="btn btn-primary">Register</button>
  
  <div id="error-message" class="error-message" style="display: none;"></div>
</form>
```

### 3. User Profile Display
```html
<div id="user-profile" class="profile-container">
  <h2>User Profile</h2>
  
  <div class="profile-info">
    <div class="info-group">
      <label>Name:</label>
      <span id="user-name"></span>
    </div>
    
    <div class="info-group">
      <label>Email:</label>
      <span id="user-email"></span>
    </div>
    
    <div class="info-group">
      <label>Role:</label>
      <span id="user-role"></span>
    </div>
    
    <div class="info-group">
      <label>Phone:</label>
      <span id="user-phone"></span>
    </div>
  </div>
  
  <div class="preferences">
    <h3>Preferences</h3>
    <div id="dietary-restrictions"></div>
    <div id="favorite-cuisines"></div>
    <div id="allergies"></div>
  </div>
  
  <button onclick="authService.logout()" class="btn btn-danger">Logout</button>
</div>
```

## 🎨 CSS Styling

### Basic Form Styling
```css
.form-group {
  margin-bottom: 1rem;
}

.form-group label {
  display: block;
  margin-bottom: 0.5rem;
  font-weight: 500;
}

.form-group input {
  width: 100%;
  padding: 0.75rem;
  border: 1px solid #ddd;
  border-radius: 4px;
  font-size: 1rem;
}

.btn {
  padding: 0.75rem 1.5rem;
  border: none;
  border-radius: 4px;
  font-size: 1rem;
  cursor: pointer;
  transition: background-color 0.3s;
}

.btn-primary {
  background-color: #007bff;
  color: white;
}

.btn-primary:hover {
  background-color: #0056b3;
}

.btn-danger {
  background-color: #dc3545;
  color: white;
}

.btn-danger:hover {
  background-color: #c82333;
}

.error-message {
  color: #dc3545;
  background-color: #f8d7da;
  border: 1px solid #f5c6cb;
  padding: 0.75rem;
  border-radius: 4px;
  margin-top: 1rem;
}

.success-message {
  color: #155724;
  background-color: #d4edda;
  border: 1px solid #c3e6cb;
  padding: 0.75rem;
  border-radius: 4px;
  margin-top: 1rem;
}

.profile-container {
  max-width: 600px;
  margin: 0 auto;
  padding: 2rem;
}

.info-group {
  display: flex;
  margin-bottom: 1rem;
}

.info-group label {
  font-weight: 600;
  min-width: 100px;
}

.preferences {
  margin-top: 2rem;
  padding-top: 1rem;
  border-top: 1px solid #ddd;
}
```

## 🔧 Utility Functions

### Notification System
```javascript
function showNotification(message, type = 'info') {
  const notification = document.createElement('div');
  notification.className = `notification notification-${type}`;
  notification.textContent = message;
  
  // Add styles
  notification.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    padding: 1rem 1.5rem;
    border-radius: 4px;
    color: white;
    font-weight: 500;
    z-index: 1000;
    animation: slideIn 0.3s ease-out;
  `;
  
  // Set background color based on type
  const colors = {
    success: '#28a745',
    error: '#dc3545',
    warning: '#ffc107',
    info: '#17a2b8'
  };
  
  notification.style.backgroundColor = colors[type] || colors.info;
  
  document.body.appendChild(notification);
  
  // Remove after 5 seconds
  setTimeout(() => {
    notification.style.animation = 'slideOut 0.3s ease-in';
    setTimeout(() => {
      document.body.removeChild(notification);
    }, 300);
  }, 5000);
}

// Add CSS animations
const style = document.createElement('style');
style.textContent = `
  @keyframes slideIn {
    from { transform: translateX(100%); opacity: 0; }
    to { transform: translateX(0); opacity: 1; }
  }
  
  @keyframes slideOut {
    from { transform: translateX(0); opacity: 1; }
    to { transform: translateX(100%); opacity: 0; }
  }
`;
document.head.appendChild(style);
```

### Form Validation
```javascript
function validateForm(formData) {
  const errors = [];
  
  // Email validation
  const email = formData.get('email');
  if (!email || !email.includes('@')) {
    errors.push('Please enter a valid email address');
  }
  
  // Password validation
  const password = formData.get('password');
  if (!password || password.length < 6) {
    errors.push('Password must be at least 6 characters long');
  }
  
  // Name validation
  const name = formData.get('name');
  if (!name || name.trim().length < 2) {
    errors.push('Name must be at least 2 characters long');
  }
  
  return errors;
}

function displayErrors(errors) {
  const errorDiv = document.getElementById('error-message');
  if (errors.length > 0) {
    errorDiv.innerHTML = errors.map(error => `<p>${error}</p>`).join('');
    errorDiv.style.display = 'block';
    return false;
  } else {
    errorDiv.style.display = 'none';
    return true;
  }
}
```

## 🚀 Complete Integration Example

### Main Application File
```javascript
// app.js
import authService from './services/authService.js';

// Initialize app
document.addEventListener('DOMContentLoaded', function() {
  // Check if user is on a protected page
  const protectedPages = ['/dashboard', '/profile', '/settings'];
  const currentPath = window.location.pathname;
  
  if (protectedPages.includes(currentPath)) {
    const protectedRoute = new ProtectedRoute();
    protectedRoute.init();
  }
  
  // Set up form handlers
  setupFormHandlers();
});

function setupFormHandlers() {
  // Login form
  const loginForm = document.getElementById('login-form');
  if (loginForm) {
    loginForm.addEventListener('submit', handleLogin);
  }
  
  // Registration form
  const registerForm = document.getElementById('register-form');
  if (registerForm) {
    registerForm.addEventListener('submit', handleRegistration);
  }
  
  // Logout button
  const logoutBtn = document.querySelector('[data-action="logout"]');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', () => authService.logout());
  }
}

// Enhanced form handlers with validation
async function handleLogin(event) {
  event.preventDefault();
  
  const formData = new FormData(event.target);
  const errors = validateForm(formData);
  
  if (!displayErrors(errors)) {
    return;
  }
  
  const credentials = {
    email: formData.get('email'),
    password: formData.get('password')
  };

  try {
    // Show loading state
    const submitBtn = event.target.querySelector('button[type="submit"]');
    const originalText = submitBtn.textContent;
    submitBtn.textContent = 'Logging in...';
    submitBtn.disabled = true;
    
    const result = await authService.login(credentials);
    showNotification('Login successful!', 'success');
    
    // Redirect to dashboard
    setTimeout(() => {
      window.location.href = '/dashboard';
    }, 1000);
    
  } catch (error) {
    showNotification(error.message, 'error');
  } finally {
    // Reset button state
    const submitBtn = event.target.querySelector('button[type="submit"]');
    submitBtn.textContent = originalText;
    submitBtn.disabled = false;
  }
}

async function handleRegistration(event) {
  event.preventDefault();
  
  const formData = new FormData(event.target);
  const errors = validateForm(formData);
  
  if (!displayErrors(errors)) {
    return;
  }
  
  const userData = {
    name: formData.get('name'),
    email: formData.get('email'),
    password: formData.get('password'),
    phone: formData.get('phone'),
    address: {
      street: formData.get('street'),
      city: formData.get('city'),
      state: formData.get('state'),
      zipCode: formData.get('zipCode'),
      country: formData.get('country')
    },
    preferences: {
      dietaryRestrictions: [], // Get from checkboxes
      favoriteCuisines: [], // Get from form
      allergies: [] // Get from form
    }
  };

  try {
    // Show loading state
    const submitBtn = event.target.querySelector('button[type="submit"]');
    const originalText = submitBtn.textContent;
    submitBtn.textContent = 'Creating account...';
    submitBtn.disabled = true;
    
    const result = await authService.register(userData);
    showNotification('Account created successfully!', 'success');
    
    // Redirect to dashboard
    setTimeout(() => {
      window.location.href = '/dashboard';
    }, 1000);
    
  } catch (error) {
    showNotification(error.message, 'error');
  } finally {
    // Reset button state
    const submitBtn = event.target.querySelector('button[type="submit"]');
    submitBtn.textContent = originalText;
    submitBtn.disabled = false;
  }
}
```

## 🎯 Testing Your Integration

### 1. Test Registration
1. Open your frontend application
2. Navigate to the registration page
3. Fill out the form with valid data
4. Submit and verify the user is created
5. Check that you're redirected to the dashboard

### 2. Test Login
1. Use the credentials from registration
2. Submit the login form
3. Verify you're authenticated
4. Check that the token is saved in localStorage

### 3. Test Protected Routes
1. Try accessing a protected page without logging in
2. Verify you're redirected to login
3. Login and try accessing the protected page again
4. Verify you can see the protected content

### 4. Test Logout
1. Click the logout button
2. Verify the token is removed from localStorage
3. Verify you're redirected to the login page
4. Try accessing a protected page - should redirect to login

## 🔧 Troubleshooting

### Common Issues

1. **CORS Errors**
   - Make sure your backend CORS configuration includes your frontend URL
   - Check that credentials are being sent properly

2. **Token Not Saved**
   - Verify the login response includes a `token` field
   - Check that localStorage is available in your browser

3. **Protected Routes Not Working**
   - Verify the Authorization header is being sent
   - Check that the token format is correct: `Bearer <token>`

4. **Form Validation Errors**
   - Check that all required fields are being sent
   - Verify the data format matches the API expectations

### Debug Tips

1. **Check Browser Console**
   - Look for JavaScript errors
   - Check network requests in the Network tab

2. **Check localStorage**
   - Open DevTools → Application → Local Storage
   - Verify `auth_token` and `user` are saved

3. **Check Network Requests**
   - Open DevTools → Network tab
   - Verify requests are being sent to the correct URL
   - Check request headers and response data

## 🚀 Next Steps

1. **Add more API endpoints** (restaurants, menu items, etc.)
2. **Implement real-time features** (WebSocket connections)
3. **Add file upload functionality** (for user avatars, restaurant images)
4. **Implement search and filtering**
5. **Add pagination for large datasets**
6. **Implement caching strategies**

---

**Happy Coding! 🚀** 