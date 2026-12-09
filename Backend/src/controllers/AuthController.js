const AuthService = require('../services/AuthService');
const { catchAsync, AppError } = require('../middlewares/error.middleware');

class AuthController {

    static signup = catchAsync(async (req, res) => {
        const { name, email, password, phone } = req.body;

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
    });

    static login = catchAsync(async (req, res) => {
        const { email, password } = req.body;

        const result = await AuthService.login(email, password);

        return res.status(200).json({
            success: true,
            message: 'Login successful',
            data: result
        });
    });

    static getProfile = catchAsync(async (req, res) => {
        return res.status(200).json({
            success: true,
            message: 'Profile fetched successfully',
            data: {
                user: req.user
            }
        });
    });
}

module.exports = AuthController;