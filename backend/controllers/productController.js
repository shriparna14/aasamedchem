const db = require('../config/db');
const Big = require('big.js');

/**
 * Get all products with search and filters
 * Supports pagination
 */
exports.getAllProducts = async (req, res) => {
  const { search, category, dimension_type, seller_id, page = 1, limit = 10 } = req.query;
  const offset = (page - 1) * limit;

  try {
    let queryText = `
      SELECT p.*, u.username as seller_name 
      FROM products p
      JOIN users u ON p.seller_id = u.id
      WHERE 1=1
    `;
    const queryParams = [];
    let paramCounter = 1;

    // Search by Name, SKU, or CAS Number
    if (search) {
      queryText += ` AND (p.name ILIKE $${paramCounter} OR p.sku ILIKE $${paramCounter} OR p.cas_number ILIKE $${paramCounter})`;
      queryParams.push(`%${search}%`);
      paramCounter++;
    }

    // Filter by Category
    if (category) {
      queryText += ` AND p.category = $${paramCounter}`;
      queryParams.push(category);
      paramCounter++;
    }

    // Filter by Dimension Type
    if (dimension_type) {
      queryText += ` AND p.dimension_type = $${paramCounter}`;
      queryParams.push(dimension_type);
      paramCounter++;
    }

    // Filter by Seller
    if (seller_id) {
      queryText += ` AND p.seller_id = $${paramCounter}`;
      queryParams.push(seller_id);
      paramCounter++;
    }

    // Get total count for pagination metadata
    const countQueryText = `SELECT COUNT(*) FROM (${queryText}) AS temp`;
    const countResult = await db.query(countQueryText, queryParams);
    const totalCount = parseInt(countResult.rows[0].count, 10);

    // Apply sorting, limit, and offset
    queryText += ` ORDER BY p.created_at DESC LIMIT $${paramCounter} OFFSET $${paramCounter + 1}`;
    queryParams.push(parseInt(limit, 10), parseInt(offset, 10));

    const result = await db.query(queryText, queryParams);

    return res.json({
      products: result.rows,
      pagination: {
        total: totalCount,
        page: parseInt(page, 10),
        limit: parseInt(limit, 10),
        totalPages: Math.ceil(totalCount / limit)
      }
    });
  } catch (error) {
    console.error('getAllProducts error:', error);
    return res.status(500).json({ message: 'Internal server error fetching products' });
  }
};

/**
 * Get a single product details
 */
