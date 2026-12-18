const express = require('express');
const BookingController = require('../controllers/BookingController');
const authenticate = require('../middlewares/auth.middleware');
const authorize = require('../middlewares/role.middleware');
const {
    validateId,
    validateBookingCreate,
    validateBookingUpdate,
    validateBookingStatus,
    validateAssignExecutive,
    validateBookingQuery
} = require('../middlewares/validation.middleware');

const router = express.Router();

/**
 * @swagger
 * tags:
 *   name: Booking
 *   description: Booking management - create and manage customer bookings
 */

/**
 * @swagger
 * /api/bookings:
 *   post:
 *     summary: Create a new booking
 *     tags: [Booking]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - bookingDate
 *               - siteAddress
 *               - requirements
 *             properties:
 *               bookingDate:
 *                 type: string
 *                 format: date
 *                 example: "2026-12-25"
 *               siteAddress:
 *                 type: string
 *                 example: "Firozabad, UP - House Construction Site"
 *               description:
 *                 type: string
 *                 example: "Need masonry work for house construction"
 *               customerId:
 *                 type: integer
 *                 example: 3
 *                 description: Required for ADMIN to book on behalf of a customer. CUSTOMER users - auto-set from token.
 *               requirements:
 *                 type: array
 *                 items:
 *                   type: object
 *                   required:
 *                     - categoryId
 *                     - requiredQuantity
 *                   properties:
 *                     categoryId:
 *                       type: integer
 *                       example: 1
 *                     requiredQuantity:
 *                       type: integer
 *                       example: 3
 *     responses:
 *       201:
 *         description: Booking created successfully
 *       400:
 *         description: Validation error
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Customer or Admin access required
 *       409:
 *         description: Duplicate category IDs in requirements
 */
router.post(
    '/bookings',
    authenticate,
    authorize('ADMIN', 'CUSTOMER'),
    validateBookingCreate,
    BookingController.createBooking
);

/**
 * @swagger
 * /api/bookings:
 *   get:
 *     summary: Get all bookings based on role
 *     tags: [Booking]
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
 *         name: status
 *         schema:
 *           type: string
 *           enum: [PENDING, CONFIRMED, IN_PROGRESS, COMPLETED, CANCELLED]
 *         description: Filter by booking status
 *       - in: query
 *         name: customerId
 *         schema:
 *           type: integer
 *         description: Filter by customer ID (ADMIN only)
 *       - in: query
 *         name: executiveId
 *         schema:
 *           type: integer
 *         description: Filter by executive ID (ADMIN only)
 *       - in: query
 *         name: fromDate
 *         schema:
 *           type: string
 *           format: date
 *         description: Filter bookings from this date
 *       - in: query
 *         name: toDate
 *         schema:
 *           type: string
 *           format: date
 *         description: Filter bookings to this date
 *     responses:
 *       200:
 *         description: Bookings fetched successfully
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Admin, Executive, or Customer access required
 */
router.get(
    '/bookings',
    authenticate,
    authorize('ADMIN', 'EXECUTIVE', 'CUSTOMER'),
    validateBookingQuery,
    BookingController.getAllBookings
);

/**
 * @swagger
 * /api/bookings/{id}:
 *   get:
 *     summary: Get booking details by ID
 *     tags: [Booking]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Booking ID
 *     responses:
 *       200:
 *         description: Booking details fetched successfully
 *       400:
 *         description: Invalid booking ID
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Admin, Executive, or Customer access required
 *       404:
 *         description: Booking not found or access denied
 */
router.get(
    '/bookings/:id',
    authenticate,
    authorize('ADMIN', 'EXECUTIVE', 'CUSTOMER'),
    validateId,
    BookingController.getBookingById
);

/**
 * @swagger
 * /api/bookings/{id}:
 *   patch:
 *     summary: Update booking details and requirements
 *     tags: [Booking]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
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
 *             properties:
 *               siteAddress:
 *                 type: string
 *                 example: "Updated Site Address, Firozabad"
 *               description:
 *                 type: string
 *                 example: "Updated description for masonry work"
 *               bookingDate:
 *                 type: string
 *                 format: date
 *                 example: "2026-12-26"
 *               requirements:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     categoryId:
 *                       type: integer
 *                       example: 1
 *                     requiredQuantity:
 *                       type: integer
 *                       example: 5
 *     responses:
 *       200:
 *         description: Booking updated successfully
 *       400:
 *         description: Validation error
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Access denied
 *       404:
 *         description: Booking not found or access denied
 */
router.patch(
    '/bookings/:id',
    authenticate,
    authorize('ADMIN', 'EXECUTIVE', 'CUSTOMER'),
    validateId,
    validateBookingUpdate,
    BookingController.updateBooking
);

/**
 * @swagger
 * /api/bookings/{id}/status:
 *   patch:
 *     summary: Update booking status
 *     tags: [Booking]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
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
 *               - status
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [PENDING, CONFIRMED, IN_PROGRESS, COMPLETED, CANCELLED]
 *                 example: "CONFIRMED"
 *     responses:
 *       200:
 *         description: Booking status updated successfully
 *       400:
 *         description: Validation error
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Admin, Executive access restricted
 *       404:
 *         description: Booking not found or access denied
 */
router.patch(
    '/bookings/:id/status',
    authenticate,
    authorize('ADMIN', 'EXECUTIVE'),
    validateId,
    validateBookingStatus,
    BookingController.updateBookingStatus
);

/**
 * @swagger
 * /api/bookings/{id}/assign-executive:
 *   patch:
 *     summary: Admin assigns an Executive to a booking
 *     tags: [Booking]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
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
 *               - executiveId
 *             properties:
 *               executiveId:
 *                 type: integer
 *                 example: 5
 *     responses:
 *       200:
 *         description: Executive assigned successfully
 *       400:
 *         description: Validation error
 *       401:
 *         description: Authentication required
 *       403:
 *         description: ADMIN only
 *       404:
 *         description: Booking not found
 *       409:
 *         description: Cannot assign Executive to a completed or cancelled booking
 */
router.patch(
    '/bookings/:id/assign-executive',
    authenticate,
    authorize('ADMIN'),
    validateId,
    validateAssignExecutive,
    BookingController.assignExecutive
);

module.exports = router;