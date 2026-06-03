const express = require('express');
const router = express.Router();
const orderController = require('../controllers/orderController');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

router.get('/', authenticateToken, orderController.getAllOrders);
router.post('/', authenticateToken, authorizeRoles('BUYER'), orderController.createOrder);
router.put('/:id/status', authenticateToken, authorizeRoles('ADMIN'), orderController.updateOrderStatus);

module.exports = router;
