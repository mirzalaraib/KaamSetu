const AuthService = require('../services/AuthService');

class AuthController {

    static async signup(req, res) {
        try {
            const { name, email, password, phone } = req.body;

            // Basic validation
            if (!name || !email || !password) {
                return res.status(400).json({
                    success: false,
                    message: 'Name, email and password are required'
                });
            }

            const user = await AuthService.signup({
                name,
                email,
                password,
                phone
            });

            return res.status(201).json({
                success: true,
                message: 'Registration successful',
                data: user
            });

        } catch (error) {
            return res.status(
                error.message === 'Email already registered' ? 409 : 500
            ).json({
                success: false,
                message: error.message
            });
        }
    }

    static async login(req, res) {
        try {
            const { email, password } = req.body;

            if (!email || !password) {
                return res.status(400).json({
                    success: false,
                    message: 'Email and password are required'
                });
            }

            const result = await AuthService.login(email, password);

            return res.status(200).json({
                success: true,
                message: 'Login successful',
                data: result
            });

        } catch (error) {
            const statusCode =
                error.message === 'Your account is inactive' ? 403 : 401;

            return res.status(statusCode).json({
                success: false,
                message: error.message
            });
        }
    }

    static async getProfile(req, res) {
        try {
            return res.status(200).json({
                success: true,
                message: 'Profile fetched successfully',
                data: {
                    user: req.user
                }
            });
        } catch (error) {
            return res.status(500).json({
                success: false,
                message: 'Internal server error'
            });
        }
    }
}

module.exports = AuthController;