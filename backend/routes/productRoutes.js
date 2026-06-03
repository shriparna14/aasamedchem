const express = require('express');
const router = express.Router();
const productController = require('../controllers/productController');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

router.get('/', productController.getAllProducts);
router.get('/:id', productController.getProductById);

// Creation, updates, and deletion require authenticated Seller or Admin
router.post('/', authenticateToken, authorizeRoles('ADMIN', 'SELLER'), productController.createProduct);
router.put('/:id', authenticateToken, authorizeRoles('ADMIN', 'SELLER'), productController.updateProduct);
router.delete('/:id', authenticateToken, authorizeRoles('ADMIN', 'SELLER'), productController.deleteProduct);

module.exports = router;
