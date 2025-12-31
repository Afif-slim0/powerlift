const express = require('express');
const cors = require('cors');
const mysql = require('mysql2');
const bodyParser = require('body-parser');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors({
    origin: 'http://localhost:3000',
    credentials: true
}));
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Database connection
const db = mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'powerlift_gym',
    port: process.env.DB_PORT || 3306
});

// Connect to database
db.connect((err) => {
    if (err) {
        console.error('Database connection failed:', err);
        process.exit(1);
    }
    console.log('Connected to MySQL database');
});

// Test endpoint
app.get('/api/test', (req, res) => {
    res.json({
        success: true,
        message: 'Node.js backend is working!',
        timestamp: new Date().toISOString()
    });
});

// Health check
app.get('/api/health', (req, res) => {
    db.query('SELECT 1', (err) => {
        if (err) {
            return res.status(500).json({
                success: false,
                message: 'Database connection failed',
                error: err.message
            });
        }
        res.json({
            success: true,
            message: 'Backend is healthy',
            database: 'Connected',
            timestamp: new Date().toISOString()
        });
    });
});

// Authentication Routes
app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body;
    
    if (!email || !password) {
        return res.status(400).json({
            success: false,
            message: 'Email and password are required'
        });
    }
    
    const query = 'SELECT id, username, email FROM users WHERE email = ? AND password = MD5(?)';
    db.execute(query, [email, password], (err, results) => {
        if (err) {
            console.error('Login error:', err);
            return res.status(500).json({
                success: false,
                message: 'Database error'
            });
        }
        
        if (results.length > 0) {
            res.json({
                success: true,
                user: results[0],
                message: 'Login successful'
            });
        } else {
            res.status(401).json({
                success: false,
                message: 'Invalid email or password'
            });
        }
    });
});

app.post('/api/auth/signup', (req, res) => {
    const { username, email, password } = req.body;
    
    if (!username || !email || !password) {
        return res.status(400).json({
            success: false,
            message: 'All fields are required'
        });
    }
    
    // Check if user exists
    const checkQuery = 'SELECT id FROM users WHERE email = ?';
    db.execute(checkQuery, [email], (err, results) => {
        if (err) {
            console.error('Signup check error:', err);
            return res.status(500).json({
                success: false,
                message: 'Database error'
            });
        }
        
        if (results.length > 0) {
            return res.status(409).json({
                success: false,
                message: 'Email already exists'
            });
        }
        
        // Create new user
        const insertQuery = 'INSERT INTO users (username, email, password) VALUES (?, ?, MD5(?))';
        db.execute(insertQuery, [username, email, password], (err, results) => {
            if (err) {
                console.error('Signup error:', err);
                return res.status(500).json({
                    success: false,
                    message: 'Registration failed'
                });
            }
            
            const newUser = {
                id: results.insertId,
                username,
                email
            };
            
            res.json({
                success: true,
                user: newUser,
                message: 'Registration successful'
            });
        });
    });
});

// Products Routes
app.get('/api/products', (req, res) => {
    const query = 'SELECT * FROM products ORDER BY created_at DESC';
    db.execute(query, (err, results) => {
        if (err) {
            console.error('Products error:', err);
            return res.status(500).json({
                success: false,
                message: 'Failed to fetch products'
            });
        }
        
        res.json({
            success: true,
            products: results
        });
    });
});

