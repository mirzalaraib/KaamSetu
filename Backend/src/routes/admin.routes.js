const express = require('express');
const router = express.Router();

const AdminController = require('../controllers/AdminController');
const authenticate = require('../middlewares/auth.middleware');
const authorize = require('../middlewares/role.middleware');
const {
    validateExecutiveId,
    validateExecutiveStatus
} = require('../middlewares/validation.middleware');

// Create Executive
/**
 * @swagger
 * /api/admin/executives:
 *   post:
 *     summary: Create a new Executive
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - email
 *               - password
 *             properties:
 *               name:
 *                 type: string
 *                 example: Rahul Kumar
 *               email:
 *                 type: string
 *                 example: rahul@example.com
 *               password:
 *                 type: string
 *                 example: Rahul@123
 *               phone:
 *                 type: string
 *                 example: "9876543210"
 *     responses:
 *       201:
 *         description: Executive created successfully
 *       400:
 *         description: Required fields missing
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Admin access required
 *       409:
 *         description: Email already registered
 */
router.post(
    '/executives',
    authenticate,
    authorize('ADMIN'),
    AdminController.createExecutive
);


/**
 * @swagger
 * /api/admin/executives:
 *   get:
 *     summary: Get all Executives
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Executives fetched successfully
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Admin access required
 *       500:
 *         description: Internal server error
 */
// Get All Executives
router.get(
    '/executives',
    authenticate,
    authorize('ADMIN'),
    AdminController.getAllExecutives
);


/**
 * @swagger
 * /api/admin/executives/{id}:
 *   get:
 *     summary: Get Executive details by ID
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Executive ID
 *     responses:
 *       200:
 *         description: Executive details fetched successfully
 *       400:
 *         description: Invalid Executive ID
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Admin access required
 *       404:
 *         description: Executive not found
 *       500:
 *         description: Internal server error
 */
// Get Executive By ID
router.get(
    '/executives/:id',
    authenticate,
    authorize('ADMIN'),
    validateExecutiveId,
    AdminController.getExecutiveById
);


/**
 * @swagger
 * /api/admin/executives/{id}/status:
 *   patch:
 *     summary: Activate or deactivate an Executive
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Executive ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - isActive
 *             properties:
 *               isActive:
 *                 type: boolean
 *                 example: false
 *     responses:
 *       200:
 *         description: Executive status updated successfully
 *       400:
 *         description: Invalid ID or status
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Admin access required
 *       404:
 *         description: Executive not found
 *       500:
 *         description: Internal server error
 */
// Update Executive Status
router.patch(
    '/executives/:id/status',
    authenticate,
    authorize('ADMIN'),
    validateExecutiveId,
    validateExecutiveStatus,
    AdminController.updateExecutiveStatus
);

module.exports = router;