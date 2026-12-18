const LabourAssignmentService = require('../services/LabourAssignmentService');
const { catchAsync, AppError } = require('../middlewares/error.middleware');

class LabourAssignmentController {

    static assignLabour = catchAsync(async (req, res) => {
        const { bookingId } = req.params;
        const { labourId, agreedDailyWage } = req.body;

        const result = await LabourAssignmentService.assignLabour(
            bookingId,
            { labourId, agreedDailyWage },
            req.user
        );

        return res.status(201).json({
            success: true,
            message: result.message,
            data: result
        });
    });

    static getAssignedLabours = catchAsync(async (req, res) => {
        const { bookingId } = req.params;

        const result = await LabourAssignmentService.getAssignedLabours(
            bookingId,
            req.user
        );

        return res.status(200).json({
            success: true,
            message: 'Assigned labourers fetched successfully',
            data: result
        });
    });

    static getAssignmentDetails = catchAsync(async (req, res) => {
        const { bookingId, labourId } = req.params;

        const result = await LabourAssignmentService.getAssignmentDetails(
            bookingId,
            labourId,
            req.user
        );

        return res.status(200).json({
            success: true,
            message: 'Labour assignment fetched successfully',
            data: result
        });
    });

    static updateAssignment = catchAsync(async (req, res) => {
        const { bookingId, labourId } = req.params;
        const { agreedDailyWage } = req.body;

        const result = await LabourAssignmentService.updateAssignment(
            bookingId,
            labourId,
            { agreedDailyWage },
            req.user
        );

        return res.status(200).json({
            success: true,
            message: result.message,
            data: result
        });
    });

    static updateAssignmentStatus = catchAsync(async (req, res) => {
        const { bookingId, labourId } = req.params;
        const { status } = req.body;

        const result = await LabourAssignmentService.updateAssignmentStatus(
            bookingId,
            labourId,
            status,
            req.user
        );

        return res.status(200).json({
            success: true,
            message: result.message,
            data: result
        });
    });

    static removeAssignment = catchAsync(async (req, res) => {
        const { bookingId, labourId } = req.params;

        const result = await LabourAssignmentService.removeAssignment(
            bookingId,
            labourId,
            req.user
        );

        return res.status(200).json({
            success: true,
            message: result.message,
            data: result
        });
    });
}

module.exports = LabourAssignmentController;