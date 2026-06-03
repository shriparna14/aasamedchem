const express = require('express');
const router = express.Router();
const dashboardController = require('../controllers/dashboardController');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

router.get('/stats', authenticateToken, dashboardController.getDashboardStats);
router.get('/users', authenticateToken, authorizeRoles('ADMIN'), dashboardController.getAllUsers);

module.exports = router;
