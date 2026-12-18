const express = require('express');
const LabourAssignmentController = require('../controllers/LabourAssignmentController');
const authenticate = require('../middlewares/auth.middleware');
const authorize = require('../middlewares/role.middleware');
const {
    validateId,
    validateLabourAssignmentCreate,
    validateLabourAssignmentUpdate,
    validateLabourAssignmentStatus
} = require('../middlewares/validation.middleware');

const router = express.Router();

/**
 * @swagger
 * tags:
 *   name: Labour Assignment
 *   description: Labour assignment management for bookings
 */

/**
 * @swagger
 * /api/bookings/{bookingId}/labours:
 *   post:
 *     summary: Assign a labourer to a booking
 *     tags: [Labour Assignment]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: bookingId
 *         required: true
 *         schema:
 *           type: integer
 *         description: Booking ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - labourId
 *               - agreedDailyWage
 *             properties:
 *               labourId:
 *                 type: integer
 *                 example: 1
 *               agreedDailyWage:
 *                 type: number
 *                 example: 500.00
 *     responses:
 *       201:
 *         description: Labourer assigned successfully
 *       400:
 *         description: Validation error
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Admin or Executive access required
 *       404:
 *         description: Booking or labourer not found
 *       409:
 *         description: Duplicate or conflicting assignment
 */
router.post(
    '/bookings/:bookingId/labours',
    authenticate,
    authorize('ADMIN', 'EXECUTIVE'),
    validateLabourAssignmentCreate,
    LabourAssignmentController.assignLabour
);

/**
 * @swagger
 * /api/bookings/{bookingId}/labours:
 *   get:
 *     summary: Get all assigned labourers for a booking
 *     tags: [Labour Assignment]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: bookingId
 *         required: true
 *         schema:
 *           type: integer
 *         description: Booking ID
 *     responses:
 *       200:
 *         description: Assigned labourers fetched successfully
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Access denied
 *       404:
 *         description: Booking not found
 */
router.get(
    '/bookings/:bookingId/labours',
    authenticate,
    authorize('ADMIN', 'EXECUTIVE', 'CUSTOMER'),
    validateId,
    LabourAssignmentController.getAssignedLabours
);

/**
 * @swagger
 * /api/bookings/{bookingId}/labours/{labourId}:
 *   get:
 *     summary: Get labour assignment details
 *     tags: [Labour Assignment]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: bookingId
 *         required: true
 *         schema:
 *           type: integer
 *         description: Booking ID
 *       - in: path
 *         name: labourId
 *         required: true
 *         schema:
 *           type: integer
 *         description: Labourer ID
 *     responses:
 *       200:
 *         description: Labour assignment fetched successfully
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Access denied
 *       404:
 *         description: Booking or assignment not found
 */
router.get(
    '/bookings/:bookingId/labours/:labourId',
    authenticate,
    authorize('ADMIN', 'EXECUTIVE', 'CUSTOMER'),
    validateId,
    LabourAssignmentController.getAssignmentDetails
);

/**
 * @swagger
 * /api/bookings/{bookingId}/labours/{labourId}:
 *   patch:
 *     summary: Update labour assignment (agreed daily wage only)
 *     tags: [Labour Assignment]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: bookingId
 *         required: true
 *         schema:
 *           type: integer
 *         description: Booking ID
 *       - in: path
 *         name: labourId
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
 *               agreedDailyWage:
 *                 type: number
 *                 example: 550.00
 *     responses:
 *       200:
 *         description: Labour assignment updated successfully
 *       400:
 *         description: Validation error
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Admin or Executive access required
 *       404:
 *         description: Booking or assignment not found
 */
router.patch(
    '/bookings/:bookingId/labours/:labourId',
    authenticate,
    authorize('ADMIN', 'EXECUTIVE'),
    validateId,
    validateLabourAssignmentUpdate,
    LabourAssignmentController.updateAssignment
);

/**
 * @swagger
 * /api/bookings/{bookingId}/labours/{labourId}/status:
 *   patch:
 *     summary: Update labour assignment status
 *     tags: [Labour Assignment]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: bookingId
 *         required: true
 *         schema:
 *           type: integer
 *         description: Booking ID
 *       - in: path
 *         name: labourId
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
 *               - status
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [ASSIGNED, STARTED, COMPLETED, CANCELLED]
 *                 example: "STARTED"
 *     responses:
 *       200:
 *         description: Labour assignment status updated successfully
 *       400:
 *         description: Validation error
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Admin or Executive access required
 *       404:
 *         description: Booking or assignment not found
 */
router.patch(
    '/bookings/:bookingId/labours/:labourId/status',
    authenticate,
    authorize('ADMIN', 'EXECUTIVE'),
    validateId,
    validateLabourAssignmentStatus,
    LabourAssignmentController.updateAssignmentStatus
);

/**
 * @swagger
 * /api/bookings/{bookingId}/labours/{labourId}:
 *   delete:
 *     summary: Remove labour assignment from booking
 *     tags: [Labour Assignment]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: bookingId
 *         required: true
 *         schema:
 *           type: integer
 *         description: Booking ID
 *       - in: path
 *         name: labourId
 *         required: true
 *         schema:
 *           type: integer
 *         description: Labourer ID
 *     responses:
 *       200:
 *         description: Labour assignment removed successfully
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Admin or Executive access required
 *       404:
 *         description: Booking or assignment not found
 */
router.delete(
    '/bookings/:bookingId/labours/:labourId',
    authenticate,
    authorize('ADMIN', 'EXECUTIVE'),
    validateId,
    LabourAssignmentController.removeAssignment
);

module.exports = router;