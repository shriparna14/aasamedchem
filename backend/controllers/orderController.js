const db = require('../config/db');
const Big = require('big.js');
const { convertToBaseUnit, calculatePrice } = require('../utils/conversion');

/**
 * Get all orders
 * - BUYER: see their own orders
 * - SELLER: see orders containing their products
 * - ADMIN: see all orders
 */
exports.getAllOrders = async (req, res) => {
  const { role, id: userId } = req.user;

  try {
    let result;
    if (role === 'BUYER') {
      result = await db.query(
        `SELECT o.*, u.username as buyer_name 
         FROM orders o
         JOIN users u ON o.buyer_id = u.id
         WHERE o.buyer_id = $1
         ORDER BY o.created_at DESC`,
        [userId]
      );
    } else if (role === 'SELLER') {
      // Fetch orders containing products sold by this seller
      result = await db.query(
        `SELECT DISTINCT o.*, u.username as buyer_name
         FROM orders o
         JOIN users u ON o.buyer_id = u.id
         JOIN order_items oi ON o.id = oi.order_id
         JOIN products p ON oi.product_id = p.id
         WHERE p.seller_id = $1
         ORDER BY o.created_at DESC`,
        [userId]
      );
    } else if (role === 'ADMIN') {
      result = await db.query(
        `SELECT o.*, u.username as buyer_name 
         FROM orders o
         JOIN users u ON o.buyer_id = u.id
         ORDER BY o.created_at DESC`
      );
    }

    const orders = result.rows;

    // Fetch items for each order
    for (let o of orders) {
      let itemsResult;
      if (role === 'SELLER') {
        // Sellers only see items belonging to their catalog
        itemsResult = await db.query(
          `SELECT oi.*, p.name as product_name, p.sku as product_sku, p.cas_number as product_cas
           FROM order_items oi
           JOIN products p ON oi.product_id = p.id
           WHERE oi.order_id = $1 AND p.seller_id = $2`,
          [o.id, userId]
        );
      } else {
        itemsResult = await db.query(
          `SELECT oi.*, p.name as product_name, p.sku as product_sku, p.cas_number as product_cas
           FROM order_items oi
           JOIN products p ON oi.product_id = p.id
           WHERE oi.order_id = $1`,
          [o.id]
        );
      }
      o.items = itemsResult.rows;
    }

    return res.json({ orders });
  } catch (error) {
    console.error('getAllOrders error:', error);
    return res.status(500).json({ message: 'Internal server error fetching orders' });
  }
};

/**
 * Place a new order (BUYER only)
 * Can be placed directly or converted from an APPROVED quotation.
 */
// Helper function to auto-update product status based on stock level inside transactions
async function autoUpdateProductStatus(client, productId) {
  const prodResult = await client.query('SELECT status, inventory_quantity FROM products WHERE id = $1 FOR UPDATE', [productId]);
  if (prodResult.rows.length > 0) {
    const product = prodResult.rows[0];
    const stockBig = new Big(product.inventory_quantity);
    let newStatus = product.status;
    
    if (stockBig.lte(0) && product.status === 'ACTIVE') {
      newStatus = 'OUT_OF_STOCK';
    } else if (stockBig.gt(0) && product.status === 'OUT_OF_STOCK') {
      newStatus = 'ACTIVE';
    }
    
    if (newStatus !== product.status) {
      await client.query('UPDATE products SET status = $1 WHERE id = $2', [newStatus, productId]);
    }
  }
}

/**
 * Place a new order (BUYER only)
 * Can be placed directly or converted from an APPROVED quotation.
 * Note: Inventory is NOT deducted at placement; it is deducted upon ADMIN approval.
 */