// Cart Routes
app.get('/api/cart', (req, res) => {
    const { user_id, session_id } = req.query;
    
    let query = `
        SELECT c.*, p.name, p.description, p.price, p.category, p.image_url 
        FROM cart c 
        JOIN products p ON c.product_id = p.id 
        WHERE 1=1
    `;
    
    const params = [];
    
    if (user_id) {
        query += ' AND (c.user_id = ? OR c.session_id = ?)';
        params.push(user_id, session_id);
    } else if (session_id) {
        query += ' AND c.session_id = ?';
        params.push(session_id);
    } else {
        return res.json({
            success: true,
            cartItems: [],
            summary: {
                subtotal: 0,
                tax: 0,
                shipping: 0,
                total: 0,
                itemCount: 0
            }
        });
    }
    
    query += ' ORDER BY c.added_at DESC';
    
    db.execute(query, params, (err, results) => {
        if (err) {
            console.error('Cart error:', err);
            return res.status(500).json({
                success: false,
                message: 'Failed to fetch cart'
            });
        }
        
        // Calculate totals
        const subtotal = results.reduce((sum, item) => {
            return sum + (item.price * item.quantity);
        }, 0);
        
        const tax = subtotal * 0.08;
        const shipping = subtotal > 100 ? 0 : 9.99;
        const total = subtotal + tax + shipping;
        
        res.json({
            success: true,
            cartItems: results,
            summary: {
                subtotal: parseFloat(subtotal.toFixed(2)),
                tax: parseFloat(tax.toFixed(2)),
                shipping: parseFloat(shipping.toFixed(2)),
                total: parseFloat(total.toFixed(2)),
                itemCount: results.length
            }
        });
    });
});

app.post('/api/cart/add', (req, res) => {
    const { user_id, product_id, quantity = 1, session_id } = req.body;
    
    if (!product_id) {
        return res.status(400).json({
            success: false,
            message: 'Product ID is required'
        });
    }
    
    // Check if product exists
    const checkProductQuery = 'SELECT id FROM products WHERE id = ?';
    db.execute(checkProductQuery, [product_id], (err, results) => {
        if (err) {
            console.error('Product check error:', err);
            return res.status(500).json({
                success: false,
                message: 'Database error'
            });
        }
        
        if (results.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Product not found'
            });
        }
        
        // Check if item already in cart
        const checkCartQuery = 'SELECT * FROM cart WHERE product_id = ? AND (user_id = ? OR session_id = ?)';
        db.execute(checkCartQuery, [product_id, user_id, session_id], (err, cartResults) => {
            if (err) {
                console.error('Cart check error:', err);
                return res.status(500).json({
                    success: false,
                    message: 'Database error'
                });
            }
            
            if (cartResults.length > 0) {
                // Update quantity
                const updateQuery = 'UPDATE cart SET quantity = quantity + ? WHERE id = ?';
                db.execute(updateQuery, [quantity, cartResults[0].id], (err) => {
                    if (err) {
                        console.error('Update cart error:', err);
                        return res.status(500).json({
                            success: false,
                            message: 'Failed to update cart'
                        });
                    }
                    
                    res.json({
                        success: true,
                        message: 'Item quantity updated in cart'
                    });
                });
            } else {
                // Add new item
                const insertQuery = 'INSERT INTO cart (user_id, session_id, product_id, quantity) VALUES (?, ?, ?, ?)';
                db.execute(insertQuery, [user_id, session_id, product_id, quantity], (err) => {
                    if (err) {
                        console.error('Add to cart error:', err);
                        return res.status(500).json({
                            success: false,
                            message: 'Failed to add to cart'
                        });
                    }
                    
                    res.json({
                        success: true,
                        message: 'Item added to cart successfully'
                    });
                });
            }
        });
    });
});

app.post('/api/cart/update', (req, res) => {
    const { cart_id, quantity } = req.body;
    
    if (!cart_id) {
        return res.status(400).json({
            success: false,
            message: 'Cart item ID is required'
        });
    }
    
    if (quantity <= 0) {
        // Remove item
        const deleteQuery = 'DELETE FROM cart WHERE id = ?';
        db.execute(deleteQuery, [cart_id], (err) => {
            if (err) {
                console.error('Remove item error:', err);
                return res.status(500).json({
                    success: false,
                    message: 'Failed to remove item'
                });
            }
            
            res.json({
                success: true,
                message: 'Item removed from cart'
            });
        });
    } else {
        // Update quantity
        const updateQuery = 'UPDATE cart SET quantity = ? WHERE id = ?';
        db.execute(updateQuery, [quantity, cart_id], (err) => {
            if (err) {
                console.error('Update quantity error:', err);
                return res.status(500).json({
                    success: false,
                    message: 'Failed to update quantity'
                });
            }
            
            res.json({
                success: true,
                message: 'Quantity updated successfully'
            });
        });
    }
});

