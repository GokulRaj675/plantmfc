// Login Page JavaScript
document.addEventListener('DOMContentLoaded', function() {
    const loginForm = document.getElementById('loginForm');
    const errorMessage = document.getElementById('errorMessage');
    
    // Check if already logged in
    const token = localStorage.getItem('plantToken');
    if (token) {
        window.location.href = 'dashboard.html';
    }

    loginForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        const plantId = document.getElementById('plantId').value;
        const password = document.getElementById('password').value;
        const rememberMe = document.getElementById('rememberMe').checked;
        
        // Clear previous error
        errorMessage.classList.remove('show');
        
        try {
            const response = await fetch('/api/login', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ plantId, password })
            });
            
            const data = await response.json();
            
            if (data.success) {
                // Store authentication
                localStorage.setItem('plantToken', data.token);
                localStorage.setItem('plantId', plantId);
                
                if (rememberMe) {
                    localStorage.setItem('rememberMe', 'true');
                }
                
                // Redirect to dashboard
                window.location.href = 'dashboard.html';
            } else {
                showError(data.message || 'Invalid credentials');
            }
        } catch (error) {
            showError('Connection error. Please try again.');
            console.error('Login error:', error);
        }
    });
    
    function showError(message) {
        errorMessage.textContent = message;
        errorMessage.classList.add('show');
    }
});
