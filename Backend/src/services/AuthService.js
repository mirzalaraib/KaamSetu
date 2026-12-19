const { AppDataSource } = require('../config/database');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { AppError } = require('../middlewares/error.middleware');

class AuthService {

    // Signup
    static async signup(userData) {
        const userRepository = AppDataSource.getRepository('User');

        const { name, email, password, phone } = userData;

        // Check existing user
        const existingUser = await userRepository.findOne({
            where: { email }
        });

        if (existingUser) {
            throw new AppError('Email already registered', 409);
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 12);

        // Create customer
        const user = userRepository.create({
            name,
            email,
            password: hashedPassword,
            phone,
            role: 'CUSTOMER'
        });

        const savedUser = await userRepository.save(user);

        return {
            id: savedUser.id,
            name: savedUser.name,
            email: savedUser.email,
            phone: savedUser.phone,
            role: savedUser.role
        };
    }

    // Login
    static async login(email, password) {
        const userRepository = AppDataSource.getRepository('User');

        const user = await userRepository.findOne({
            where: { email }
        });

        if (!user) {
            throw new AppError('Invalid email or password', 401);
        }

        // Verify password before revealing account status
        const isPasswordValid = await bcrypt.compare(
            password,
            user.password
        );

        if (!isPasswordValid) {
            throw new AppError('Invalid email or password', 401);
        }

        if (!user.isActive) {
            throw new AppError('Your account is inactive', 403);
        }

        // Generate JWT
        const token = jwt.sign(
            {
                id: user.id,
                role: user.role
            },
            process.env.JWT_SECRET,
            {
                expiresIn: '1d'
            }
        );

        return {
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                phone: user.phone,
                role: user.role
            },
            token
        };
    }
}

module.exports = AuthService;