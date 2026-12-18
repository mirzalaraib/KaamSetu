const LabourCategoryService = require('../services/LabourCategoryService');
const { catchAsync, AppError } = require('../middlewares/error.middleware');

class LabourCategoryController {

    static createCategory = catchAsync(async (req, res) => {
        const { name, description } = req.body;

        const category = await LabourCategoryService.createCategory({
            name,
            description
        });

        return res.status(201).json({
            success: true,
            message: 'Labour category created successfully',
            data: category
        });
    });

    static getAllCategories = catchAsync(async (req, res) => {
        const categories = await LabourCategoryService.getAllCategories();

        return res.status(200).json({
            success: true,
            message: 'Labour categories fetched successfully',
            count: categories.length,
            data: categories
        });
    });

    static getCategoryById = catchAsync(async (req, res) => {
        const { id } = req.params;

        const category = await LabourCategoryService.getCategoryById(id);

        if (!category) {
            throw new AppError('Labour category not found', 404);
        }

        return res.status(200).json({
            success: true,
            message: 'Labour category fetched successfully',
            data: category
        });
    });

    static updateCategory = catchAsync(async (req, res) => {
        const { id } = req.params;
        const { name, description } = req.body;

        const category = await LabourCategoryService.updateCategory(id, {
            name,
            description
        });

        return res.status(200).json({
            success: true,
            message: 'Labour category updated successfully',
            data: category
        });
    });

    static deleteCategory = catchAsync(async (req, res) => {
        const { id } = req.params;

        const result = await LabourCategoryService.deleteCategory(id);

        return res.status(200).json({
            success: true,
            message: result.message,
            data: { id: result.id }
        });
    });
}

module.exports = LabourCategoryController;