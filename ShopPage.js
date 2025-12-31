import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { apiService } from '../services/api';
import './ShopPage.css';

const ShopPage = () => {
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [cartCount, setCartCount] = useState(0);
    const [categories, setCategories] = useState(['All', 'Accessories', 'Supplements', 'Equipment', 'Bags', 'Footwear', 'Recovery']);
    const [selectedCategory, setSelectedCategory] = useState('All');
    const [sortBy, setSortBy] = useState('newest');
    const [addingToCart, setAddingToCart] = useState({});
    const [searchTerm, setSearchTerm] = useState('');

    useEffect(() => {
        loadProducts();
        loadCartCount();
    }, []);

    const loadProducts = async () => {
        setLoading(true);
        const result = await apiService.getProducts();
        
        if (result.success) {
            setProducts(result.products || []);
        } else {
            console.log('API failed, using mock products');
            setProducts(getMockProducts());
        }
        setLoading(false);
    };

   const loadCartCount = async () => {
    try {
        const result = await apiService.getCart();
        
        if (result.success) {
            setCartCount(result.summary?.itemCount || 0);
        } else {
            // Fallback to calculating from local storage
            const cartStr = localStorage.getItem('local_cart');
            if (cartStr) {
                const cart = JSON.parse(cartStr);
                const count = cart.reduce((sum, item) => sum + (item.quantity || 0), 0);
                setCartCount(count);
            } else {
                setCartCount(0);
            }
        }
    } catch (error) {
        console.error('Error loading cart count:', error);
        // Fallback to local storage
        const cartStr = localStorage.getItem('local_cart');
        if (cartStr) {
            const cart = JSON.parse(cartStr);
            const count = cart.reduce((sum, item) => sum + (item.quantity || 0), 0);
            setCartCount(count);
        } else {
            setCartCount(0);
        }
    }
};

    const getMockProducts = () => {
        return [
            { 
                id: 1, 
                name: 'PowerLift Pro Gloves', 
                description: 'Premium weightlifting gloves with wrist support. Perfect for heavy lifting sessions.', 
                price: 34.99, 
                category: 'Accessories', 
                created_at: new Date().toISOString(),
                rating: 4.5,
                reviews: 128
            },
            { 
                id: 2, 
                name: 'Protein Shaker Bottle', 
                description: '24oz leak-proof shaker bottle with mixer ball. Easy to clean.', 
                price: 14.99, 
                category: 'Supplements', 
                created_at: new Date().toISOString(),
                rating: 4.8,
                reviews: 89
            },
            { 
                id: 3, 
                name: 'Premium Gym Bag', 
                description: 'Large capacity gym bag with separate compartments for shoes and clothes.', 
                price: 49.99, 
                category: 'Bags', 
                created_at: new Date().toISOString(),
                rating: 4.7,
                reviews: 156
            },
            { 
                id: 4, 
                name: 'Resistance Bands Set', 
                description: '5-piece set for full-body workouts. Includes storage bag.', 
                price: 29.99, 
                category: 'Equipment', 
                created_at: new Date().toISOString(),
                rating: 4.6,
                reviews: 203
            },
            { 
                id: 5, 
                name: 'Lifting Belt', 
                description: 'Professional leather lifting belt for maximum support and safety.', 
                price: 59.99, 
                category: 'Accessories', 
                created_at: new Date().toISOString(),
                rating: 4.9,
                reviews: 67
            },
            { 
                id: 6, 
                name: 'Pre-Workout Supplement', 
                description: 'High-energy pre-workout formula for intense training sessions.', 
                price: 39.99, 
                category: 'Supplements', 
                created_at: new Date().toISOString(),
                rating: 4.4,
                reviews: 312
            },
            { 
                id: 7, 
                name: 'Weightlifting Shoes', 
                description: 'Stable platform for heavy lifts with adjustable straps.', 
                price: 89.99, 
                category: 'Footwear', 
                created_at: new Date().toISOString(),
                rating: 4.8,
                reviews: 94
            },
            { 
                id: 8, 
                name: 'Foam Roller', 
                description: 'Recovery tool for muscle therapy and post-workout recovery.', 
                price: 24.99, 
                category: 'Recovery', 
                created_at: new Date().toISOString(),
                rating: 4.5,
                reviews: 178
            },
            { 
                id: 9, 
                name: 'Lifting Straps', 
                description: 'Premium leather lifting straps for heavy pulls and deadlifts.', 
                price: 19.99, 
                category: 'Accessories', 
                created_at: new Date().toISOString(),
                rating: 4.7,
                reviews: 142
            },
            { 
                id: 10, 
                name: 'Mass Gainer Protein', 
                description: 'High-calorie protein for muscle growth and weight gain.', 
                price: 44.99, 
                category: 'Supplements', 
                created_at: new Date().toISOString(),
                rating: 4.3,
                reviews: 89
            },
            { 
                id: 11, 
                name: 'Kettlebell Set', 
                description: '3-piece adjustable kettlebell set for versatile workouts.', 
                price: 79.99, 
                category: 'Equipment', 
                created_at: new Date().toISOString(),
                rating: 4.6,
                reviews: 56
            },
            { 
                id: 12, 
                name: 'Gym Towel Set', 
                description: 'Premium microfiber gym towels (3 pack) for sweat absorption.', 
                price: 24.99, 
                category: 'Accessories', 
                created_at: new Date().toISOString(),
                rating: 4.4,
                reviews: 231
            }
        ];
    };

   const addToCart = async (product, quantity = 1) => {
    console.log('Adding to cart:', product.name);
    
    setAddingToCart(prev => ({ ...prev, [product.id]: true }));
    
    try {
        // Save product to local storage for fallback
        const savedProducts = JSON.parse(localStorage.getItem('powerlift_products') || '[]');
        if (!savedProducts.find(p => p.id === product.id)) {
            savedProducts.push(product);
            localStorage.setItem('powerlift_products', JSON.stringify(savedProducts));
        }
        
        // Try API first
        let result = await apiService.addToCart(product.id, quantity);
        
        if (!result.success) {
            console.log('API failed, using local storage fallback');
            // Use local storage directly as fallback
            const cartStr = localStorage.getItem('local_cart') || '[]';
            const cart = JSON.parse(cartStr);
            
            const existingIndex = cart.findIndex(item => item.product_id === product.id);
            
            if (existingIndex > -1) {
                cart[existingIndex].quantity = (cart[existingIndex].quantity || 0) + quantity;
            } else {
                cart.push({
                    id: Date.now(),
                    product_id: product.id,
                    quantity: quantity,
                    added_at: new Date().toISOString()
                });
            }
            
            localStorage.setItem('local_cart', JSON.stringify(cart));
            
            // Calculate new count
            const newCount = cart.reduce((sum, item) => sum + (item.quantity || 0), 0);
            setCartCount(newCount);
            
            result = { success: true, message: 'Added to cart (offline mode)' };
        }
        
        if (result.success) {
            // Update cart count by fetching fresh data
            await loadCartCount();
            
            // Show success notification
            showNotification(`${product.name} added to cart!`);
        } else {
            alert(`Failed to add to cart: ${result.message}`);
        }
    } catch (error) {
        console.error('Error adding to cart:', error);
        alert('Failed to add to cart. Please try again.');
    } finally {
        setAddingToCart(prev => ({ ...prev, [product.id]: false }));
    }
};
    const showNotification = (message) => {
        // Remove any existing notifications
        const existingNotifications = document.querySelectorAll('.cart-notification');
        existingNotifications.forEach(notification => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        });
        
        const notification = document.createElement('div');
        notification.className = 'cart-notification';
        notification.style.cssText = `
            position: fixed;
            top: 100px;
            right: 20px;
            background: linear-gradient(45deg, #ff6b35, #ff9e00);
            color: white;
            padding: 15px 20px;
            border-radius: 6px;
            box-shadow: 0 5px 15px rgba(0,0,0,0.3);
            z-index: 1000;
            animation: slideIn 0.3s ease;
            max-width: 300px;
            font-weight: 600;
            display: flex;
            align-items: center;
            gap: 10px;
        `;
        
        notification.innerHTML = `
            <span style="font-size: 1.2rem;">✓</span>
            <span>${message}</span>
        `;
        
        document.body.appendChild(notification);
        
        // Add animation style if not exists
        if (!document.getElementById('notification-styles')) {
            const style = document.createElement('style');
            style.id = 'notification-styles';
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
        }
        
        setTimeout(() => {
            notification.style.animation = 'slideOut 0.3s ease forwards';
            setTimeout(() => {
                if (notification.parentNode) {
                    document.body.removeChild(notification);
                }
            }, 300);
        }, 3000);
    };

    const filteredProducts = () => {
        let filtered = [...products];
        
        // Filter by category
        if (selectedCategory !== 'All') {
            filtered = filtered.filter(product => product.category === selectedCategory);
        }
        
        // Filter by search term
        if (searchTerm.trim() !== '') {
            const term = searchTerm.toLowerCase();
            filtered = filtered.filter(product => 
                product.name.toLowerCase().includes(term) ||
                product.description.toLowerCase().includes(term) ||
                product.category.toLowerCase().includes(term)
            );
        }
        
        // Sort products
        switch(sortBy) {
            case 'price-low':
                filtered.sort((a, b) => a.price - b.price);
                break;
            case 'price-high':
                filtered.sort((a, b) => b.price - a.price);
                break;
            case 'name':
                filtered.sort((a, b) => a.name.localeCompare(b.name));
                break;
            case 'rating':
                filtered.sort((a, b) => (b.rating || 0) - (a.rating || 0));
                break;
            case 'newest':
                filtered.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
                break;
            default:
                break;
        }
        
        return filtered;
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

    const renderStars = (rating) => {
        const stars = [];
        const fullStars = Math.floor(rating);
        const hasHalfStar = rating % 1 >= 0.5;
        
        for (let i = 1; i <= 5; i++) {
            if (i <= fullStars) {
                stars.push(<span key={i} className="star full">★</span>);
            } else if (i === fullStars + 1 && hasHalfStar) {
                stars.push(<span key={i} className="star half">★</span>);
            } else {
                stars.push(<span key={i} className="star empty">☆</span>);
            }
        }
        return stars;
    };

    const formatPrice = (price) => {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: 'USD',
            minimumFractionDigits: 2
        }).format(price);
    };

    const clearFilters = () => {
        setSelectedCategory('All');
        setSortBy('newest');
        setSearchTerm('');
    };

    return (
        <div className="shop-page">
            {/* Header Section */}
            <div className="shop-header">
                <h1 className="page-title">GYM GEAR & SUPPLEMENTS</h1>
                <p className="shop-subtitle">Premium equipment and supplements for serious athletes</p>
                
                <div className="shop-actions">
                    <Link to="/cart" className="cart-link">
                        <span className="cart-icon">🛒</span>
                        <span className="cart-text">View Cart</span>
                        {cartCount > 0 && (
                            <span className="cart-count">{cartCount}</span>
                        )}
                    </Link>
                </div>
            </div>

            {/* Search Bar */}
            <div className="search-container">
                <div className="search-box">
                    <input
                        type="text"
                        placeholder="Search products..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="search-input"
                    />
                    <button className="search-btn">
                        🔍
                    </button>
                </div>
                <button className="clear-filters-btn" onClick={clearFilters}>
                    Clear Filters
                </button>
            </div>

            {/* Filters Section */}
            <div className="shop-filters">
                <div className="filter-group">
                    <h3 className="filter-title">Categories</h3>
                    <div className="category-filters">
                        {categories.map(category => (
                            <button
                                key={category}
                                className={`category-filter ${selectedCategory === category ? 'active' : ''}`}
                                onClick={() => setSelectedCategory(category)}
                            >
                                <span className="category-icon">{getCategoryIcon(category)}</span>
                                <span className="category-name">{category}</span>
                            </button>
                        ))}
                    </div>
                </div>
                
                <div className="filter-group">
                    <h3 className="filter-title">Sort By</h3>
                    <div className="sort-options">
                        <select 
                            value={sortBy} 
                            onChange={(e) => setSortBy(e.target.value)}
                            className="sort-select"
                        >
                            <option value="newest">Newest First</option>
                            <option value="price-low">Price: Low to High</option>
                            <option value="price-high">Price: High to Low</option>
                            <option value="name">Name: A to Z</option>
                            <option value="rating">Highest Rated</option>
                        </select>
                    </div>
                </div>
            </div>

            {/* Products Count */}
            <div className="products-info">
                <span className="products-count">
                    Showing {filteredProducts().length} of {products.length} products
                </span>
                {searchTerm && (
                    <span className="search-term">
                        Search: "{searchTerm}"
                    </span>
                )}
            </div>

            {/* Products Grid */}
            {loading ? (
                <div className="loading-products">
                    <div className="spinner"></div>
                    <p>Loading products...</p>
                </div>
            ) : (
                <>
                    {filteredProducts().length === 0 ? (
                        <div className="no-products">
                            <div className="no-products-icon">😕</div>
                            <h3>No products found</h3>
                            <p>Try selecting a different category or search term</p>
                            <button 
                                className="btn btn-secondary"
                                onClick={clearFilters}
                            >
                                View All Products
                            </button>
                        </div>
                    ) : (
                        <div className="products-grid">
                            {filteredProducts().map((product) => (
                                <div key={product.id} className="product-card">
                                    <div className="product-image">
                                        <div className="product-badge">
                                            {product.category}
                                        </div>
                                        <div className="image-icon">
                                            {getCategoryIcon(product.category)}
                                        </div>
                                        <div className="product-overlay">
                                            <button 
                                                className="quick-view-btn"
                                                onClick={() => alert(`Quick view for ${product.name}\n\n${product.description}`)}
                                            >
                                                👁️ Quick View
                                            </button>
                                        </div>
                                    </div>
                                    
                                    <div className="product-info">
                                        <div className="product-header">
                                            <h3 className="product-name">{product.name}</h3>
                                            <div className="product-price">
                                                {formatPrice(product.price)}
                                            </div>
                                        </div>
                                        
                                        <p className="product-description">
                                            {product.description}
                                        </p>
                                        
                                        <div className="product-rating">
                                            <div className="stars">
                                                {renderStars(product.rating || 4.5)}
                                            </div>
                                            <span className="rating-count">
                                                ({product.reviews || Math.floor(Math.random() * 200) + 50})
                                            </span>
                                        </div>
                                        
                                        <button 
                                            className={`btn btn-primary add-to-cart-btn ${addingToCart[product.id] ? 'loading' : ''}`}
                                            onClick={() => addToCart(product)}
                                            disabled={addingToCart[product.id]}
                                        >
                                            {addingToCart[product.id] ? (
                                                <>
                                                    <span className="spinner-small"></span>
                                                    Adding...
                                                </>
                                            ) : (
                                                <>
                                                    <span className="cart-icon">🛒</span>
                                                    Add to Cart
                                                </>
                                            )}
                                        </button>
                                        
                                        <div className="product-actions">
                                            <button 
                                                className="wishlist-btn"
                                                onClick={() => alert(`${product.name} added to wishlist!`)}
                                                title="Add to wishlist"
                                            >
                                                ♡ Wishlist
                                            </button>
                                            <button 
                                                className="compare-btn"
                                                onClick={() => alert(`${product.name} added to compare!`)}
                                                title="Add to compare"
                                            >
                                                ⚖️ Compare
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </>
            )}

            {/* Promotional Banner */}
            <div className="promo-banner">
                <div className="promo-content">
                    <div className="promo-icon">🚚</div>
                    <h3>FREE SHIPPING</h3>
                    <p>On all orders over $100</p>
                </div>
                <div className="promo-content">
                    <div className="promo-icon">💰</div>
                    <h3>30-DAY RETURNS</h3>
                    <p>Hassle-free returns</p>
                </div>
                <div className="promo-content">
                    <div className="promo-icon">⭐</div>
                    <h3>PREMIUM QUALITY</h3>
                    <p>Trusted by athletes worldwide</p>
                </div>
            </div>

            {/* Featured Categories */}
            <div className="featured-categories">
                <h2 className="section-title">Shop By Category</h2>
                <div className="categories-grid">
                    {categories.filter(cat => cat !== 'All').map(category => (
                        <div 
                            key={category} 
                            className="category-card"
                            onClick={() => setSelectedCategory(category)}
                        >
                            <div className="category-image">
                                {getCategoryIcon(category)}
                            </div>
                            <h3>{category}</h3>
                            <p>Shop Now →</p>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default ShopPage;