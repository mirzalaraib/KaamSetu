const { AppDataSource } = require('../config/database');
const { AppError } = require('../middlewares/error.middleware');

class LabourCategoryService {

    /**
     * Create a new labour category
     */
    static async createCategory({ name, description }) {
        const categoryRepository = AppDataSource.getRepository('LabourCategory');

        // Check for duplicate category name (case-insensitive)
        const existingCategory = await categoryRepository.findOne({
            where: { name: name.trim() }
        });

        if (existingCategory) {
            throw new AppError('Labour category already exists', 409);
        }

        const category = categoryRepository.create({
            name: name.trim(),
            description: description ? description.trim() : null,
            isActive: true
        });

        const savedCategory = await categoryRepository.save(category);

        return {
            id: savedCategory.id,
            name: savedCategory.name,
            description: savedCategory.description,
            isActive: savedCategory.isActive,
            createdAt: savedCategory.createdAt,
            updatedAt: savedCategory.updatedAt
        };
    }

    /**
     * Get all labour categories
     */
    static async getAllCategories() {
        const categoryRepository = AppDataSource.getRepository('LabourCategory');

        const categories = await categoryRepository.find({
            select: {
                id: true,
                name: true,
                description: true,
                isActive: true,
                createdAt: true,
                updatedAt: true
            },
            order: {
                createdAt: 'DESC'
            }
        });

        return categories;
    }

    /**
     * Get a single labour category by ID
     */
    static async getCategoryById(id) {
        const categoryRepository = AppDataSource.getRepository('LabourCategory');

        const category = await categoryRepository.findOne({
            where: { id: Number(id) },
            select: {
                id: true,
                name: true,
                description: true,
                isActive: true,
                createdAt: true,
                updatedAt: true
            }
        });

        return category;
    }

    /**
     * Update a labour category
     */
    static async updateCategory(id, { name, description }) {
        const categoryRepository = AppDataSource.getRepository('LabourCategory');

        const category = await categoryRepository.findOne({
            where: { id: Number(id) }
        });

        if (!category) {
            throw new AppError('Labour category not found', 404);
        }

        // Check for duplicate name if name is being changed (case-insensitive)
        if (name && name.trim() !== category.name) {
            const existingCategory = await categoryRepository.findOne({
                where: { name: name.trim() }
            });

            if (existingCategory) {
                throw new AppError('Labour category already exists', 409);
            }
        }

        if (name) category.name = name.trim();
        if (description !== undefined) category.description = description.trim();

        const updatedCategory = await categoryRepository.save(category);

        return {
            id: updatedCategory.id,
            name: updatedCategory.name,
            description: updatedCategory.description,
            isActive: updatedCategory.isActive,
            createdAt: updatedCategory.createdAt,
            updatedAt: updatedCategory.updatedAt
        };
    }

    /**
     * Delete a labour category
     * Prevents deletion if any labourer references this category
     */
    static async deleteCategory(id) {
        const categoryRepository = AppDataSource.getRepository('LabourCategory');
        const labourRepository = AppDataSource.getRepository('Labour');

        const category = await categoryRepository.findOne({
            where: { id: Number(id) }
        });

        if (!category) {
            throw new AppError('Labour category not found', 404);
        }

        // Check if any labourer is assigned to this category
        const assignedLabours = await labourRepository.count({
            where: { category: { id: Number(id) } }
        });

        if (assignedLabours > 0) {
            throw new AppError(
                'Cannot delete category: labourers are assigned to this category',
                409
            );
        }

        await categoryRepository.remove(category);

        return {
            message: 'Labour category deleted successfully',
            id: Number(id)
        };
    }
}

module.exports = LabourCategoryService;