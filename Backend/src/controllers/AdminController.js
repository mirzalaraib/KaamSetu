const AdminService = require('../services/AdminService');
const { catchAsync, AppError } = require('../middlewares/error.middleware');

class AdminController {

    static createExecutive = catchAsync(async (req, res) => {
        const { name, email, password, phone } = req.body;

        const executive = await AdminService.createExecutive({
            name,
            email,
            password,
            phone
        });

        return res.status(201).json({
            success: true,
            message: 'Executive created successfully',
            data: executive
        });
    });

    static getAllExecutives = catchAsync(async (req, res) => {
        const executives = await AdminService.getAllExecutives();

        return res.status(200).json({
            success: true,
            message: 'Executives fetched successfully',
            count: executives.length,
            data: executives
        });
    });

    static getExecutiveById = catchAsync(async (req, res) => {
        const { id } = req.params;

        const executive = await AdminService.getExecutiveById(id);

        if (!executive) {
            throw new AppError('Executive not found', 404);
        }

        return res.status(200).json({
            success: true,
            message: 'Executive details fetched successfully',
            data: executive
        });
    });

    static updateExecutiveStatus = catchAsync(async (req, res) => {
        const { id } = req.params;
        const { isActive } = req.body;

        const executive = await AdminService.updateExecutiveStatus(
            id,
            isActive
        );

        if (!executive) {
            throw new AppError('Executive not found', 404);
        }

        return res.status(200).json({
            success: true,
            message: `Executive ${isActive ? 'activated' : 'deactivated'} successfully`,
            data: executive
        });
    });
}

module.exports = AdminController;