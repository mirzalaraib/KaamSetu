const BookingService = require('../services/BookingService');
const { catchAsync, AppError } = require('../middlewares/error.middleware');

class BookingController {

    static createBooking = catchAsync(async (req, res) => {
        const { bookingDate, siteAddress, description, requirements, customerId } = req.body;

        const booking = await BookingService.createBooking({
            bookingDate,
            siteAddress,
            description,
            requirements,
            customerId
        }, req.user);

        return res.status(201).json({
            success: true,
            message: 'Booking created successfully',
            data: booking
        });
    });

    static getAllBookings = catchAsync(async (req, res) => {
        const {
            page, limit, status, customerId, executiveId, fromDate, toDate
        } = req.query;

        const result = await BookingService.getAllBookings(req.user, {
            page,
            limit,
            status,
            customerId,
            executiveId,
            fromDate,
            toDate
        });

        return res.status(200).json({
            success: true,
            message: 'Bookings fetched successfully',
            ...result
        });
    });

    static getBookingById = catchAsync(async (req, res) => {
        const { id } = req.params;

        const booking = await BookingService.getBookingById(id, req.user);

        if (!booking) {
            throw new AppError('Booking not found or you do not have permission to access this booking', 404);
        }

        return res.status(200).json({
            success: true,
            message: 'Booking fetched successfully',
            data: booking
        });
    });

    static updateBooking = catchAsync(async (req, res) => {
        const { id } = req.params;
        const { siteAddress, description, bookingDate, requirements } = req.body;

        const booking = await BookingService.updateBooking(id, {
            siteAddress,
            description,
            bookingDate,
            requirements
        }, req.user);

        return res.status(200).json({
            success: true,
            message: 'Booking updated successfully',
            data: booking
        });
    });

    static updateBookingStatus = catchAsync(async (req, res) => {
        const { id } = req.params;
        const { status } = req.body;

        const result = await BookingService.updateBookingStatus(id, { status }, req.user);

        return res.status(200).json({
            success: true,
            message: result.message,
            data: {
                id: result.id,
                status: result.status
            }
        });
    });

    static assignExecutive = catchAsync(async (req, res) => {
        const { id } = req.params;
        const { executiveId } = req.body;

        const result = await BookingService.assignExecutive(id, { executiveId }, req.user);

        return res.status(200).json({
            success: true,
            message: result.message,
            data: {
                id: result.id,
                executiveId: result.executiveId,
                executiveName: result.executiveName
            }
        });
    });
}

module.exports = BookingController;