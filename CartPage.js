import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiService } from '../services/api';
import './CartPage.css';

const CartPage = () => {
    const [cart, setCart] = useState([]);
    const [summary, setSummary] = useState(null);
    const [loading, setLoading] = useState(true);
    const [checkoutStep, setCheckoutStep] = useState('cart');
    const [checkoutData, setCheckoutData] = useState({
        shipping_address: '',
        payment_method: 'credit_card',
        card_number: '',
        card_expiry: '',
        card_cvc: '',
        card_name: ''
    });
    const [processing, setProcessing] = useState(false);
    const [orderSuccess, setOrderSuccess] = useState(null);
    
    const navigate = useNavigate();
    const user = apiService.getCurrentUser();

    useEffect(() => {
        loadCart();
    }, []);

    const loadCart = async () => {
        setLoading(true);
        
        try {
            const result = await apiService.getCart();
            
            if (result.success) {
                setCart(result.cartItems || []);
                setSummary(result.summary);
            } else {
                // Fallback to empty cart
                setCart([]);
                setSummary({
                    subtotal: 0,
                    tax: 0,
                    shipping: 0,
                    total: 0,
                    itemCount: 0
                });
            }
        } catch (error) {
            console.error('Error loading cart:', error);
            setCart([]);
            setSummary({
                subtotal: 0,
                tax: 0,
                shipping: 0,
                total: 0,
                itemCount: 0
            });
        }
        
        setLoading(false);
    };

    const updateQuantity = async (cartId, newQuantity) => {
        if (newQuantity < 1) {
            await removeItem(cartId);
            return;
        }
        
        const result = await apiService.updateCartItem(cartId, newQuantity);
        
        if (result.success) {
            // Update local state
            const updatedCart = cart.map(item => 
                item.id === cartId ? { ...item, quantity: newQuantity } : item
            );
            setCart(updatedCart);
            updateCartSummary(updatedCart);
        } else {
            alert(result.message || 'Failed to update quantity');
        }
    };

    const removeItem = async (cartId) => {
        if (window.confirm('Are you sure you want to remove this item?')) {
            const result = await apiService.removeFromCart(cartId);
            
            if (result.success) {
                // Remove from local state
                const updatedCart = cart.filter(item => item.id !== cartId);
                setCart(updatedCart);
                updateCartSummary(updatedCart);
            } else {
                alert(result.message || 'Failed to remove item');
            }
        }
    };

    const updateCartSummary = (cartData) => {
    const subtotal = cartData.reduce((sum, item) => {
        const price = parseFloat(item.price || 0);
        const quantity = parseInt(item.quantity || 0);
        return sum + (price * quantity);
    }, 0);
    
    const tax = subtotal * 0.08;
    const shipping = subtotal > 100 ? 0 : 9.99;
    const total = subtotal + tax + shipping;
    
    setSummary({
        subtotal: parseFloat(subtotal.toFixed(2)),
        tax: parseFloat(tax.toFixed(2)),
        shipping: parseFloat(shipping.toFixed(2)),
        total: parseFloat(total.toFixed(2)),
        itemCount: cartData.length
    });
};

    const clearCart = async () => {
        if (window.confirm('Are you sure you want to clear your entire cart?')) {
            const result = await apiService.clearCart();
            
            if (result.success) {
                setCart([]);
                setSummary({
                    subtotal: 0,
                    tax: 0,
                    shipping: 0,
                    total: 0,
                    itemCount: 0
                });
            } else {
                alert(result.message || 'Failed to clear cart');
            }
        }
    };

    const handleCheckout = async () => {
        if (!user) {
            if (window.confirm('Please login to checkout. Would you like to login now?')) {
                navigate('/login');
            }
            return;
        }
        
        if (cart.length === 0) {
            alert('Your cart is empty!');
            return;
        }
        
        setCheckoutStep('shipping');
    };

    const handleShippingSubmit = () => {
        if (!checkoutData.shipping_address.trim()) {
            alert('Please enter your shipping address');
            return;
        }
        setCheckoutStep('payment');
    };

    const handlePaymentSubmit = async () => {
        // Basic validation
        if (checkoutData.payment_method === 'credit_card') {
            if (!checkoutData.card_number || !checkoutData.card_expiry || !checkoutData.card_cvc || !checkoutData.card_name) {
                alert('Please fill in all payment details');
                return;
            }
            
            // Simple card validation
            const cardRegex = /^\d{16}$/;
            const expiryRegex = /^\d{2}\/\d{2}$/;
            const cvcRegex = /^\d{3,4}$/;
            
            if (!cardRegex.test(checkoutData.card_number.replace(/\s/g, ''))) {
                alert('Please enter a valid 16-digit card number');
                return;
            }
            
            if (!expiryRegex.test(checkoutData.card_expiry)) {
                alert('Please enter expiry date in MM/YY format');
                return;
            }
            
            if (!cvcRegex.test(checkoutData.card_cvc)) {
                alert('Please enter a valid CVC (3-4 digits)');
                return;
            }
        }
        
        setProcessing(true);
        
        const result = await apiService.checkout({
            shipping_address: checkoutData.shipping_address,
            payment_method: checkoutData.payment_method,
            total: summary?.total || 0
        });
        
        setProcessing(false);
        
        if (result.success) {
            setOrderSuccess(result.order);
            setCheckoutStep('confirmation');
            setCart([]);
            setSummary(null);
        } else {
            alert(result.message);
        }
    };

    const continueShopping = () => {
        navigate('/shop');
    };

    const getCategoryIcon = (category) => {
        switch(category) {
            case 'Accessories': return '🥊';
            case 'Supplements': return '💊';
            case 'Bags': return '🎒';
            case 'Equipment': return '🏋️';
            case 'Footwear': return '👟';
            case 'Recovery': return '🧘';
            default: return '🏆';
        }
    };

    if (loading) {
        return (
            <div className="cart-container">
                <div className="loading">
                    <div className="spinner"></div>
                    <p>Loading your cart...</p>
                </div>
            </div>
        );
    }

    if (checkoutStep === 'confirmation' && orderSuccess) {
        return (
            <div className="cart-container">
                <div className="order-confirmation">
                    <div className="confirmation-icon">🎉</div>
                    <h1>Order Confirmed!</h1>
                    <p className="order-number">Order #: {orderSuccess.order_number}</p>
                    <p className="order-total">Total: ${orderSuccess.total ? orderSuccess.total.toFixed(2) : '0.00'}</p>
                    <p className="confirmation-message">
                        Thank you for your purchase! Your order has been received and is being processed.
                    </p>
                    <div className="confirmation-actions">
                        <button className="btn btn-primary" onClick={() => navigate('/')}>
                            Continue Shopping
                        </button>
                        <button className="btn btn-secondary" onClick={() => navigate('/progress')}>
                            Track Your Progress
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    if (checkoutStep === 'shipping') {
        return (
            <div className="cart-container">
                <div className="checkout-wizard">
                    <div className="wizard-steps">
                        <div className={`step ${checkoutStep === 'shipping' ? 'active' : ''}`}>
                            <div className="step-number">1</div>
                            <div className="step-label">Shipping</div>
                        </div>
                        <div className={`step ${checkoutStep === 'payment' ? 'active' : ''}`}>
                            <div className="step-number">2</div>
                            <div className="step-label">Payment</div>
                        </div>
                        <div className={`step ${checkoutStep === 'confirmation' ? 'active' : ''}`}>
                            <div className="step-number">3</div>
                            <div className="step-label">Confirmation</div>
                        </div>
                    </div>

                    <div className="checkout-form">
                        <h2>Shipping Information</h2>
                        <div className="form-group">
                            <label>Shipping Address</label>
                            <textarea
                                value={checkoutData.shipping_address}
                                onChange={(e) => setCheckoutData({...checkoutData, shipping_address: e.target.value})}
                                placeholder="Enter your complete shipping address"
                                rows="4"
                            />
                        </div>
                        <div className="checkout-actions">
                            <button className="btn btn-secondary" onClick={() => setCheckoutStep('cart')}>
                                Back to Cart
                            </button>
                            <button className="btn btn-primary" onClick={handleShippingSubmit}>
                                Continue to Payment
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    if (checkoutStep === 'payment') {
        return (
            <div className="cart-container">
                <div className="checkout-wizard">
                    <div className="wizard-steps">
                        <div className={`step ${checkoutStep === 'shipping' ? 'active' : ''}`}>
                            <div className="step-number">1</div>
                            <div className="step-label">Shipping</div>
                        </div>
                        <div className={`step ${checkoutStep === 'payment' ? 'active' : ''}`}>
                            <div className="step-number">2</div>
                            <div className="step-label">Payment</div>
                        </div>
                        <div className={`step ${checkoutStep === 'confirmation' ? 'active' : ''}`}>
                            <div className="step-number">3</div>
                            <div className="step-label">Confirmation</div>
                        </div>
                    </div>

                    <div className="checkout-form">
                        <h2>Payment Method</h2>
                        
                        <div className="payment-methods">
                            <div className="payment-option">
                                <input
                                    type="radio"
                                    id="credit_card"
                                    name="payment_method"
                                    value="credit_card"
                                    checked={checkoutData.payment_method === 'credit_card'}
                                    onChange={(e) => setCheckoutData({...checkoutData, payment_method: e.target.value})}
                                />
                                <label htmlFor="credit_card">Credit Card</label>
                            </div>
                            <div className="payment-option">
                                <input
                                    type="radio"
                                    id="paypal"
                                    name="payment_method"
                                    value="paypal"
                                    checked={checkoutData.payment_method === 'paypal'}
                                    onChange={(e) => setCheckoutData({...checkoutData, payment_method: e.target.value})}
                                />
                                <label htmlFor="paypal">PayPal</label>
                            </div>
                        </div>

                        {checkoutData.payment_method === 'credit_card' && (
                            <div className="card-details">
                                <div className="form-row">
                                    <div className="form-group">
                                        <label>Card Number</label>
                                        <input
                                            type="text"
                                            value={checkoutData.card_number}
                                            onChange={(e) => setCheckoutData({...checkoutData, card_number: e.target.value})}
                                            placeholder="1234 5678 9012 3456"
                                            maxLength="19"
                                        />
                                    </div>
                                </div>
                                <div className="form-row">
                                    <div className="form-group">
                                        <label>Cardholder Name</label>
                                        <input
                                            type="text"
                                            value={checkoutData.card_name}
                                            onChange={(e) => setCheckoutData({...checkoutData, card_name: e.target.value})}
                                            placeholder="John Doe"
                                        />
                                    </div>
                                </div>
                                <div className="form-row">
                                    <div className="form-group">
                                        <label>Expiry Date</label>
                                        <input
                                            type="text"
                                            value={checkoutData.card_expiry}
                                            onChange={(e) => setCheckoutData({...checkoutData, card_expiry: e.target.value})}
                                            placeholder="MM/YY"
                                            maxLength="5"
                                        />
                                    </div>
                                    <div className="form-group">
                                        <label>CVC</label>
                                        <input
                                            type="text"
                                            value={checkoutData.card_cvc}
                                            onChange={(e) => setCheckoutData({...checkoutData, card_cvc: e.target.value})}
                                            placeholder="123"
                                            maxLength="4"
                                        />
                                    </div>
                                </div>
                            </div>
                        )}

                        {checkoutData.payment_method === 'paypal' && (
                            <div className="paypal-info">
                                <p>You will be redirected to PayPal to complete your payment.</p>
                                <div className="paypal-logo">PayPal</div>
                            </div>
                        )}

                        <div className="order-summary-preview">
                            <h3>Order Summary</h3>
                            {summary && (
                                <div className="summary-details">
                                    <div className="summary-row">
                                        <span>Subtotal</span>
                                        <span>${summary.subtotal.toFixed(2)}</span>
                                    </div>
                                    <div className="summary-row">
                                        <span>Shipping</span>
                                        <span>${summary.shipping.toFixed(2)}</span>
                                    </div>
                                    <div className="summary-row">
                                        <span>Tax</span>
                                        <span>${summary.tax.toFixed(2)}</span>
                                    </div>
                                    <div className="summary-row total">
                                        <span>Total</span>
                                        <span>${summary.total.toFixed(2)}</span>
                                    </div>
                                </div>
                            )}
                        </div>

                        <div className="checkout-actions">
                            <button className="btn btn-secondary" onClick={() => setCheckoutStep('shipping')}>
                                Back to Shipping
                            </button>
                            <button 
                                className="btn btn-primary" 
                                onClick={handlePaymentSubmit}
                                disabled={processing}
                            >
                                {processing ? 'Processing...' : `Pay $${summary?.total.toFixed(2)}`}
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    // Default cart view
    return (
        <div className="cart-container">
            <h1 className="page-title">Your Shopping Cart</h1>
            
            {cart.length === 0 ? (
                <div className="empty-cart">
                    <div className="empty-icon">🛒</div>
                    <h2>Your cart is empty</h2>
                    <p>Add some awesome gym gear to get started!</p>
                    <button className="btn btn-primary" onClick={continueShopping}>
                        Continue Shopping
                    </button>
                </div>
            ) : (
                <div className="cart-content">
                    <div className="cart-items">
                        <div className="cart-header">
                            <h2>Items ({summary?.itemCount || 0})</h2>
                            <button 
                                className="btn btn-secondary btn-sm"
                                onClick={clearCart}
                            >
                                Clear Cart
                            </button>
                        </div>
                        
                        {cart.map((item) => (
                            <div key={item.id} className="cart-item">
                                <div className="item-image">
                                    <div className="image-placeholder">
                                        {getCategoryIcon(item.category)}
                                    </div>
                                </div>
                                
                                <div className="item-details">
                                    <h3>{item.name}</h3>
                                    <p className="item-category">{item.category}</p>
                                    <p className="item-description">{item.description}</p>
                                    
                                    <div className="item-price">${parseFloat(item.price || 0).toFixed(2)}</div>
                                </div>
                                
                                <div className="item-quantity">
                                    <div className="quantity-controls">
                                        <button 
                                            className="qty-btn"
                                            onClick={() => updateQuantity(item.id, item.quantity - 1)}
                                            disabled={item.quantity <= 1}
                                        >
                                            -
                                        </button>
                                        <input
                                            type="number"
                                            value={item.quantity}
                                            onChange={(e) => {
                                                const newQty = parseInt(e.target.value);
                                                if (!isNaN(newQty)) {
                                                    updateQuantity(item.id, newQty);
                                                }
                                            }}
                                            min="1"
                                            className="qty-input"
                                        />
                                        <button 
                                            className="qty-btn"
                                            onClick={() => updateQuantity(item.id, item.quantity + 1)}
                                        >
                                            +
                                        </button>
                                    </div>
                                    <button 
                                        className="remove-item"
                                        onClick={() => removeItem(item.id)}
                                    >
                                        Remove
                                    </button>
                                </div>
                                
                                <div className="item-total">
                                    <div className="total-amount">
    ${(parseFloat(item.price || 0) * parseInt(item.quantity || 0)).toFixed(2)}
</div>
                                </div>
                            </div>
                        ))}
                    </div>
                    
                    <div className="cart-summary">
                        <h2>Order Summary</h2>
                        
                        {summary && (
                            <>
                                <div className="summary-row">
                                    <span>Subtotal</span>
                                    <span>${summary.subtotal.toFixed(2)}</span>
                                </div>
                                <div className="summary-row">
                                    <span>Shipping</span>
                                    <span>
                                        {summary.shipping === 0 ? 'FREE' : `$${summary.shipping.toFixed(2)}`}
                                        {summary.subtotal < 100 && (
                                            <small style={{display: 'block', color: '#aaa'}}>
                                                Free shipping on orders over $100
                                            </small>
                                        )}
                                    </span>
                                </div>
                                <div className="summary-row">
                                    <span>Tax (8%)</span>
                                    <span>${summary.tax.toFixed(2)}</span>
                                </div>
                                <div className="summary-row total">
                                    <span>Total</span>
                                    <span className="total-amount">${summary.total.toFixed(2)}</span>
                                </div>
                                
                                <div className="discount-code">
                                    <input type="text" placeholder="Enter discount code" />
                                    <button className="btn btn-secondary">Apply</button>
                                </div>
                                
                                <button 
                                    className="btn btn-primary checkout-btn"
                                    onClick={handleCheckout}
                                >
                                    Proceed to Checkout
                                </button>
                                
                                {!user && (
                                    <div className="login-prompt">
                                        <p>
                                            <Link to="/login" style={{color: 'var(--primary)'}}>
                                                Login
                                            </Link> for faster checkout and order tracking
                                        </p>
                                    </div>
                                )}
                                
                                <div className="continue-shopping">
                                    <Link to="/shop">
                                        ← Continue Shopping
                                    </Link>
                                </div>
                            </>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default CartPage;