exports.createOrder = async (req, res) => {
  const { quotation_id, remarks, items } = req.body;
  const buyerId = req.user.id;

  const client = await db.pool.connect();

  try {
    await client.query('BEGIN');

    let totalAccumulatedPrice = new Big('0.0000000000');
    let orderItemsToInsert = [];

    // Mode A: Order from approved quotation
    if (quotation_id) {
      // Validate quotation
      const quoteResult = await client.query(
        'SELECT * FROM quotations WHERE id = $1 AND buyer_id = $2',
        [quotation_id, buyerId]
      );

      if (quoteResult.rows.length === 0) {
        throw new Error('Quotation not found or does not belong to you');
      }

      const quotation = quoteResult.rows[0];
      if (quotation.status !== 'APPROVED') {
        throw new Error(`Quotation status is ${quotation.status}. It must be APPROVED to place an order.`);
      }

      // Fetch quotation items
      const quoteItemsResult = await client.query(
        'SELECT * FROM quotation_items WHERE quotation_id = $1',
        [quotation_id]
      );

      if (quoteItemsResult.rows.length === 0) {
        throw new Error('Quotation has no items');
      }

      // Verify stock availability (without deducting yet)
      for (let qItem of quoteItemsResult.rows) {
        const prodResult = await client.query(
          'SELECT name, inventory_quantity, status FROM products WHERE id = $1 FOR UPDATE',
          [qItem.product_id]
        );

        if (prodResult.rows.length === 0) {
          throw new Error(`Product ID ${qItem.product_id} no longer exists`);
        }

        const product = prodResult.rows[0];
        if (product.status === 'DISCONTINUED') {
          throw new Error(`Product "${product.name}" is discontinued and cannot be ordered.`);
        }

        const stockBig = new Big(product.inventory_quantity);
        const reqQtyBig = new Big(qItem.base_quantity);

        if (stockBig.lt(reqQtyBig)) {
          throw new Error(`Insufficient inventory for product "${product.name}". Required: ${reqQtyBig.toString()}, Available: ${stockBig.toString()}`);
        }

        orderItemsToInsert.push({
          product_id: qItem.product_id,
          quantity_in_base_unit: qItem.base_quantity,
          unit_at_order: qItem.requested_unit,
          price_per_base_unit_at_order: qItem.price_per_base_unit,
          calculated_item_price: qItem.calculated_item_price
        });
      }

      totalAccumulatedPrice = new Big(quotation.total_price);
    } 
    // Mode B: Direct order from items list
    else {
      if (!items || !Array.isArray(items) || items.length === 0) {
        throw new Error('Order must include at least one item or refer to an approved quotation');
      }

      for (let item of items) {
        const { product_id, quantity, unit } = item;

        if (!product_id || !quantity || !unit) {
          throw new Error('Invalid item fields. product_id, quantity, and unit are required');
        }

        const prodResult = await client.query(
          'SELECT name, base_unit, price_per_base_unit, inventory_quantity, status FROM products WHERE id = $1 FOR UPDATE',
          [product_id]
        );

        if (prodResult.rows.length === 0) {
          throw new Error(`Product with ID ${product_id} not found`);
        }

        const product = prodResult.rows[0];
        if (product.status === 'DISCONTINUED') {
          throw new Error(`Product "${product.name}" is discontinued and cannot be ordered.`);
        }

        // Convert requested unit to base unit
        const baseQty = convertToBaseUnit(quantity, unit);
        const stockBig = new Big(product.inventory_quantity);
        const reqQtyBig = new Big(baseQty);

        if (stockBig.lt(reqQtyBig)) {
          throw new Error(`Insufficient inventory for product "${product.name}". Required: ${reqQtyBig.toString()} base units, Available: ${stockBig.toString()}`);
        }

        // Price calculation
        const itemPrice = calculatePrice(baseQty, product.price_per_base_unit);
        totalAccumulatedPrice = totalAccumulatedPrice.plus(new Big(itemPrice));

        orderItemsToInsert.push({
          product_id,
          quantity_in_base_unit: baseQty,
          unit_at_order: unit,
          price_per_base_unit_at_order: product.price_per_base_unit,
          calculated_item_price: itemPrice
        });
      }
    }

    // Insert order record in PENDING status
    const finalTotalPrice = totalAccumulatedPrice.toFixed(10);
    const orderInsertResult = await client.query(
      `INSERT INTO orders (buyer_id, quotation_id, total_price, status, remarks) 
       VALUES ($1, $2, $3, 'PENDING', $4) 
       RETURNING *`,
      [buyerId, quotation_id || null, finalTotalPrice, remarks || '']
    );

    const order = orderInsertResult.rows[0];

    // Insert order items
    for (let oItem of orderItemsToInsert) {
      await client.query(
        `INSERT INTO order_items 
         (order_id, product_id, quantity_in_base_unit, unit_at_order, price_per_base_unit_at_order, calculated_item_price)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          order.id,
          oItem.product_id,
          oItem.quantity_in_base_unit,
          oItem.unit_at_order,
          new Big(oItem.price_per_base_unit_at_order).toFixed(10),
          oItem.calculated_item_price
        ]
      );
    }

    await client.query('COMMIT');
    return res.status(201).json({
      message: 'Order created successfully. Pending approval.',
      order: {
        ...order,
        items: orderItemsToInsert
      }
    });

  } catch (error) {
    await client.query('ROLLBACK');
    console.error('createOrder transaction rollback error:', error);
    return res.status(400).json({ message: error.message || 'Error processing order creation' });
  } finally {
    client.release();
  }
};

/**
 * Update order status (ADMIN only)
 * Deducts inventory when status moves to APPROVED or PROCESSING.
 * Restores inventory if moving from an approved state back to CANCELLED or REJECTED.
 */
exports.updateOrderStatus = async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;

  const validStatuses = ['PENDING', 'APPROVED', 'REJECTED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED'];
  if (!status || !validStatuses.includes(status.toUpperCase())) {
    return res.status(400).json({ message: `Invalid status. Must be one of: ${validStatuses.join(', ')}` });
  }

  const client = await db.pool.connect();

  try {
    await client.query('BEGIN');

    // Fetch existing order to check current status
    const orderResult = await client.query('SELECT * FROM orders WHERE id = $1 FOR UPDATE', [id]);
    if (orderResult.rows.length === 0) {
      throw new Error('Order not found');
    }

    const order = orderResult.rows[0];
    const prevStatus = order.status;
    const nextStatus = status.toUpperCase();

    // If order status is unchanged, just return
    if (prevStatus === nextStatus) {
      await client.query('COMMIT');
      return res.json({ message: `Order status is already ${nextStatus}`, order });
    }

    // Define groups for state transitions
    const DEDUCTED_STATUSES = ['APPROVED', 'PROCESSING', 'SHIPPED', 'DELIVERED'];
    const isPrevDeducted = DEDUCTED_STATUSES.includes(prevStatus);
    const isNextDeducted = DEDUCTED_STATUSES.includes(nextStatus);

    if (!isPrevDeducted && isNextDeducted) {
      // 1. Transitioning to active/approved: Deduct Inventory
      const itemsResult = await client.query('SELECT * FROM order_items WHERE order_id = $1', [id]);
      for (let item of itemsResult.rows) {
        const prodResult = await client.query(
          'SELECT name, inventory_quantity, status FROM products WHERE id = $1 FOR UPDATE',
          [item.product_id]
        );

        if (prodResult.rows.length === 0) {
          throw new Error(`Product with ID ${item.product_id} no longer exists`);
        }

        const product = prodResult.rows[0];
        if (product.status === 'DISCONTINUED') {
          throw new Error(`Cannot approve order: Product "${product.name}" has been discontinued.`);
        }

        const stockBig = new Big(product.inventory_quantity);
        const reqQtyBig = new Big(item.quantity_in_base_unit);

        if (stockBig.lt(reqQtyBig)) {
          throw new Error(`Insufficient inventory to approve order. Product "${product.name}" requires ${reqQtyBig.toString()}, but only has ${stockBig.toString()}`);
        }

        // Deduct inventory
        const newStock = stockBig.minus(reqQtyBig).toFixed(10);
        await client.query(
          'UPDATE products SET inventory_quantity = $1 WHERE id = $2',
          [newStock, item.product_id]
        );

        // Auto evaluate and update product status
        await autoUpdateProductStatus(client, item.product_id);
      }
    } else if (isPrevDeducted && !isNextDeducted) {
      // 2. Transitioning from active/approved back to cancelled/rejected: Restore Inventory
      const itemsResult = await client.query('SELECT * FROM order_items WHERE order_id = $1', [id]);
      for (let item of itemsResult.rows) {
        const prodResult = await client.query(
          'SELECT name, inventory_quantity FROM products WHERE id = $1 FOR UPDATE',
          [item.product_id]
        );

        if (prodResult.rows.length === 0) {
          throw new Error(`Product with ID ${item.product_id} no longer exists`);
        }

        const product = prodResult.rows[0];
        const stockBig = new Big(product.inventory_quantity);
        const addQtyBig = new Big(item.quantity_in_base_unit);

        // Restore inventory
        const newStock = stockBig.plus(addQtyBig).toFixed(10);
        await client.query(
          'UPDATE products SET inventory_quantity = $1 WHERE id = $2',
          [newStock, item.product_id]
        );

        // Auto evaluate and update product status
        await autoUpdateProductStatus(client, item.product_id);
      }
    }

    // Update order status record
    const updateResult = await client.query(
      `UPDATE orders 
       SET status = $1, updated_at = CURRENT_TIMESTAMP 
       WHERE id = $2 
       RETURNING *`,
      [nextStatus, id]
    );

    await client.query('COMMIT');

    return res.json({
      message: `Order status updated to ${nextStatus}`,
      order: updateResult.rows[0]
    });

  } catch (error) {
    await client.query('ROLLBACK');
    console.error('updateOrderStatus error:', error);
    return res.status(400).json({ message: error.message || 'Error updating order status' });
  } finally {
    client.release();
  }
};
