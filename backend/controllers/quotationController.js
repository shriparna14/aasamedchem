const db = require('../config/db');
const Big = require('big.js');
const { convertToBaseUnit, calculatePrice } = require('../utils/conversion');

/**
 * Get list of quotations
 * - BUYER: only their own quotations
 * - SELLER: quotations containing their products
 * - ADMIN: all quotations
 */
exports.getAllQuotations = async (req, res) => {
  const { role, id: userId } = req.user;

  try {
    let result;
    if (role === 'BUYER') {
      result = await db.query(
        `SELECT q.*, u.username as buyer_name 
         FROM quotations q
         JOIN users u ON q.buyer_id = u.id
         WHERE q.buyer_id = $1
         ORDER BY q.created_at DESC`,
        [userId]
      );
    } else if (role === 'SELLER') {
      // Fetch quotations that contain products belonging to this seller
      result = await db.query(
        `SELECT DISTINCT q.*, u.username as buyer_name
         FROM quotations q
         JOIN users u ON q.buyer_id = u.id
         JOIN quotation_items qi ON q.id = qi.quotation_id
         JOIN products p ON qi.product_id = p.id
         WHERE p.seller_id = $1
         ORDER BY q.created_at DESC`,
        [userId]
      );
    } else if (role === 'ADMIN') {
      result = await db.query(
        `SELECT q.*, u.username as buyer_name 
         FROM quotations q
         JOIN users u ON q.buyer_id = u.id
         ORDER BY q.created_at DESC`
      );
    }

    const quotations = result.rows;

    // For each quotation, fetch its detailed items
    for (let q of quotations) {
      let itemsResult;
      if (role === 'SELLER') {
        // Sellers should only see items for products they sell
        itemsResult = await db.query(
          `SELECT qi.*, p.name as product_name, p.sku as product_sku, p.cas_number as product_cas
           FROM quotation_items qi
           JOIN products p ON qi.product_id = p.id
           WHERE qi.quotation_id = $1 AND p.seller_id = $2`,
          [q.id, userId]
        );
      } else {
        itemsResult = await db.query(
          `SELECT qi.*, p.name as product_name, p.sku as product_sku, p.cas_number as product_cas
           FROM quotation_items qi
           JOIN products p ON qi.product_id = p.id
           WHERE qi.quotation_id = $1`,
          [q.id]
        );
      }
      q.items = itemsResult.rows;
    }

    return res.json({ quotations });
  } catch (error) {
    console.error('getAllQuotations error:', error);
    return res.status(500).json({ message: 'Internal server error fetching quotations' });
  }
};

/**
 * Submit a new quotation request (Buyer only)
 */
exports.createQuotation = async (req, res) => {
  const { remarks, items } = req.body;
  const buyerId = req.user.id;

  if (!items || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ message: 'Quotation must include at least one item' });
  }

  // Acquire db client for transaction
  const client = await db.pool.connect();

  try {
    await client.query('BEGIN');

    let totalAccumulatedPrice = new Big('0.0000000000');
    const quotationItemsToInsert = [];

    // Loop items to validate, perform conversion and calculate pricing
    for (let item of items) {
      const { product_id, requested_quantity, requested_unit } = item;

      if (!product_id || !requested_quantity || !requested_unit) {
        throw new Error('Invalid item fields. Each item needs product_id, requested_quantity, and requested_unit');
      }

      // Fetch product details
      const prodResult = await client.query(
        'SELECT id, name, sku, base_unit, price_per_base_unit, dimension_type FROM products WHERE id = $1',
        [product_id]
      );

      if (prodResult.rows.length === 0) {
        throw new Error(`Product with ID ${product_id} not found`);
      }

      const product = prodResult.rows[0];

      // Convert requested quantity to base unit quantity
      // e.g. 5 kg -> 5000 g
      const baseQty = convertToBaseUnit(requested_quantity, requested_unit);
      
      // Calculate item price: baseQty * pricePerBaseUnit
      const itemPrice = calculatePrice(baseQty, product.price_per_base_unit);

      totalAccumulatedPrice = totalAccumulatedPrice.plus(new Big(itemPrice));

      quotationItemsToInsert.push({
        product_id,
        requested_quantity,
        requested_unit,
        base_quantity: baseQty,
        price_per_base_unit: product.price_per_base_unit,
        calculated_item_price: itemPrice
      });
    }

    // Insert main quotation record
    const totalQuotationPrice = totalAccumulatedPrice.toFixed(10);
    const quotationInsertResult = await client.query(
      `INSERT INTO quotations (buyer_id, total_price, status, remarks) 
       VALUES ($1, $2, 'PENDING', $3) 
       RETURNING *`,
      [buyerId, totalQuotationPrice, remarks || '']
    );

    const quotation = quotationInsertResult.rows[0];

    // Insert all items
    for (let qItem of quotationItemsToInsert) {
      await client.query(
        `INSERT INTO quotation_items 
         (quotation_id, product_id, requested_quantity, requested_unit, base_quantity, price_per_base_unit, calculated_item_price)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [
          quotation.id,
          qItem.product_id,
          new Big(qItem.requested_quantity).toFixed(10),
          qItem.requested_unit,
          qItem.base_quantity,
          new Big(qItem.price_per_base_unit).toFixed(10),
          qItem.calculated_item_price
        ]
      );
    }

    await client.query('COMMIT');
    
    return res.status(201).json({
      message: 'Quotation request submitted successfully',
      quotation: {
        ...quotation,
        items: quotationItemsToInsert
      }
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('createQuotation transaction rollback error:', error);
    return res.status(400).json({ message: error.message || 'Error processing quotation request' });
  } finally {
    client.release();
  }
};

/**
 * Update quotation status (ADMIN only)
 */
exports.updateQuotationStatus = async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;

  if (!status || !['APPROVED', 'REJECTED'].includes(status.toUpperCase())) {
    return res.status(400).json({ message: 'Invalid status. Must be APPROVED or REJECTED' });
  }

  try {
    const result = await db.query(
      `UPDATE quotations 
       SET status = $1, updated_at = CURRENT_TIMESTAMP 
       WHERE id = $2 
       RETURNING *`,
      [status.toUpperCase(), id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Quotation not found' });
    }

    return res.json({
      message: `Quotation status updated to ${status}`,
      quotation: result.rows[0]
    });
  } catch (error) {
    console.error('updateQuotationStatus error:', error);
    return res.status(500).json({ message: 'Internal server error updating quotation status' });
  }
};
