const express = require('express');
const LabourController = require('../controllers/LabourController');
const authenticate = require('../middlewares/auth.middleware');
const authorize = require('../middlewares/role.middleware');
const {
    validateId,
    validateLabourCreate,
    validateLabourUpdate,
    validateLabourStatus,
    validateLabourAvailability,
    validatePagination
} = require('../middlewares/validation.middleware');

const router = express.Router();

/**
 * @swagger
 * tags:
 *   name: Labour
 *   description: Labour management - onboard and manage labourers
 */

/**
 * @swagger
 * /api/admin/labours:
 *   post:
 *     summary: Onboard a new labourer
 *     tags: [Labour]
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
 *               - phone
 *               - dailyWage
 *               - categoryId
 *             properties:
 *               name:
 *                 type: string
 *                 example: Ramesh Kumar
 *               phone:
 *                 type: string
 *                 example: "9876543210"
 *               address:
 *                 type: string
 *                 example: Village Road, District 5
 *               dailyWage:
 *                 type: number
 *                 example: 500.00
 *               categoryId:
 *                 type: integer
 *                 example: 1
 *               executiveId:
 *                 type: integer
 *                 example: 5
 *                 description: Required for ADMIN to assign an executive. EXECUTIVE users - auto-set from token.
 *     responses:
 *       201:
 *         description: Labourer onboarded successfully
 *       400:
 *         description: Validation error
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Admin or Executive access required
 *       409:
 *         description: Phone number already exists
 */
router.post(
    '/labours',
    authenticate,
    authorize('ADMIN', 'EXECUTIVE'),
    validateLabourCreate,
    LabourController.createLabour
);

/**
 * @swagger
 * /api/admin/labours:
 *   get:
 *     summary: Get all labourers with pagination and filters
 *     tags: [Labour]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 1
 *         description: Page number
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *           default: 10
 *         description: Items per page
 *       - in: query
 *         name: categoryId
 *         schema:
 *           type: integer
 *         description: Filter by labour category ID
 *       - in: query
 *         name: isAvailable
 *         schema:
 *           type: boolean
 *         description: Filter by availability
 *       - in: query
 *         name: isActive
 *         schema:
 *           type: boolean
 *         description: Filter by active status
 *     responses:
 *       200:
 *         description: Labourers fetched successfully
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Admin or Executive access required
 */
router.get(
    '/labours',
    authenticate,
    authorize('ADMIN', 'EXECUTIVE'),
    validatePagination,
    LabourController.getAllLabours
);

/**
 * @swagger
 * /api/admin/labours/{id}:
 *   get:
 *     summary: Get labourer details by ID
 *     tags: [Labour]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Labourer ID
 *     responses:
 *       200:
 *         description: Labourer details fetched successfully
 *       400:
 *         description: Invalid labourer ID
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Admin or Executive access required
 *       404:
 *         description: Labourer not found or access denied
 */
router.get(
    '/labours/:id',
    authenticate,
    authorize('ADMIN', 'EXECUTIVE'),
    validateId,
    LabourController.getLabourById
);

/**
 * @swagger
 * /api/admin/labours/{id}:
 *   patch:
 *     summary: Update labourer details
 *     tags: [Labour]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Labourer ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *                 example: Ramesh Kumar
 *               phone:
 *                 type: string
 *                 example: "9876543210"
 *               address:
 *                 type: string
 *                 example: Village Road, District 5
 *               dailyWage:
 *                 type: number
 *                 example: 550.00
 *               categoryId:
 *                 type: integer
 *                 example: 2
 *     responses:
 *       200:
 *         description: Labourer updated successfully
 *       400:
 *         description: Validation error
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Admin or Executive access required
 *       404:
 *         description: Labourer not found or access denied
 */
router.patch(
    '/labours/:id',
    authenticate,
    authorize('ADMIN', 'EXECUTIVE'),
    validateId,
    validateLabourUpdate,
    LabourController.updateLabour
);

/**
 * @swagger
 * /api/admin/labours/{id}/status:
 *   patch:
 *     summary: Activate or deactivate a labourer
 *     tags: [Labour]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Labourer ID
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
 *         description: Labourer status updated successfully
 *       400:
 *         description: Validation error
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Admin or Executive access required
 *       404:
 *         description: Labourer not found or access denied
 */
router.patch(
    '/labours/:id/status',
    authenticate,
    authorize('ADMIN', 'EXECUTIVE'),
    validateId,
    validateLabourStatus,
    LabourController.updateLabourStatus
);

/**
 * @swagger
 * /api/admin/labours/{id}/availability:
 *   patch:
 *     summary: Update labourer availability
 *     tags: [Labour]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Labourer ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - isAvailable
 *             properties:
 *               isAvailable:
 *                 type: boolean
 *                 example: true
 *     responses:
 *       200:
 *         description: Labourer availability updated successfully
 *       400:
 *         description: Validation error
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Admin or Executive access required
 *       404:
 *         description: Labourer not found or access denied
 */
router.patch(
    '/labours/:id/availability',
    authenticate,
    authorize('ADMIN', 'EXECUTIVE'),
    validateId,
    validateLabourAvailability,
    LabourController.updateLabourAvailability
);

module.exports = router;