const express = require('express');
const AttendanceController = require('../controllers/AttendanceController');
const authenticate = require('../middlewares/auth.middleware');
const authorize = require('../middlewares/role.middleware');
const {
    validateId,
    validateAttendanceCreate,
    validateAttendanceUpdate
} = require('../middlewares/validation.middleware');

const router = express.Router();

/**
 * @swagger
 * tags:
 *   name: Attendance
 *   description: Attendance tracking for labour assignments
 */

/**
 * @swagger
 * /api/bookings/{bookingId}/labours/{labourId}/attendance:
 *   post:
 *     summary: Mark attendance for a labourer
 *     tags: [Attendance]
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
 *               - attendanceDate
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [PRESENT, ABSENT, HALF_DAY]
 *                 example: "PRESENT"
 *               attendanceDate:
 *                 type: string
 *                 format: date
 *                 example: "2026-12-25"
 *               checkIn:
 *                 type: string
 *                 example: "09:00"
 *               checkOut:
 *                 type: string
 *                 example: "17:00"
 *               remarks:
 *                 type: string
 *                 example: "Completed masonry work"
 *     responses:
 *       201:
 *         description: Attendance marked successfully
 *       400:
 *         description: Validation error
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Admin or Executive access required
 *       404:
 *         description: Booking or labour assignment not found
 */
router.post(
    '/bookings/:bookingId/labours/:labourId/attendance',
    authenticate,
    authorize('ADMIN', 'EXECUTIVE'),
    validateAttendanceCreate,
    AttendanceController.markAttendance
);

/**
 * @swagger
 * /api/bookings/{bookingId}/labours/{labourId}/attendance:
 *   get:
 *     summary: Get attendance records for a labour assignment
 *     tags: [Attendance]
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
 *         description: Attendance records fetched successfully
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Access denied
 *       404:
 *         description: Booking or labour assignment not found
 */
router.get(
    '/bookings/:bookingId/labours/:labourId/attendance',
    authenticate,
    authorize('ADMIN', 'EXECUTIVE', 'CUSTOMER'),
    validateId,
    AttendanceController.getAttendanceByBookingLabour
);

/**
 * @swagger
 * /api/bookings/{bookingId}/attendance:
 *   get:
 *     summary: Get all attendance records for a booking
 *     tags: [Attendance]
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
 *         description: Attendance records fetched successfully
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Access denied
 *       404:
 *         description: Booking not found
 */
router.get(
    '/bookings/:bookingId/attendance',
    authenticate,
    authorize('ADMIN', 'EXECUTIVE', 'CUSTOMER'),
    validateId,
    AttendanceController.getAttendanceByBooking
);

/**
 * @swagger
 * /api/attendance:
 *   get:
 *     summary: List all attendance records with pagination and filters
 *     tags: [Attendance]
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
 *           enum: [PRESENT, ABSENT, HALF_DAY]
 *         description: Filter by attendance status
 *       - in: query
 *         name: attendanceDate
 *         schema:
 *           type: string
 *           format: date
 *         description: Filter by attendance date
 *       - in: query
 *         name: bookingId
 *         schema:
 *           type: integer
 *         description: Filter by booking ID
 *     responses:
 *       200:
 *         description: Attendance records fetched successfully
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Admin or Executive access required
 */
router.get(
    '/attendance',
    authenticate,
    authorize('ADMIN', 'EXECUTIVE'),
    AttendanceController.getAllAttendance
);

/**
 * @swagger
 * /api/attendance/{id}:
 *   patch:
 *     summary: Update an attendance record
 *     tags: [Attendance]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Attendance record ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [PRESENT, ABSENT, HALF_DAY]
 *                 example: "PRESENT"
 *               attendanceDate:
 *                 type: string
 *                 format: date
 *                 example: "2026-12-25"
 *               checkIn:
 *                 type: string
 *                 example: "09:00"
 *               checkOut:
 *                 type: string
 *                 example: "17:00"
 *               remarks:
 *                 type: string
 *                 example: "Updated remarks"
 *     responses:
 *       200:
 *         description: Attendance record updated successfully
 *       400:
 *         description: Validation error
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Admin or Executive access required
 *       404:
 *         description: Attendance record not found
 */
router.patch(
    '/attendance/:id',
    authenticate,
    authorize('ADMIN', 'EXECUTIVE'),
    validateId,
    validateAttendanceUpdate,
    AttendanceController.updateAttendance
);

module.exports = router;