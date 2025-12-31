import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiService } from '../services/api';

const Navbar = () => {
    const [cartCount, setCartCount] = useState(0);
    const user = apiService.getCurrentUser();
    const navigate = useNavigate();

    useEffect(() => {
        loadCartCount();
    }, []);

    const loadCartCount = async () => {
        const sessionId = localStorage.getItem('session_id');
        const result = await apiService.getCart(sessionId);
        if (result.success) {
            setCartCount(result.summary?.itemCount || 0);
        }
    };

    const handleLogout = () => {
        apiService.logout();
        navigate('/');
        window.location.reload();
    };

    return (
        <nav className="navbar">
            <div className="nav-logo">POWERLIFT</div>
            <div className="nav-links">
                <Link to="/" className="nav-link">Home</Link>
                <Link to="/shop" className="nav-link">Shop</Link>
                <Link to="/progress" className="nav-link">Progress</Link>
                <Link to="/cart" className="nav-link">
                    Cart {cartCount > 0 && <span className="cart-badge">{cartCount}</span>}
                </Link>
                
                {user ? (
                    <>
                        <span className="nav-link" style={{ color: 'var(--primary)' }}>
                            👋 {user.username}
                        </span>
                        <button className="btn btn-secondary" onClick={handleLogout}>
                            Logout
                        </button>
                    </>
                ) : (
                    <>
                        <Link to="/login" className="nav-link">Login</Link>
                        <Link to="/signup" className="btn btn-primary">Sign Up</Link>
                    </>
                )}
            </div>
        </nav>
    );
};

export default Navbar;