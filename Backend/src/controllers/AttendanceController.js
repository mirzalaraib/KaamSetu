const AttendanceService = require('../services/AttendanceService');
const { catchAsync, AppError } = require('../middlewares/error.middleware');

class AttendanceController {

    static markAttendance = catchAsync(async (req, res) => {
        const { bookingId, labourId } = req.params;
        const { status, attendanceDate, checkIn, checkOut, remarks } = req.body;

        const result = await AttendanceService.markAttendance(
            bookingId,
            labourId,
            { status, attendanceDate, checkIn, checkOut, remarks },
            req.user
        );

        return res.status(201).json({
            success: true,
            message: result.message,
            data: result
        });
    });

    static getAttendanceByBookingLabour = catchAsync(async (req, res) => {
        const { bookingId, labourId } = req.params;

        const result = await AttendanceService.getAttendanceByBookingLabour(
            bookingId,
            labourId,
            req.user
        );

        return res.status(200).json({
            success: true,
            message: 'Attendance records fetched successfully',
            data: result
        });
    });

    static getAttendanceByBooking = catchAsync(async (req, res) => {
        const { bookingId } = req.params;

        const result = await AttendanceService.getAttendanceByBooking(
            bookingId,
            req.user
        );

        return res.status(200).json({
            success: true,
            message: 'Attendance records fetched successfully',
            data: result
        });
    });

    static getAllAttendance = catchAsync(async (req, res) => {
        const {
            page, limit, status, attendanceDate, bookingId, labourId
        } = req.query;

        const result = await AttendanceService.getAllAttendance(req.user, {
            page,
            limit,
            status,
            attendanceDate,
            bookingId,
            labourId
        });

        return res.status(200).json({
            success: true,
            message: 'Attendance records fetched successfully',
            ...result
        });
    });

    static updateAttendance = catchAsync(async (req, res) => {
        const { id } = req.params;
        const { status, attendanceDate, checkIn, checkOut, remarks } = req.body;

        const result = await AttendanceService.updateAttendance(
            id,
            { status, attendanceDate, checkIn, checkOut, remarks },
            req.user
        );

        return res.status(200).json({
            success: true,
            message: result.message,
            data: result
        });
    });
}

module.exports = AttendanceController;