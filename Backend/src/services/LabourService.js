const { AppDataSource } = require('../config/database');
const { AppError } = require('../middlewares/error.middleware');

class LabourService {

    /**
     * Onboard a new labourer
     * ADMIN: can specify executiveId (must be existing EXECUTIVE)
     * EXECUTIVE: executiveId auto-set from req.user.id
     */
    static async createLabour(data, user) {
        const labourRepository = AppDataSource.getRepository('Labour');
        const categoryRepository = AppDataSource.getRepository('LabourCategory');
        const userRepository = AppDataSource.getRepository('User');

        const { name, phone, address, dailyWage, categoryId, executiveId } = data;

        // Normalize phone number
        const normalizedPhone = phone.replace(/\s/g, '');

        // Validate category exists AND is active
        const category = await categoryRepository.findOne({
            where: { id: Number(categoryId), isActive: true }
        });

        if (!category) {
            throw new AppError('Invalid or inactive labour category', 400);
        }

        // Determine executiveId based on role
        let assignedExecutiveId;
        if (user.role === 'EXECUTIVE') {
            assignedExecutiveId = user.id;
        } else if (user.role === 'ADMIN') {
            if (!executiveId) {
                throw new AppError('Executive ID is required for Admin', 400);
            }
            const executive = await userRepository.findOne({
                where: { id: Number(executiveId), role: 'EXECUTIVE' }
            });
            if (!executive) {
                throw new AppError('Invalid executive: user not found or not an EXECUTIVE', 400);
            }
            assignedExecutiveId = Number(executiveId);
        } else {
            throw new AppError('Unauthorized role for labour creation', 403);
        }

        // Check for duplicate phone number (normalized)
        const existingLabour = await labourRepository.findOne({
            where: { phone: normalizedPhone }
        });

        if (existingLabour) {
            throw new AppError('A labourer with this phone number already exists', 409);
        }

        const labour = labourRepository.create({
            name: name.trim(),
            phone: normalizedPhone,
            address: address ? address.trim() : null,
            dailyWage: parseFloat(dailyWage),
            categoryId: Number(categoryId),
            executiveId: assignedExecutiveId,
            isAvailable: true,
            isActive: true
        });

        const savedLabour = await labourRepository.save(labour);

        return {
            id: savedLabour.id,
            name: savedLabour.name,
            phone: savedLabour.phone,
            address: savedLabour.address,
            dailyWage: savedLabour.dailyWage,
            isAvailable: savedLabour.isAvailable,
            isActive: savedLabour.isActive,
            categoryId: savedLabour.categoryId,
            executiveId: savedLabour.executiveId,
            createdAt: savedLabour.createdAt,
            updatedAt: savedLabour.updatedAt
        };
    }

    static async getAllLabours(user, { page = 1, limit = 10, categoryId, isAvailable, isActive }) {
        const labourRepository = AppDataSource.getRepository('Labour');

        const where = {};

        if (user.role === 'EXECUTIVE') {
            where.executiveId = user.id;
        }

        if (categoryId !== undefined) {
            where.categoryId = Number(categoryId);
        }
        if (isAvailable !== undefined) {
            where.isAvailable = isAvailable === true || isAvailable === 'true';
        }
        if (isActive !== undefined) {
            where.isActive = isActive === true || isActive === 'true';
        }

        const skip = (page - 1) * limit;

        const [labours, total] = await labourRepository.findAndCount({
            where,
            select: {
                id: true,
                name: true,
                phone: true,
                address: true,
                dailyWage: true,
                isAvailable: true,
                isActive: true,
                categoryId: true,
                executiveId: true,
                createdAt: true,
                updatedAt: true
            },
            skip,
            take: limit,
            order: {
                createdAt: 'DESC'
            }
        });

        const totalPages = Math.ceil(total / limit);

        return {
            data: labours,
            pagination: {
                page: Number(page),
                limit: Number(limit),
                total,
                totalPages
            }
        };
    }

    static async getLabourById(id, user) {
        const labourRepository = AppDataSource.getRepository('Labour');

        const where = { id: Number(id) };

        if (user.role === 'EXECUTIVE') {
            where.executiveId = user.id;
        }

        const labour = await labourRepository.findOne({
            where,
            select: {
                id: true,
                name: true,
                phone: true,
                address: true,
                dailyWage: true,
                isAvailable: true,
                isActive: true,
                categoryId: true,
                executiveId: true,
                createdAt: true,
                updatedAt: true
            }
        });

        return labour;
    }

    static async updateLabour(id, data, user) {
        const labourRepository = AppDataSource.getRepository('Labour');
        const categoryRepository = AppDataSource.getRepository('LabourCategory');

        const where = { id: Number(id) };

        if (user.role === 'EXECUTIVE') {
            where.executiveId = user.id;
        }

        const labour = await labourRepository.findOne({ where });

        if (!labour) {
            throw new AppError('Labourer not found or you do not have permission to access this labourer', 404);
        }

        if (data.categoryId !== undefined) {
            const category = await categoryRepository.findOne({
                where: { id: Number(data.categoryId), isActive: true }
            });
            if (!category) {
                throw new AppError('Invalid or inactive labour category', 400);
            }
            labour.categoryId = Number(data.categoryId);
        }

        if (data.name !== undefined) labour.name = data.name.trim();
        if (data.phone !== undefined) labour.phone = data.phone.replace(/\s/g, '');
        if (data.dailyWage !== undefined) labour.dailyWage = parseFloat(data.dailyWage);
        if (data.address !== undefined) labour.address = data.address.trim() || null;

        const updatedLabour = await labourRepository.save(labour);

        return {
            id: updatedLabour.id,
            name: updatedLabour.name,
            phone: updatedLabour.phone,
            address: updatedLabour.address,
            dailyWage: updatedLabour.dailyWage,
            isAvailable: updatedLabour.isAvailable,
            isActive: updatedLabour.isActive,
            categoryId: updatedLabour.categoryId,
            executiveId: updatedLabour.executiveId,
            createdAt: updatedLabour.createdAt,
            updatedAt: updatedLabour.updatedAt
        };
    }

    static async updateLabourStatus(id, { isActive }, user) {
        const labourRepository = AppDataSource.getRepository('Labour');

        const where = { id: Number(id) };

        if (user.role === 'EXECUTIVE') {
            where.executiveId = user.id;
        }

        const labour = await labourRepository.findOne({ where });

        if (!labour) {
            throw new AppError('Labourer not found or you do not have permission to access this labourer', 404);
        }

        labour.isActive = isActive;
        const updatedLabour = await labourRepository.save(labour);

        return {
            id: updatedLabour.id,
            name: updatedLabour.name,
            isActive: updatedLabour.isActive,
            message: `Labourer ${isActive ? 'activated' : 'deactivated'} successfully`
        };
    }

    static async updateLabourAvailability(id, { isAvailable }, user) {
        const labourRepository = AppDataSource.getRepository('Labour');

        const where = { id: Number(id) };

        if (user.role === 'EXECUTIVE') {
            where.executiveId = user.id;
        }

        const labour = await labourRepository.findOne({ where });

        if (!labour) {
            throw new AppError('Labourer not found or you do not have permission to access this labourer', 404);
        }

        labour.isAvailable = isAvailable;
        const updatedLabour = await labourRepository.save(labour);

        return {
            id: updatedLabour.id,
            name: updatedLabour.name,
            isAvailable: updatedLabour.isAvailable,
            message: `Labourer marked as ${isAvailable ? 'available' : 'unavailable'}`
        };
    }
}

module.exports = LabourService
