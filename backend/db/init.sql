-- AasaMedChem Database Initialization Script
-- Set up roles, products, quotations, orders, and associated items.

-- Drop tables if they exist (in reverse order of dependencies)
DROP TABLE IF EXISTS order_items CASCADE;
DROP TABLE IF EXISTS orders CASCADE;
DROP TABLE IF EXISTS quotation_items CASCADE;
DROP TABLE IF EXISTS quotations CASCADE;
DROP TABLE IF EXISTS products CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- 1. Users Table
CREATE TABLE users (
    id BIGSERIAL PRIMARY KEY,
    username VARCHAR(100) NOT NULL UNIQUE,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL CHECK (role IN ('ADMIN', 'SELLER', 'BUYER')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 2. Products Table
CREATE TABLE products (
    id BIGSERIAL PRIMARY KEY,
    sku VARCHAR(100) NOT NULL UNIQUE,
    name VARCHAR(255) NOT NULL,
    cas_number VARCHAR(50) NOT NULL,
    description TEXT,
    category VARCHAR(100) NOT NULL,
    dimension_type VARCHAR(20) NOT NULL CHECK (dimension_type IN ('weight', 'volume', 'count')),
    base_unit VARCHAR(10) NOT NULL CHECK (base_unit IN ('g', 'mL', 'item')),
    price_per_base_unit NUMERIC(30,10) NOT NULL CHECK (price_per_base_unit >= 0),
    inventory_quantity NUMERIC(30,10) NOT NULL DEFAULT 0 CHECK (inventory_quantity >= 0),
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'OUT_OF_STOCK', 'DISCONTINUED')),
    seller_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Indexing for fast search and filters
CREATE INDEX idx_products_name ON products (name);
CREATE INDEX idx_products_sku ON products (sku);
CREATE INDEX idx_products_cas_number ON products (cas_number);
CREATE INDEX idx_products_category ON products (category);
CREATE INDEX idx_products_dimension_type ON products (dimension_type);
CREATE INDEX idx_products_seller_id ON products (seller_id);

-- 3. Quotations Table
CREATE TABLE quotations (
    id BIGSERIAL PRIMARY KEY,
    buyer_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    total_price NUMERIC(30,10) NOT NULL DEFAULT 0 CHECK (total_price >= 0),
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED')),
    remarks TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Indexing for fast retrieval of buyer quotations
CREATE INDEX idx_quotations_buyer_id ON quotations (buyer_id);
CREATE INDEX idx_quotations_status ON quotations (status);

-- 4. Quotation Items Table
CREATE TABLE quotation_items (
    id BIGSERIAL PRIMARY KEY,
    quotation_id BIGINT NOT NULL REFERENCES quotations(id) ON DELETE CASCADE,
    product_id BIGINT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    requested_quantity NUMERIC(30,10) NOT NULL CHECK (requested_quantity > 0),
    requested_unit VARCHAR(10) NOT NULL, -- 'g', 'kg', 'mL', 'L', 'item'
    base_quantity NUMERIC(30,10) NOT NULL CHECK (base_quantity > 0),
    price_per_base_unit NUMERIC(30,10) NOT NULL CHECK (price_per_base_unit >= 0),
    calculated_item_price NUMERIC(30,10) NOT NULL CHECK (calculated_item_price >= 0),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Indexing for items
CREATE INDEX idx_quotation_items_quotation_id ON quotation_items (quotation_id);

-- 5. Orders Table
CREATE TABLE orders (
    id BIGSERIAL PRIMARY KEY,
    buyer_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    quotation_id BIGINT REFERENCES quotations(id) ON DELETE SET NULL,
    total_price NUMERIC(30,10) NOT NULL DEFAULT 0 CHECK (total_price >= 0),
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED')),
    remarks TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Indexing for orders
CREATE INDEX idx_orders_buyer_id ON orders (buyer_id);
CREATE INDEX idx_orders_status ON orders (status);

-- 6. Order Items Table
CREATE TABLE order_items (
    id BIGSERIAL PRIMARY KEY,
    order_id BIGINT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    product_id BIGINT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    quantity_in_base_unit NUMERIC(30,10) NOT NULL CHECK (quantity_in_base_unit > 0),
    unit_at_order VARCHAR(10) NOT NULL,
    price_per_base_unit_at_order NUMERIC(30,10) NOT NULL CHECK (price_per_base_unit_at_order >= 0),
    calculated_item_price NUMERIC(30,10) NOT NULL CHECK (calculated_item_price >= 0),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Indexing for order items
CREATE INDEX idx_order_items_order_id ON order_items (order_id);


-- ==========================================
-- SEED DATA (Default password is 'password123' for all)
-- ==========================================

-- Insert Users
-- Roles: ADMIN, SELLER, BUYER
-- bcrypt hash of 'password123' is '$2a$10$M9y/VwM6h6P9v16R9H0sO.pEskzD6Wep1wZt4o1G7wH/6lKjXb1Xy'
INSERT INTO users (username, email, password_hash, role) VALUES
('admin', 'admin@aasamedchem.com', '$2a$10$Tcykat6Xdua9CQJ.fk9DqOK9ZouvxllZqYrdwlyFTizZ.Zu7wGCGG', 'ADMIN'),
('alpha_seller', 'seller@alpha.com', '$2a$10$Tcykat6Xdua9CQJ.fk9DqOK9ZouvxllZqYrdwlyFTizZ.Zu7wGCGG', 'SELLER'),
('merck_seller', 'seller@merck.com', '$2a$10$Tcykat6Xdua9CQJ.fk9DqOK9ZouvxllZqYrdwlyFTizZ.Zu7wGCGG', 'SELLER'),
('apex_pharma_buyer', 'buyer@apex.com', '$2a$10$Tcykat6Xdua9CQJ.fk9DqOK9ZouvxllZqYrdwlyFTizZ.Zu7wGCGG', 'BUYER'),
('medlife_buyer', 'buyer@medlife.com', '$2a$10$Tcykat6Xdua9CQJ.fk9DqOK9ZouvxllZqYrdwlyFTizZ.Zu7wGCGG', 'BUYER');

-- Insert Products
-- Base Units: 'g' (weight), 'mL' (volume), 'item' (count)
-- High Precision Price: e.g., 0.0500000000 per g (50.00 per kg)
INSERT INTO products (sku, name, cas_number, description, category, dimension_type, base_unit, price_per_base_unit, inventory_quantity, seller_id) VALUES
('PH-ACE-001', 'Acetaminophen (Paracetamol) USP Powder', '103-90-2', 'High purity Acetaminophen USP grade powder for tableting.', 'API', 'weight', 'g', 0.0250000000, 1500000.0000000000, 2), -- 1,500,000 g (1,500 kg)
('PH-IPA-002', 'Isopropyl Alcohol 99.9% Tech Grade', '67-63-0', 'High-purity organic solvent suitable for pharmaceutical cleaning and manufacturing.', 'Solvent', 'volume', 'mL', 0.0035000000, 5000000.0000000000, 2), -- 5,000,000 mL (5,000 L)
('PH-GEL-003', 'Sterile Empty Gelatin Capsules Size 00', '9000-70-8', 'Bovine-derived pharmaceutical grade gelatin capsules.', 'Excipient', 'count', 'item', 0.0125000000, 200000.0000000000, 2), -- 200,000 items
('PH-AMO-004', 'Amoxicillin Trihydrate USP Compacted', '61336-70-7', 'Semi-synthetic antibiotic powder for oral suspension or capsule filling.', 'API', 'weight', 'g', 0.0980000000, 50000.0000000000, 3), -- 50,000 g (50 kg)
('PH-ETH-005', 'Ethanol 96% Extra Pure', '64-17-5', 'Suitable for extract preparation and analytical applications.', 'Solvent', 'volume', 'mL', 0.0062000000, 1200000.0000000000, 3), -- 1,200,000 mL (1,200 L)
('PH-LAC-006', 'Lactose Monohydrate Fine Powder', '63-42-3', 'Standard pharmaceutical excipient used as a binder/filler.', 'Excipient', 'weight', 'g', 0.0045000000, 2500000.0000000000, 3); -- 2,500,000 g (2,500 kg)

-- Insert sample Quotations
-- Quotation 1: PENDING
INSERT INTO quotations (buyer_id, total_price, status, remarks) VALUES
(4, 525.0000000000, 'PENDING', 'Request for 10 kg Acetaminophen USP and 10,000 Empty Gelatin Capsules.');

-- Quotation 1 items
INSERT INTO quotation_items (quotation_id, product_id, requested_quantity, requested_unit, base_quantity, price_per_base_unit, calculated_item_price) VALUES
(1, 1, 10.0000000000, 'kg', 10000.0000000000, 0.0250000000, 250.0000000000), -- 10 kg = 10000 g * 0.025 = 250.00
(1, 3, 10000.0000000000, 'item', 10000.0000000000, 0.0125000000, 125.0000000000), -- 10k items * 0.0125 = 125.00
(1, 5, 25.0000000000, 'L', 25000.0000000000, 0.0062000000, 150.0000000000); -- 25 L = 25000 mL * 0.0062 = 154.00, total_price should be updated to sum of these: 250 + 125 + 155 = 530.00

-- Fix quotation total price
UPDATE quotations SET total_price = 530.0000000000 WHERE id = 1;

-- Quotation 2: APPROVED
INSERT INTO quotations (buyer_id, total_price, status, remarks) VALUES
(5, 780.0000000000, 'APPROVED', 'Urgent requirement for Amoxicillin.');

-- Quotation 2 items
INSERT INTO quotation_items (quotation_id, product_id, requested_quantity, requested_unit, base_quantity, price_per_base_unit, calculated_item_price) VALUES
(2, 4, 5.0000000000, 'kg', 5000.0000000000, 0.0980000000, 490.0000000000), -- 5 kg = 5000 g * 0.098 = 490.00
(2, 5, 50.0000000000, 'L', 50000.0000000000, 0.0062000000, 310.0000000000); -- 50 L = 50000 mL * 0.0062 = 310.00, total_price = 490 + 310 = 800.00

UPDATE quotations SET total_price = 800.0000000000 WHERE id = 2;

-- Insert sample Orders
-- Order 1: PROCESSING (Linked to approved Quotation 2)
INSERT INTO orders (buyer_id, quotation_id, total_price, status, remarks) VALUES
(5, 2, 800.0000000000, 'PROCESSING', 'Order processed from approved Quotation #2');

INSERT INTO order_items (order_id, product_id, quantity_in_base_unit, unit_at_order, price_per_base_unit_at_order, calculated_item_price) VALUES
(1, 4, 5000.0000000000, 'kg', 0.0980000000, 490.0000000000),
(1, 5, 50000.0000000000, 'L', 0.0062000000, 310.0000000000);
