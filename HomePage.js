import React from 'react';
import { Link } from 'react-router-dom';

const HomePage = () => {
  return (
    <>
      <section className="hero">
        <div className="hero-content">
          <h1>UNLEASH YOUR POWER</h1>
          <p>Transform your body, strengthen your mind, and join a community of elite athletes at PowerLift Gym.</p>
          <div className="hero-buttons">
            <Link to="/signup" className="btn btn-primary">Start Your Journey</Link>
            <Link to="/shop" className="btn btn-secondary">Shop Gear</Link>
          </div>
        </div>
      </section>

      <section className="features">
        <h2 className="section-title">WHY POWERLIFT</h2>
        <div className="features-grid">
          <div className="feature-card">
            <div className="feature-icon">🏋️</div>
            <h3>World-Class Equipment</h3>
            <p>State-of-the-art powerlifting and strength training equipment from top brands.</p>
          </div>
          <div className="feature-card">
            <div className="feature-icon">👥</div>
            <h3>Expert Coaching</h3>
            <p>Certified trainers with competition experience to guide your progress.</p>
          </div>
          <div className="feature-card">
            <div className="feature-icon">📊</div>
            <h3>Progress Tracking</h3>
            <p>Advanced tools to monitor and optimize your strength gains over time.</p>
          </div>
        </div>
      </section>

      <footer className="footer">
        <div className="footer-content">
          <h2>POWERLIFT GYM</h2>
          <p>123 Strength Street • Power City • PC 10101</p>
          <div className="social-links">
            <a href="#" className="social-link">📘</a>
            <a href="#" className="social-link">📷</a>
            <a href="#" className="social-link">🐦</a>
            <a href="#" className="social-link">📹</a>
          </div>
          <p>&copy; 2024 PowerLift Gym. All rights reserved.</p>
        </div>
      </footer>
    </>
  );
};

export default HomePage;