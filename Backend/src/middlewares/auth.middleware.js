const jwt = require('jsonwebtoken');
const { AppDataSource } = require('../config/database');

const authenticate = async (req, res, next) => {
    try {
        // 1. Get Authorization Header
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({
                success: false,
                message: 'Authentication token is required'
            });
        }

        // 2. Extract Token
        const token = authHeader.split(' ')[1];

        // 3. Verify JWT Token
        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET,
            { algorithms: ['HS256'] }
        );

        // 4. Find User in Database
        const userRepository = AppDataSource.getRepository('User');

        const user = await userRepository.findOne({
            where: {
                id: decoded.id
            }
        });

        // 5. Check User
        if (!user) {
            return res.status(401).json({
                success: false,
                message: 'User not found'
            });
        }

        if (!user.isActive) {
            return res.status(403).json({
                success: false,
                message: 'Your account is inactive'
            });
        }

        // 6. Attach User to Request
        req.user = {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role
        };

        // 7. Continue to Controller
        next();

    } catch (error) {

        if (error.name === 'TokenExpiredError') {
            return res.status(401).json({
                success: false,
                message: 'Token has expired'
            });
        }

        if (error.name === 'JsonWebTokenError') {
            return res.status(401).json({
                success: false,
                message: 'Invalid authentication token'
            });
        }

        console.error('Authentication Error:', error);

        return res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};

module.exports = authenticate;