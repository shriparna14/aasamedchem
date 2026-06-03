const express = require('express');
const router = express.Router();
const quotationController = require('../controllers/quotationController');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

router.get('/', authenticateToken, quotationController.getAllQuotations);
router.post('/', authenticateToken, authorizeRoles('BUYER'), quotationController.createQuotation);
router.put('/:id/status', authenticateToken, authorizeRoles('ADMIN'), quotationController.updateQuotationStatus);

module.exports = router;
