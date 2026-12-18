const LabourService = require('../services/LabourService');
const { catchAsync, AppError } = require('../middlewares/error.middleware');

class LabourController {

    static createLabour = catchAsync(async (req, res) => {
        const { name, phone, address, dailyWage, categoryId, executiveId } = req.body;

        const labour = await LabourService.createLabour({
            name,
            phone,
            address,
            dailyWage,
            categoryId,
            executiveId
        }, req.user);

        return res.status(201).json({
            success: true,
            message: 'Labourer onboarded successfully',
            data: labour
        });
    });

    static getAllLabours = catchAsync(async (req, res) => {
        const { page, limit, categoryId, isAvailable, isActive } = req.query;

        const result = await LabourService.getAllLabours(req.user, {
            page,
            limit,
            categoryId,
            isAvailable,
            isActive
        });

        return res.status(200).json({
            success: true,
            message: 'Labourers fetched successfully',
            ...result
        });
    });

    static getLabourById = catchAsync(async (req, res) => {
        const { id } = req.params;

        const labour = await LabourService.getLabourById(id, req.user);

        if (!labour) {
            throw new AppError('Labourer not found or you do not have permission to access this labourer', 404);
        }

        return res.status(200).json({
            success: true,
            message: 'Labourer fetched successfully',
            data: labour
        });
    });

    static updateLabour = catchAsync(async (req, res) => {
        const { id } = req.params;
        const { name, phone, address, dailyWage, categoryId } = req.body;

        const labour = await LabourService.updateLabour(id, {
            name,
            phone,
            address,
            dailyWage,
            categoryId
        }, req.user);

        return res.status(200).json({
            success: true,
            message: 'Labourer updated successfully',
            data: labour
        });
    });

    static updateLabourStatus = catchAsync(async (req, res) => {
        const { id } = req.params;
        const { isActive } = req.body;

        const result = await LabourService.updateLabourStatus(id, { isActive }, req.user);

        return res.status(200).json({
            success: true,
            message: result.message,
            data: {
                id: result.id,
                name: result.name,
                isActive: result.isActive
            }
        });
    });

    static updateLabourAvailability = catchAsync(async (req, res) => {
        const { id } = req.params;
        const { isAvailable } = req.body;

        const result = await LabourService.updateLabourAvailability(id, { isAvailable }, req.user);

        return res.status(200).json({
            success: true,
            message: result.message,
            data: {
                id: result.id,
                name: result.name,
                isAvailable: result.isAvailable
            }
        });
    });
}

module.exports = LabourController;