const API_BASE = 'http://localhost:5000/api';

// Helper to generate session ID
const generateSessionId = () => {
    return 'session_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
};

const getSessionId = () => {
    let sessionId = localStorage.getItem('session_id');
    if (!sessionId) {
        sessionId = generateSessionId();
        localStorage.setItem('session_id', sessionId);
    }
    return sessionId;
};

export const apiService = {
    // Test connection
    testConnection: async () => {
        try {
            const response = await fetch(`${API_BASE}/test`);
            return await response.json();
        } catch (error) {
            console.error('Connection test failed:', error);
            return { success: false, message: 'Backend not reachable' };
        }
    },

    // Auth endpoints
    login: async (email, password) => {
        try {
            const response = await fetch(`${API_BASE}/auth/login`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ email, password })
            });
            return await response.json();
        } catch (error) {
            console.error('Login error:', error);
            return { 
                success: false, 
                message: 'Network error. Please check your connection.' 
            };
        }
    },

    signup: async (username, email, password) => {
        try {
            const response = await fetch(`${API_BASE}/auth/signup`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ username, email, password })
            });
            return await response.json();
        } catch (error) {
            console.error('Signup error:', error);
            return { 
                success: false, 
                message: 'Network error. Please check your connection.' 
            };
        }
    },

    // Products endpoints
    getProducts: async () => {
        try {
            const response = await fetch(`${API_BASE}/products`);
            return await response.json();
        } catch (error) {
            console.error('Get products error:', error);
            return { 
                success: false, 
                message: 'Failed to fetch products',
                products: []
            };
        }
    },

    // Cart endpoints
    getCart: async () => {
        try {
            const user = apiService.getCurrentUser();
            const sessionId = getSessionId();
            
            let url = `${API_BASE}/cart?session_id=${encodeURIComponent(sessionId)}`;
            if (user) {
                url += `&user_id=${user.id}`;
            }
            
            const response = await fetch(url);
            return await response.json();
        } catch (error) {
            console.error('Get cart error:', error);
            return {
                success: false,
                message: 'Failed to fetch cart',
                cartItems: [],
                summary: {
                    subtotal: 0,
                    tax: 0,
                    shipping: 0,
                    total: 0,
                    itemCount: 0
                }
            };
        }
    },

    addToCart: async (productId, quantity = 1) => {
        try {
            const user = apiService.getCurrentUser();
            const sessionId = getSessionId();
            
            const response = await fetch(`${API_BASE}/cart/add`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    user_id: user ? user.id : null,
                    product_id: productId,
                    quantity: quantity,
                    session_id: sessionId
                })
            });
            
            return await response.json();
        } catch (error) {
            console.error('Add to cart error:', error);
            return {
                success: false,
                message: 'Failed to add to cart'
            };
        }
    },

    updateCartItem: async (cartId, quantity) => {
        try {
            const response = await fetch(`${API_BASE}/cart/update`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    cart_id: cartId,
                    quantity: quantity
                })
            });
            
            return await response.json();
        } catch (error) {
            console.error('Update cart error:', error);
            return {
                success: false,
                message: 'Failed to update cart item'
            };
        }
    },

    removeFromCart: async (cartId) => {
        try {
            const response = await fetch(`${API_BASE}/cart/remove/${cartId}`, {
                method: 'DELETE'
            });
            
            return await response.json();
        } catch (error) {
            console.error('Remove from cart error:', error);
            return {
                success: false,
                message: 'Failed to remove from cart'
            };
        }
    },

    clearCart: async () => {
        try {
            const user = apiService.getCurrentUser();
            const sessionId = getSessionId();
            
            const response = await fetch(`${API_BASE}/cart/clear`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    user_id: user ? user.id : null,
                    session_id: sessionId
                })
            });
            
            return await response.json();
        } catch (error) {
            console.error('Clear cart error:', error);
            return {
                success: false,
                message: 'Failed to clear cart'
            };
        }
    },

    // Checkout endpoint
    checkout: async (checkoutData) => {
        try {
            const user = apiService.getCurrentUser();
            const sessionId = getSessionId();
            
            if (!user) {
                return { 
                    success: false, 
                    message: 'Please login to checkout' 
                };
            }
            
            const response = await fetch(`${API_BASE}/checkout`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    user_id: user.id,
                    session_id: sessionId,
                    ...checkoutData
                })
            });
            
            return await response.json();
        } catch (error) {
            console.error('Checkout error:', error);
            return { 
                success: false, 
                message: 'Network error. Please try again.' 
            };
        }
    },

    // Workouts endpoints
    getWorkouts: async (userId) => {
        try {
            const url = `${API_BASE}/workouts${userId ? `?user_id=${userId}` : ''}`;
            const response = await fetch(url);
            return await response.json();
        } catch (error) {
            console.error('Get workouts error:', error);
            return { 
                success: false, 
                message: 'Failed to fetch workouts',
                workouts: [] 
            };
        }
    },

    addWorkout: async (workoutData) => {
        try {
            const response = await fetch(`${API_BASE}/workouts`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(workoutData)
            });
            
            return await response.json();
        } catch (error) {
            console.error('Add workout error:', error);
            return { 
                success: false, 
                message: 'Failed to add workout' 
            };
        }
    },

    // Discount codes
    validateDiscount: async (code) => {
        try {
            const response = await fetch(`${API_BASE}/discount/validate`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ code })
            });
            
            return await response.json();
        } catch (error) {
            console.error('Discount validation error:', error);
            return { 
                success: false, 
                message: 'Failed to validate discount code' 
            };
        }
    },

    // User management
    getCurrentUser: () => {
        try {
            const userStr = localStorage.getItem('user');
            return userStr ? JSON.parse(userStr) : null;
        } catch (error) {
            console.error('Get user error:', error);
            return null;
        }
    },

    setUser: (userData) => {
        try {
            localStorage.setItem('user', JSON.stringify(userData));
            localStorage.setItem('isLoggedIn', 'true');
            return true;
        } catch (error) {
            console.error('Set user error:', error);
            return false;
        }
    },

    logout: () => {
        try {
            localStorage.removeItem('user');
            localStorage.removeItem('isLoggedIn');
            return true;
        } catch (error) {
            console.error('Logout error:', error);
            return false;
        }
    },

    isLoggedIn: () => {
        return localStorage.getItem('isLoggedIn') === 'true';
    },

    // Get session ID
    getSessionId: () => {
        return getSessionId();
    }
};