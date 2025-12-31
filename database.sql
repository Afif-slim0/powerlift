CREATE DATABASE powerlift_gym;

USE powerlift_gym;

CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL,
    email VARCHAR(100) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE workouts (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT,
    workout_date DATE,
    exercise_type VARCHAR(100),
    weight DECIMAL(10,2),
    reps INT,
    sets INT,
    FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE TABLE products (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100),
    description TEXT,
    price DECIMAL(10,2),
    category VARCHAR(50),
    image_url VARCHAR(255)
);

INSERT INTO products (name, description, price, category, image_url) VALUES
('PowerLift Pro Gloves', 'Premium weightlifting gloves with wrist support', 34.99, 'Accessories', 'gloves.jpg'),
('Protein Shaker Bottle', '24oz leak-proof shaker bottle', 14.99, 'Supplements', 'shaker.jpg'),
('Premium Gym Bag', 'Large capacity gym bag with separate compartments', 49.99, 'Bags', 'bag.jpg'),
('Resistance Bands Set', '5-piece set for full-body workouts', 29.99, 'Equipment', 'bands.jpg');