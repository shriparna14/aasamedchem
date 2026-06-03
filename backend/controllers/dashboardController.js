const db = require('../config/db');

/**
 * Get dashboard stats based on the authenticated user's role
 */
exports.getDashboardStats = async (req, res) => {
  const { role, id: userId } = req.user;

  try {
    if (role === 'ADMIN') {
      // 1. Admin Stats
      const productsCountRes = await db.query('SELECT COUNT(*) FROM products');
      const ordersCountRes = await db.query('SELECT COUNT(*) FROM orders');
      const quotationsCountRes = await db.query('SELECT COUNT(*) FROM quotations');
      const usersCountRes = await db.query('SELECT COUNT(*) FROM users');
      
      const pendingOrdersRes = await db.query("SELECT COUNT(*) FROM orders WHERE status = 'PENDING'");
      const pendingQuotationsRes = await db.query("SELECT COUNT(*) FROM quotations WHERE status = 'PENDING'");
      
      // Calculate total revenue from active orders (non-cancelled, non-rejected)
      const revenueRes = await db.query(
        "SELECT SUM(total_price) as revenue FROM orders WHERE status NOT IN ('REJECTED', 'CANCELLED')"
      );

      return res.json({
        role,
        stats: {
          totalProducts: parseInt(productsCountRes.rows[0].count, 10),
          totalOrders: parseInt(ordersCountRes.rows[0].count, 10),
          totalQuotations: parseInt(quotationsCountRes.rows[0].count, 10),
          totalUsers: parseInt(usersCountRes.rows[0].count, 10),
          pendingOrders: parseInt(pendingOrdersRes.rows[0].count, 10),
          pendingQuotations: parseInt(pendingQuotationsRes.rows[0].count, 10),
          salesRevenue: revenueRes.rows[0].revenue || '0.0000000000',
        }
      });

    } else if (role === 'SELLER') {
      // 2. Seller Stats
      // Products owned
      const productsRes = await db.query('SELECT COUNT(*) FROM products WHERE seller_id = $1', [userId]);
      
      // Total inventory (base units sum)
      const inventoryRes = await db.query('SELECT SUM(inventory_quantity) as total_inv FROM products WHERE seller_id = $1', [userId]);
      
      // Total quotations containing seller's products
      const quotesRes = await db.query(
        `SELECT COUNT(DISTINCT q.id) 
         FROM quotations q
         JOIN quotation_items qi ON q.id = qi.quotation_id
         JOIN products p ON qi.product_id = p.id
         WHERE p.seller_id = $1`,
        [userId]
      );

      // Total orders containing seller's products
      const ordersRes = await db.query(
        `SELECT COUNT(DISTINCT o.id) 
         FROM orders o
         JOIN order_items oi ON o.id = oi.order_id
         JOIN products p ON oi.product_id = p.id
         WHERE p.seller_id = $1`,
        [userId]
      );

      // Sales revenue: sum of items for this seller's products from non-cancelled/rejected orders
      const salesRevRes = await db.query(
        `SELECT SUM(oi.calculated_item_price) as revenue
         FROM order_items oi
         JOIN orders o ON oi.order_id = o.id
         JOIN products p ON oi.product_id = p.id
         WHERE p.seller_id = $1 AND o.status NOT IN ('REJECTED', 'CANCELLED')`,
        [userId]
      );

      return res.json({
        role,
        stats: {
          totalProducts: parseInt(productsRes.rows[0].count, 10),
          totalInventory: inventoryRes.rows[0].total_inv || '0.0000000000',
          totalQuotations: parseInt(quotesRes.rows[0].count, 10),
          totalOrders: parseInt(ordersRes.rows[0].count, 10),
          salesRevenue: salesRevRes.rows[0].revenue || '0.0000000000',
        }
      });

    } else if (role === 'BUYER') {
      // 3. Buyer Stats
      const ordersRes = await db.query('SELECT COUNT(*) FROM orders WHERE buyer_id = $1', [userId]);
      const quotesRes = await db.query('SELECT COUNT(*) FROM quotations WHERE buyer_id = $1', [userId]);
      
      const pendingOrdersRes = await db.query("SELECT COUNT(*) FROM orders WHERE buyer_id = $1 AND status = 'PENDING'", [userId]);
      const pendingQuotesRes = await db.query("SELECT COUNT(*) FROM quotations WHERE buyer_id = $1 AND status = 'PENDING'", [userId]);
      
      // Total spent on active orders
      const spentRes = await db.query(
        `SELECT SUM(total_price) as spent 
         FROM orders 
         WHERE buyer_id = $1 AND status NOT IN ('REJECTED', 'CANCELLED')`,
        [userId]
      );

      return res.json({
        role,
        stats: {
          totalOrders: parseInt(ordersRes.rows[0].count, 10),
          totalQuotations: parseInt(quotesRes.rows[0].count, 10),
          pendingOrders: parseInt(pendingOrdersRes.rows[0].count, 10),
          pendingQuotations: parseInt(pendingQuotesRes.rows[0].count, 10),
          totalSpent: spentRes.rows[0].spent || '0.0000000000',
        }
      });
    }

  } catch (error) {
    console.error('getDashboardStats error:', error);
    return res.status(500).json({ message: 'Internal server error compiling dashboard stats' });
  }
};

/**
 * Get all users list (ADMIN only)
 */
exports.getAllUsers = async (req, res) => {
  try {
    const result = await db.query('SELECT id, username, email, role, created_at FROM users ORDER BY created_at DESC');
    return res.json({ users: result.rows });
  } catch (error) {
    console.error('getAllUsers error:', error);
    return res.status(500).json({ message: 'Internal server error fetching users list' });
  }
};
