const { validationResult, body, param, query } = require('express-validator');

/**
 * Middleware to check validation results and return 400 if any errors found
 */
const handleValidationErrors = (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({
            success: false,
            message: 'Validation failed',
            errors: errors.array().map(err => ({
                field: err.param,
                message: err.msg
            }))
        });
    }
    next();
};

/**
 * Validation rules for user registration
 */
const validateSignup = [
    body('name')
        .trim()
        .notEmpty().withMessage('Name is required')
        .isLength({ min: 2, max: 100 }).withMessage('Name must be between 2 and 100 characters'),
    body('email')
        .trim()
        .notEmpty().withMessage('Email is required')
        .isEmail().withMessage('Please provide a valid email address')
        .normalizeEmail(),
    body('password')
        .notEmpty().withMessage('Password is required')
        .isLength({ min: 6, max: 128 }).withMessage('Password must be between 6 and 128 characters')
        .matches(/[A-Z]/).withMessage('Password must contain at least one uppercase letter')
        .matches(/[a-z]/).withMessage('Password must contain at least one lowercase letter')
        .matches(/[0-9]/).withMessage('Password must contain at least one number'),
    body('phone')
        .optional()
        .isMobilePhone('any').withMessage('Please provide a valid phone number'),
    handleValidationErrors
];

/**
 * Validation rules for user login
 */
const validateLogin = [
    body('email')
        .trim()
        .notEmpty().withMessage('Email is required')
        .isEmail().withMessage('Please provide a valid email address')
        .normalizeEmail(),
    body('password')
        .notEmpty().withMessage('Password is required'),
    handleValidationErrors
];

/**
 * Validation rules for forgot password
 */
const validateForgotPassword = [
    body('email')
        .trim()
        .notEmpty().withMessage('Email is required')
        .isEmail().withMessage('Please provide a valid email address')
        .normalizeEmail(),
    handleValidationErrors
];

/**
 * Validation rules for reset password
 */
const validateResetPassword = [
    body('token')
        .notEmpty().withMessage('Reset token is required'),
    body('password')
        .notEmpty().withMessage('Password is required')
        .isLength({ min: 6, max: 128 }).withMessage('Password must be between 6 and 128 characters')
        .matches(/[A-Z]/).withMessage('Password must contain at least one uppercase letter')
        .matches(/[a-z]/).withMessage('Password must contain at least one lowercase letter')
        .matches(/[0-9]/).withMessage('Password must contain at least one number'),
    handleValidationErrors
];

/**
 * Validation rules for executive ID parameter
 */
const validateExecutiveId = [
    param('id')
        .isInt({ min: 1 }).withMessage('Executive ID must be a positive integer'),
    handleValidationErrors
];

/**
 * Validation rules for executive status update
 */
const validateExecutiveStatus = [
    param('id')
        .isInt({ min: 1 }).withMessage('Executive ID must be a positive integer'),
    body('isActive')
        .isBoolean().withMessage('isActive must be a boolean value'),
    handleValidationErrors
];

module.exports = {
    validateSignup,
    validateLogin,
    validateForgotPassword,
    validateResetPassword,
    validateExecutiveId,
    validateExecutiveStatus,
    handleValidationErrors
};