exports.getProductById = async (req, res) => {
  const { id } = req.params;

  try {
    const result = await db.query(
      `SELECT p.*, u.username as seller_name 
       FROM products p
       JOIN users u ON p.seller_id = u.id
       WHERE p.id = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Product not found' });
    }

    return res.json({ product: result.rows[0] });
  } catch (error) {
    console.error('getProductById error:', error);
    return res.status(500).json({ message: 'Internal server error fetching product' });
  }
};

/**
 * Create a new product (SELLER or ADMIN only)
 */
exports.createProduct = async (req, res) => {
  const { sku, name, cas_number, description, category, dimension_type, base_unit, price_per_base_unit, inventory_quantity, status } = req.body;

  if (!sku || !name || !cas_number || !category || !dimension_type || !base_unit || price_per_base_unit === undefined || inventory_quantity === undefined) {
    return res.status(400).json({ message: 'Missing required product fields' });
  }

  // Validate dimension type and base unit association
  const allowedUnits = {
    weight: ['g'],
    volume: ['mL'],
    count: ['item']
  };

  if (!allowedUnits[dimension_type]) {
    return res.status(400).json({ message: 'Invalid dimension_type. Must be weight, volume, or count' });
  }

  if (!allowedUnits[dimension_type].includes(base_unit)) {
    return res.status(400).json({ message: `Invalid base_unit for ${dimension_type}. Must be: ${allowedUnits[dimension_type].join(', ')}` });
  }

  try {
    // Check if SKU is unique
    const skuCheck = await db.query('SELECT id FROM products WHERE sku = $1', [sku]);
    if (skuCheck.rows.length > 0) {
      return res.status(400).json({ message: `SKU '${sku}' already exists` });
    }

    // Auto-assign seller_id: Sellers get their own ID; Admin can pass a custom seller_id or defaults to Admin's ID
    let sellerId = req.user.id;
    if (req.user.role === 'ADMIN' && req.body.seller_id) {
      sellerId = req.body.seller_id;
    }

    // Verify prices and quantity using big.js representation (ensures validity)
    const formattedPrice = new Big(price_per_base_unit).toFixed(10);
    const formattedInventory = new Big(inventory_quantity).toFixed(10);

    // Auto update status based on inventory if it is not DISCONTINUED
    let finalStatus = status || 'ACTIVE';
    const inventoryBig = new Big(formattedInventory);
    if (inventoryBig.lte(0) && finalStatus === 'ACTIVE') {
      finalStatus = 'OUT_OF_STOCK';
    } else if (inventoryBig.gt(0) && finalStatus === 'OUT_OF_STOCK') {
      finalStatus = 'ACTIVE';
    }

    const result = await db.query(
      `INSERT INTO products 
       (sku, name, cas_number, description, category, dimension_type, base_unit, price_per_base_unit, inventory_quantity, status, seller_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
       RETURNING *`,
      [sku, name, cas_number, description, category, dimension_type, base_unit, formattedPrice, formattedInventory, finalStatus, sellerId]
    );

    return res.status(201).json({
      message: 'Product created successfully',
      product: result.rows[0]
    });
  } catch (error) {
    console.error('createProduct error:', error);
    return res.status(500).json({ message: 'Internal server error creating product' });
  }
};

/**
 * Edit an existing product (SELLER owner or ADMIN only)
 */
exports.updateProduct = async (req, res) => {
  const { id } = req.params;
  const { sku, name, cas_number, description, category, dimension_type, base_unit, price_per_base_unit, inventory_quantity, status } = req.body;

  try {
    // Fetch product to verify ownership
    const productCheck = await db.query('SELECT * FROM products WHERE id = $1', [id]);
    if (productCheck.rows.length === 0) {
      return res.status(404).json({ message: 'Product not found' });
    }

    const existingProduct = productCheck.rows[0];

    // Authorization: Admin can edit anything. Seller can only edit their own.
    if (req.user.role !== 'ADMIN' && existingProduct.seller_id.toString() !== req.user.id.toString()) {
      return res.status(403).json({ message: 'Forbidden: You cannot modify other seller\'s products' });
    }

    // If SKU is being updated, verify it is unique
    if (sku && sku !== existingProduct.sku) {
      const skuCheck = await db.query('SELECT id FROM products WHERE sku = $1 AND id != $2', [sku, id]);
      if (skuCheck.rows.length > 0) {
        return res.status(400).json({ message: `SKU '${sku}' already exists` });
      }
    }

    // Format inputs if present, else fallback
    const updSku = sku || existingProduct.sku;
    const updName = name || existingProduct.name;
    const updCas = cas_number || existingProduct.cas_number;
    const updDesc = description !== undefined ? description : existingProduct.description;
    const updCat = category || existingProduct.category;
    const updDim = dimension_type || existingProduct.dimension_type;
    const updUnit = base_unit || existingProduct.base_unit;
    
    let updPrice = existingProduct.price_per_base_unit;
    if (price_per_base_unit !== undefined) {
      updPrice = new Big(price_per_base_unit).toFixed(10);
    }

    let updInv = existingProduct.inventory_quantity;
    if (inventory_quantity !== undefined) {
      updInv = new Big(inventory_quantity).toFixed(10);
    }

    // Auto-update status: ACTIVE, OUT_OF_STOCK, or DISCONTINUED
    let updStatus = status || existingProduct.status;
    const inventoryBig = new Big(updInv);
    if (inventoryBig.lte(0) && updStatus === 'ACTIVE') {
      updStatus = 'OUT_OF_STOCK';
    } else if (inventoryBig.gt(0) && updStatus === 'OUT_OF_STOCK') {
      updStatus = 'ACTIVE';
    }

    const result = await db.query(
      `UPDATE products 
       SET sku = $1, name = $2, cas_number = $3, description = $4, category = $5, 
           dimension_type = $6, base_unit = $7, price_per_base_unit = $8, inventory_quantity = $9, status = $10
       WHERE id = $11
       RETURNING *`,
      [updSku, updName, updCas, updDesc, updCat, updDim, updUnit, updPrice, updInv, updStatus, id]
    );

    return res.json({
      message: 'Product updated successfully',
      product: result.rows[0]
    });
  } catch (error) {
    console.error('updateProduct error:', error);
    return res.status(500).json({ message: 'Internal server error updating product' });
  }
};

/**
 * Delete a product (SELLER owner or ADMIN only)
 */
exports.deleteProduct = async (req, res) => {
  const { id } = req.params;

  try {
    // Fetch product to verify ownership
    const productCheck = await db.query('SELECT * FROM products WHERE id = $1', [id]);
    if (productCheck.rows.length === 0) {
      return res.status(404).json({ message: 'Product not found' });
    }

    const existingProduct = productCheck.rows[0];

    // Authorization check
    if (req.user.role !== 'ADMIN' && existingProduct.seller_id.toString() !== req.user.id.toString()) {
      return res.status(403).json({ message: 'Forbidden: You cannot delete other seller\'s products' });
    }

    await db.query('DELETE FROM products WHERE id = $1', [id]);

    return res.json({ message: 'Product deleted successfully' });
  } catch (error) {
    console.error('deleteProduct error:', error);
    return res.status(500).json({ message: 'Internal server error deleting product' });
  }
};