app.delete('/api/cart/remove/:id', (req, res) => {
    const cartId = req.params.id;
    
    const query = 'DELETE FROM cart WHERE id = ?';
    db.execute(query, [cartId], (err) => {
        if (err) {
            console.error('Remove cart error:', err);
            return res.status(500).json({
                success: false,
                message: 'Failed to remove item'
            });
        }
        
        res.json({
            success: true,
            message: 'Item removed from cart'
        });
    });
});

app.post('/api/cart/clear', (req, res) => {
    const { user_id, session_id } = req.body;
    
    let query = '';
    const params = [];
    
    if (user_id) {
        query = 'DELETE FROM cart WHERE user_id = ? OR session_id = ?';
        params.push(user_id, session_id);
    } else if (session_id) {
        query = 'DELETE FROM cart WHERE session_id = ?';
        params.push(session_id);
    } else {
        return res.status(400).json({
            success: false,
            message: 'Session ID or User ID required'
        });
    }
    
    db.execute(query, params, (err) => {
        if (err) {
            console.error('Clear cart error:', err);
            return res.status(500).json({
                success: false,
                message: 'Failed to clear cart'
            });
        }
        
        res.json({
            success: true,
            message: 'Cart cleared successfully'
        });
    });
});

// Checkout Routes
app.post('/api/checkout', (req, res) => {
    const { user_id, session_id, shipping_address, payment_method } = req.body;
    
    // Start transaction
    db.beginTransaction((err) => {
        if (err) {
            console.error('Transaction error:', err);
            return res.status(500).json({
                success: false,
                message: 'Transaction failed'
            });
        }
        
        // Get cart items
        const cartQuery = `
            SELECT c.*, p.name, p.price 
            FROM cart c 
            JOIN products p ON c.product_id = p.id 
            WHERE (c.user_id = ? OR c.session_id = ?)
        `;
        
        db.execute(cartQuery, [user_id, session_id], (err, cartItems) => {
            if (err) {
                return db.rollback(() => {
                    console.error('Cart query error:', err);
                    res.status(500).json({
                        success: false,
                        message: 'Failed to fetch cart items'
                    });
                });
            }
            
            if (cartItems.length === 0) {
                return db.rollback(() => {
                    res.status(400).json({
                        success: false,
                        message: 'Cart is empty'
                    });
                });
            }
            
            // Calculate total
            const subtotal = cartItems.reduce((sum, item) => {
                return sum + (item.price * item.quantity);
            }, 0);
            
            const tax = subtotal * 0.08;
            const shipping = subtotal > 100 ? 0 : 9.99;
            const total = subtotal + tax + shipping;
            
            // Generate order number
            const orderNumber = 'ORD-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9).toUpperCase();
            
            // Create order
            const orderQuery = 'INSERT INTO orders (user_id, order_number, total_amount, shipping_address, payment_method) VALUES (?, ?, ?, ?, ?)';
            db.execute(orderQuery, [user_id, orderNumber, total, shipping_address, payment_method], (err, orderResult) => {
                if (err) {
                    return db.rollback(() => {
                        console.error('Order creation error:', err);
                        res.status(500).json({
                            success: false,
                            message: 'Failed to create order'
                        });
                    });
                }
                
                const orderId = orderResult.insertId;
                
                // Create order items
                const orderItemPromises = cartItems.map(item => {
                    return new Promise((resolve, reject) => {
                        const subtotal = item.price * item.quantity;
                        const orderItemQuery = 'INSERT INTO order_items (order_id, product_id, product_name, quantity, price, subtotal) VALUES (?, ?, ?, ?, ?, ?)';
                        
                        db.execute(orderItemQuery, [
                            orderId,
                            item.product_id,
                            item.name,
                            item.quantity,
                            item.price,
                            subtotal
                        ], (err) => {
                            if (err) reject(err);
                            else resolve();
                        });
                    });
                });
                
                Promise.all(orderItemPromises)
                    .then(() => {
                        // Clear cart after successful order
                        const clearCartQuery = 'DELETE FROM cart WHERE user_id = ? OR session_id = ?';
                        db.execute(clearCartQuery, [user_id, session_id], (err) => {
                            if (err) {
                                return db.rollback(() => {
                                    console.error('Clear cart error:', err);
                                    res.status(500).json({
                                        success: false,
                                        message: 'Order created but failed to clear cart'
                                    });
                                });
                            }
                            
                            // Commit transaction
                            db.commit((err) => {
                                if (err) {
                                    return db.rollback(() => {
                                        console.error('Commit error:', err);
                                        res.status(500).json({
                                            success: false,
                                            message: 'Transaction commit failed'
                                        });
                                    });
                                }
                                
                                res.json({
                                    success: true,
                                    message: 'Order placed successfully',
                                    order: {
                                        id: orderId,
                                        order_number: orderNumber,
                                        total: total,
                                        items: cartItems.length
                                    }
                                });
                            });
                        });
                    })
                    .catch((err) => {
                        db.rollback(() => {
                            console.error('Order items error:', err);
                            res.status(500).json({
                                success: false,
                                message: 'Failed to create order items'
                            });
                        });
                    });
            });
        });
    });
});

