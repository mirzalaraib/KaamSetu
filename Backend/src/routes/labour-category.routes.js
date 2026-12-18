const express = require('express');
const LabourCategoryController = require('../controllers/LabourCategoryController');
const authenticate = require('../middlewares/auth.middleware');
const authorize = require('../middlewares/role.middleware');
const {
    validateId,
    validateLabourCategoryCreate,
    validateLabourCategoryUpdate
} = require('../middlewares/validation.middleware');

const router = express.Router();

/**
 * @swagger
 * tags:
 *   name: Labour Category
 *   description: Labour category management
 */

/**
 * @swagger
 * /api/admin/labour-categories:
 *   post:
 *     summary: Create a new Labour Category
 *     tags: [Labour Category]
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
 *             properties:
 *               name:
 *                 type: string
 *                 example: Mason
 *               description:
 *                 type: string
 *                 example: Skilled masonry work
 *     responses:
 *       201:
 *         description: Labour category created successfully
 *       400:
 *         description: Validation error
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Admin access required
 *       409:
 *         description: Category already exists
 */
router.post(
    '/labour-categories',
    authenticate,
    authorize('ADMIN'),
    validateLabourCategoryCreate,
    LabourCategoryController.createCategory
);

/**
 * @swagger
 * /api/admin/labour-categories:
 *   get:
 *     summary: Get all Labour Categories
 *     tags: [Labour Category]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Labour categories fetched successfully
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Admin access required
 */
router.get(
    '/labour-categories',
    authenticate,
    authorize('ADMIN'),
    LabourCategoryController.getAllCategories
);

/**
 * @swagger
 * /api/admin/labour-categories/{id}:
 *   get:
 *     summary: Get Labour Category by ID
 *     tags: [Labour Category]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Labour Category ID
 *     responses:
 *       200:
 *         description: Labour category fetched successfully
 *       400:
 *         description: Invalid Category ID
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Admin access required
 *       404:
 *         description: Labour category not found
 */
router.get(
    '/labour-categories/:id',
    authenticate,
    authorize('ADMIN'),
    validateId,
    LabourCategoryController.getCategoryById
);

/**
 * @swagger
 * /api/admin/labour-categories/{id}:
 *   patch:
 *     summary: Update Labour Category
 *     tags: [Labour Category]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Labour Category ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *                 example: Senior Mason
 *               description:
 *                 type: string
 *                 example: Skilled masonry work with 5+ years experience
 *     responses:
 *       200:
 *         description: Labour category updated successfully
 *       400:
 *         description: Validation error
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Admin access required
 *       404:
 *         description: Labour category not found
 *       409:
 *         description: Category already exists
 */
router.patch(
    '/labour-categories/:id',
    authenticate,
    authorize('ADMIN'),
    validateId,
    validateLabourCategoryUpdate,
    LabourCategoryController.updateCategory
);

/**
 * @swagger
 * /api/admin/labour-categories/{id}:
 *   delete:
 *     summary: Delete Labour Category
 *     tags: [Labour Category]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Labour Category ID
 *     responses:
 *       200:
 *         description: Labour category deleted successfully
 *       400:
 *         description: Invalid Category ID
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Admin access required
 *       404:
 *         description: Labour category not found
 *       409:
 *         description: Cannot delete - labourers assigned to this category
 */
router.delete(
    '/labour-categories/:id',
    authenticate,
    authorize('ADMIN'),
    validateId,
    LabourCategoryController.deleteCategory
);

module.exports = router;