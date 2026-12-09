const express = require('express');
const rateLimit = require('express-rate-limit');
const PasswordResetController = require('../controllers/PasswordResetController');
const {
    validateForgotPassword,
    validateResetPassword
} = require('../middlewares/validation.middleware');

const router = express.Router();

// Rate limiting for forgot password (3 attempts per minute per IP)
const forgotPasswordLimiter = rateLimit({
    windowMs: 60 * 1000, // 1 minute
    max: 3, // limit each IP to 3 requests per windowMs
    message: {
        success: false,
        message: 'Too many password reset requests, please try again later.'
    },
    standardHeaders: true,
    legacyHeaders: false
});

/**
 * @swagger
 * tags:
 *   name: Password Reset
 *   description: Password reset and recovery
 */

/**
 * @swagger
 * /api/auth/forgot-password:
 *   post:
 *     summary: Request password reset link
 *     tags: [Password Reset]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *             properties:
 *               email:
 *                 type: string
 *                 example: rahul@gmail.com
 *     responses:
 *       200:
 *         description: Reset instructions sent (if account exists)
 *       400:
 *         description: Validation error
 */
router.post(
    '/forgot-password',
    forgotPasswordLimiter,
    validateForgotPassword,
    PasswordResetController.forgotPassword
);

/**
 * @swagger
 * /api/auth/reset-password:
 *   post:
 *     summary: Reset password using reset token
 *     tags: [Password Reset]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - token
 *               - password
 *             properties:
 *               token:
 *                 type: string
 *                 example: "eyJhbGciOiJIUzI1NiIs..."
 *               password:
 *                 type: string
 *                 example: "NewPass@123"
 *     responses:
 *       200:
 *         description: Password reset successful
 *       400:
 *         description: Invalid or expired token, or validation error
 */
router.post(
    '/reset-password',
    validateResetPassword,
    PasswordResetController.resetPassword
);

module.exports = router;