// Workouts Routes
app.get('/api/workouts', (req, res) => {
    const { user_id } = req.query;
    
    let query = 'SELECT * FROM workouts';
    const params = [];
    
    if (user_id) {
        query += ' WHERE user_id = ?';
        params.push(user_id);
    }
    
    query += ' ORDER BY workout_date DESC';
    
    db.execute(query, params, (err, results) => {
        if (err) {
            console.error('Workouts error:', err);
            return res.status(500).json({
                success: false,
                message: 'Failed to fetch workouts'
            });
        }
        
        res.json({
            success: true,
            workouts: results
        });
    });
});

app.post('/api/workouts', (req, res) => {
    const { user_id, exercise_type, weight, reps, sets, workout_date } = req.body;
    
    if (!user_id || !exercise_type) {
        return res.status(400).json({
            success: false,
            message: 'User ID and exercise type are required'
        });
    }
    
    const query = 'INSERT INTO workouts (user_id, exercise_type, weight, reps, sets, workout_date) VALUES (?, ?, ?, ?, ?, ?)';
    const params = [
        user_id,
        exercise_type,
        weight || 0,
        reps || 0,
        sets || 0,
        workout_date || new Date().toISOString().split('T')[0]
    ];
    
    db.execute(query, params, (err, results) => {
        if (err) {
            console.error('Add workout error:', err);
            return res.status(500).json({
                success: false,
                message: 'Failed to add workout'
            });
        }
        
        res.json({
            success: true,
            message: 'Workout added successfully',
            workout_id: results.insertId
        });
    });
});

// Discount Codes (New feature)
app.post('/api/discount/validate', (req, res) => {
    const { code } = req.body;
    
    // Mock discount codes
    const discountCodes = {
        'POWER10': { type: 'percentage', value: 10, minPurchase: 50 },
        'LIFT20': { type: 'percentage', value: 20, minPurchase: 100 },
        'FITNESS15': { type: 'percentage', value: 15, minPurchase: 75 },
        'GYM25': { type: 'fixed', value: 25, minPurchase: 150 },
        'WELCOME5': { type: 'percentage', value: 5, minPurchase: 0 }
    };
    
    const discount = discountCodes[code.toUpperCase()];
    
    if (!discount) {
        return res.status(404).json({
            success: false,
            message: 'Invalid discount code'
        });
    }
    
    res.json({
        success: true,
        discount: {
            code: code.toUpperCase(),
            ...discount
        }
    });
});

// 404 handler
app.use('*', (req, res) => {
    res.status(404).json({
        success: false,
        message: 'API endpoint not found'
    });
});

// Error handling middleware
app.use((err, req, res, next) => {
    console.error('Server error:', err);
    res.status(500).json({
        success: false,
        message: 'Internal server error',
        error: process.env.NODE_ENV === 'development' ? err.message : undefined
    });
});

// Start server
app.listen(PORT, () => {
    console.log(`🚀 Node.js backend running on port ${PORT}`);
    console.log(`📊 Health check: http://localhost:${PORT}/api/health`);
    console.log(`🔌 Test endpoint: http://localhost:${PORT}/api/test`);
});