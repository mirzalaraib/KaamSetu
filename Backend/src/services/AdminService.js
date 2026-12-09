const { AppDataSource } = require('../config/database');
const bcrypt = require('bcryptjs');

class AdminService {

    static async createExecutive(userData) {

        const userRepository = AppDataSource.getRepository('User');

        const { name, email, password, phone } = userData;

        // Check whether email already exists
        const existingUser = await userRepository.findOne({
            where: { email }
        });

        if (existingUser) {
            throw new Error('Email already registered');
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 12);

        // Create Executive
        const executive = userRepository.create({
            name,
            email,
            password: hashedPassword,
            phone,
            role: 'EXECUTIVE',
            isActive: true
        });

        const savedExecutive = await userRepository.save(executive);

        // Return safe user details
        return {
            id: savedExecutive.id,
            name: savedExecutive.name,
            email: savedExecutive.email,
            phone: savedExecutive.phone,
            role: savedExecutive.role
        };
    }

    static async getAllExecutives() {
        const userRepository = AppDataSource.getRepository('User');

        const executives = await userRepository.find({
            where: {
                role: 'EXECUTIVE'
            },
            select: {
                id: true,
                name: true,
                email: true,
                phone: true,
                role: true,
                isActive: true,
                createdAt: true
            },
            order: {
                createdAt: 'DESC'
            }
        });

        return executives;
    }

    static async getExecutiveById(id) {

        const userRepository = AppDataSource.getRepository('User');

        const executive = await userRepository.findOne({
            where: {
                id: Number(id),
                role: 'EXECUTIVE'
            },
            select: {
                id: true,
                name: true,
                email: true,
                phone: true,
                role: true,
                isActive: true,
                createdAt: true,
                updatedAt: true
            }
        });

        return executive;
    }

    static async updateExecutiveStatus(id, isActive) {

        const userRepository = AppDataSource.getRepository('User');

        // Find Executive by ID
        const executive = await userRepository.findOne({
            where: {
                id: Number(id),
                role: 'EXECUTIVE'
            }
        });

        // Check whether Executive exists
        if (!executive) {
            return null;
        }

        // Update account status
        executive.isActive = isActive;

        const updatedExecutive = await userRepository.save(executive);

        // Return safe details
        return {
            id: updatedExecutive.id,
            name: updatedExecutive.name,
            email: updatedExecutive.email,
            phone: updatedExecutive.phone,
            role: updatedExecutive.role,
            isActive: updatedExecutive.isActive
        };
    }
}

module.exports = AdminService;