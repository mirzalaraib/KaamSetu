const AdminService = require('../services/AdminService');

class AdminController {

    static async createExecutive(req, res) {
        try {
            const { name, email, password, phone } = req.body;

            // Validate required fields
            if (!name || !email || !password) {
                return res.status(400).json({
                    success: false,
                    message: 'Name, email and password are required'
                });
            }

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

        } catch (error) {

            const statusCode =
                error.message === 'Email already registered' ? 409 : 500;

            return res.status(statusCode).json({
                success: false,
                message: error.message
            });
        }
    }

    static async getAllExecutives(req, res) {
        try {
            const executives = await AdminService.getAllExecutives();

            return res.status(200).json({
                success: true,
                message: 'Executives fetched successfully',
                count: executives.length,
                data: executives
            });

        } catch (error) {
            console.error('Get Executives Error:', error);

            return res.status(500).json({
                success: false,
                message: 'Internal server error'
            });
        }
    }

    static async getExecutiveById(req, res) {
        try {
            const { id } = req.params;

            // Validate Executive ID
            if (!Number.isInteger(Number(id)) || Number(id) <= 0) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid Executive ID'
                });
            }

            const executive = await AdminService.getExecutiveById(id);

            // Check whether Executive exists
            if (!executive) {
                return res.status(404).json({
                    success: false,
                    message: 'Executive not found'
                });
            }

            return res.status(200).json({
                success: true,
                message: 'Executive details fetched successfully',
                data: executive
            });

        } catch (error) {
            console.error('Get Executive Error:', error);

            return res.status(500).json({
                success: false,
                message: 'Internal server error'
            });
        }
    }

    static async updateExecutiveStatus(req, res) {
        try {
            const { id } = req.params;
            const { isActive } = req.body;

            // Validate Executive ID
            if (!Number.isInteger(Number(id)) || Number(id) <= 0) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid Executive ID'
                });
            }

            // Validate status
            if (typeof isActive !== 'boolean') {
                return res.status(400).json({
                    success: false,
                    message: 'isActive must be a boolean value'
                });
            }

            const executive = await AdminService.updateExecutiveStatus(
                id,
                isActive
            );

            if (!executive) {
                return res.status(404).json({
                    success: false,
                    message: 'Executive not found'
                });
            }

            return res.status(200).json({
                success: true,
                message: `Executive ${isActive ? 'activated' : 'deactivated'} successfully`,
                data: executive
            });

        } catch (error) {
            console.error('Update Executive Status Error:', error);

            return res.status(500).json({
                success: false,
                message: 'Internal server error'
            });
        }
    }
}

module.exports = AdminController;