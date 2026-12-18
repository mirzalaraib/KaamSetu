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
 * Reusable validation rules for any positive integer ID parameter
 * Can be used for Executive ID, Labour Category ID, or any other entity ID
 */
const validateId = [
    param('id')
        .isInt({ min: 1 }).withMessage('ID must be a positive integer'),
    handleValidationErrors
];

/**
 * Validation rules for executive ID parameter (kept for backward compatibility)
 */
const validateExecutiveId = validateId;

/**
 * Validation rules for executive status update
 */
const validateExecutiveStatus = [
    param('id')
        .isInt({ min: 1 }).withMessage('ID must be a positive integer'),
    body('isActive')
        .isBoolean().withMessage('isActive must be a boolean value'),
    handleValidationErrors
];

/**
 * Validation rules for creating a labour category (POST)
 * name is required
 */
const validateLabourCategoryCreate = [
    body('name')
        .trim()
        .notEmpty().withMessage('Name is required')
        .isLength({ min: 2, max: 100 }).withMessage('Name must be between 2 and 100 characters'),
    body('description')
        .optional()
        .trim()
        .isLength({ max: 500 }).withMessage('Description must not exceed 500 characters'),
    handleValidationErrors
];

/**
 * Validation rules for updating a labour category (PATCH)
 * name and description are optional, but at least one must be provided
 */
const validateLabourCategoryUpdate = [
    body('name')
        .optional()
        .trim()
        .isLength({ min: 2, max: 100 }).withMessage('Name must be between 2 and 100 characters'),
    body('description')
        .optional()
        .trim()
        .isLength({ max: 500 }).withMessage('Description must not exceed 500 characters'),
    body('name').custom((value, { req }) => {
        if (!value && !req.body.description) {
            throw new Error('At least one field (name or description) is required');
        }
        return true;
    }),
    handleValidationErrors
];

/**
 * Validation rules for creating a labourer (POST)
 */
const validateLabourCreate = [
    body('name')
        .trim()
        .notEmpty().withMessage('Name is required')
        .isLength({ min: 2, max: 100 }).withMessage('Name must be between 2 and 100 characters'),
    body('phone')
        .trim()
        .notEmpty().withMessage('Phone is required')
        .isMobilePhone('any').withMessage('Please provide a valid phone number'),
    body('dailyWage')
        .notEmpty().withMessage('Daily wage is required')
        .isDecimal().withMessage('Daily wage must be a valid number')
        .isFloat({ min: 0 }).withMessage('Daily wage must be a positive number'),
    body('categoryId')
        .notEmpty().withMessage('Category ID is required')
        .isInt({ min: 1 }).withMessage('Category ID must be a positive integer'),
    body('address')
        .optional()
        .trim()
        .isLength({ max: 500 }).withMessage('Address must not exceed 500 characters'),
    body('executiveId')
        .optional()
        .isInt({ min: 1 }).withMessage('Executive ID must be a positive integer'),
    handleValidationErrors
];

/**
 * Validation rules for updating a labourer (PATCH)
 * All fields optional, but at least one must be provided
 */
const validateLabourUpdate = [
    body('name')
        .optional()
        .trim()
        .isLength({ min: 2, max: 100 }).withMessage('Name must be between 2 and 100 characters'),
    body('phone')
        .optional()
        .trim()
        .isMobilePhone('any').withMessage('Please provide a valid phone number'),
    body('dailyWage')
        .optional()
        .isDecimal().withMessage('Daily wage must be a valid number')
        .isFloat({ min: 0 }).withMessage('Daily wage must be a positive number'),
    body('categoryId')
        .optional()
        .isInt({ min: 1 }).withMessage('Category ID must be a positive integer'),
    body('address')
        .optional()
        .trim()
        .isLength({ max: 500 }).withMessage('Address must not exceed 500 characters'),
    body('name').custom((value, { req }) => {
        const hasName = value && value.trim().length > 0;
        const hasPhone = req.body.phone && req.body.phone.trim().length > 0;
        const hasDailyWage = req.body.dailyWage !== undefined;
        const hasCategoryId = req.body.categoryId !== undefined;
        const hasAddress = req.body.address !== undefined;
        if (!hasName && !hasPhone && !hasDailyWage && !hasCategoryId && !hasAddress) {
            throw new Error('At least one field (name, phone, dailyWage, categoryId, or address) is required');
        }
        return true;
    }),
    handleValidationErrors
];

/**
 * Validation rules for labourer status update (PATCH .../status)
 */
const validateLabourStatus = [
    body('isActive')
        .isBoolean().withMessage('isActive must be a boolean value'),
    handleValidationErrors
];

/**
 * Validation rules for labourer availability update (PATCH .../availability)
 */
const validateLabourAvailability = [
    body('isAvailable')
        .isBoolean().withMessage('isAvailable must be a boolean value'),
    handleValidationErrors
];

/**
 * Validation rules for pagination and filter query parameters (GET all)
 */
const validatePagination = [
    query('page')
        .optional()
        .isInt({ min: 1 }).withMessage('Page must be a positive integer'),
    query('limit')
        .optional()
        .isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
    query('categoryId')
        .optional()
        .isInt({ min: 1 }).withMessage('Category ID must be a positive integer'),
    query('isAvailable')
        .optional()
        .isBoolean().withMessage('isAvailable must be a boolean value'),
    query('isActive')
        .optional()
        .isBoolean().withMessage('isActive must be a boolean value'),
    handleValidationErrors
];

/**
 * Validation rules for creating a booking (POST)
 */
const validateBookingCreate = [
    body('bookingDate')
        .notEmpty().withMessage('Booking date is required')
        .isISO8601().withMessage('Booking date must be a valid ISO 8601 date')
        .custom((value) => {
            const bookingDate = new Date(value);
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            if (bookingDate < today) {
                throw new Error('Booking date must be today or a future date');
            }
            return true;
        }),
    body('siteAddress')
        .trim()
        .notEmpty().withMessage('Site address is required')
        .isLength({ max: 500 }).withMessage('Site address must not exceed 500 characters'),
    body('description')
        .optional()
        .trim()
        .isLength({ max: 1000 }).withMessage('Description must not exceed 1000 characters'),
    body('requirements')
        .isArray({ min: 1 }).withMessage('Requirements must be a non-empty array'),
    body('requirements.*.categoryId')
        .isInt({ min: 1 }).withMessage('Each requirement categoryId must be a positive integer'),
    body('requirements.*.requiredQuantity')
        .isInt({ min: 1 }).withMessage('Each requirement requiredQuantity must be a positive integer'),
    body('requirements').custom((value) => {
        const categoryIds = value.map(r => r.categoryId);
        const uniqueIds = new Set(categoryIds);
        if (categoryIds.length !== uniqueIds.size) {
            throw new Error('Duplicate category IDs are not allowed in requirements');
        }
        return true;
    }),
    body('customerId')
        .optional()
        .isInt({ min: 1 }).withMessage('Customer ID must be a positive integer'),
    handleValidationErrors
];

/**
 * Validation rules for updating a booking (PATCH)
 * All fields optional, but at least one must be provided
 */
const validateBookingUpdate = [
    body('siteAddress')
        .optional()
        .trim()
        .isLength({ max: 500 }).withMessage('Site address must not exceed 500 characters'),
    body('description')
        .optional()
        .trim()
        .isLength({ max: 1000 }).withMessage('Description must not exceed 1000 characters'),
    body('bookingDate')
        .optional()
        .isISO8601().withMessage('Booking date must be a valid ISO 8601 date')
        .custom((value) => {
            const bookingDate = new Date(value);
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            if (bookingDate < today) {
                throw new Error('Booking date must be today or a future date');
            }
            return true;
        }),
    body('requirements')
        .optional()
        .isArray({ min: 1 }).withMessage('Requirements must be a non-empty array'),
    body('requirements.*.categoryId')
        .optional()
        .isInt({ min: 1 }).withMessage('Each requirement categoryId must be a positive integer'),
    body('requirements.*.requiredQuantity')
        .optional()
        .isInt({ min: 1 }).withMessage('Each requirement requiredQuantity must be a positive integer'),
    body('siteAddress').custom((value, { req }) => {
        const hasSiteAddress = value && value.trim().length > 0;
        const hasDescription = req.body.description && req.body.description.trim().length > 0;
        const hasBookingDate = req.body.bookingDate !== undefined;
        const hasRequirements = req.body.requirements !== undefined;
        if (!hasSiteAddress && !hasDescription && !hasBookingDate && !hasRequirements) {
            throw new Error('At least one field (siteAddress, description, bookingDate, or requirements) is required');
        }
        return true;
    }),
    handleValidationErrors
];

/**
 * Validation rules for booking status update (PATCH .../status)
 */
const validateBookingStatus = [
    body('status')
        .notEmpty().withMessage('Status is required')
        .isIn(['PENDING', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'])
        .withMessage('Status must be one of: PENDING, CONFIRMED, IN_PROGRESS, COMPLETED, CANCELLED'),
    handleValidationErrors
];

/**
 * Validation rules for assigning executive to booking (PATCH .../assign-executive)
 */
const validateAssignExecutive = [
    body('executiveId')
        .notEmpty().withMessage('Executive ID is required')
        .isInt({ min: 1 }).withMessage('Executive ID must be a positive integer'),
    handleValidationErrors
];

/**
 * Validation rules for creating labour assignment (POST .../bookings/:bookingId/labours)
 * - Single labourer per request for simpler validation
 */
const validateLabourAssignmentCreate = [
    body('labourId')
        .notEmpty().withMessage('Labourer ID is required')
        .isInt({ min: 1 }).withMessage('Labourer ID must be a positive integer'),
    body('agreedDailyWage')
        .notEmpty().withMessage('Agreed daily wage is required')
        .isDecimal().withMessage('Agreed daily wage must be a valid number')
        .isFloat({ min: 0 }).withMessage('Agreed daily wage must be positive'),
    handleValidationErrors
];

/**
 * Validation rules for updating labour assignment (PATCH .../bookings/:bookingId/labours/:labourId)
 * - Only agreedDailyWage can be updated
 */
const validateLabourAssignmentUpdate = [
    body('agreedDailyWage')
        .optional()
        .isDecimal().withMessage('Agreed daily wage must be a valid number')
        .isFloat({ min: 0 }).withMessage('Agreed daily wage must be positive'),
    handleValidationErrors
];

/**
 * Validation rules for updating assignment status (PATCH .../bookings/:bookingId/labours/:labourId/status)
 */
const validateLabourAssignmentStatus = [
    body('status')
        .notEmpty().withMessage('Status is required')
        .isIn(['ASSIGNED', 'STARTED', 'COMPLETED', 'CANCELLED'])
        .withMessage('Status must be one of: ASSIGNED, STARTED, COMPLETED, CANCELLED'),
    handleValidationErrors
];

/**
 * Validation rules for booking query parameters (GET all)
 */
const validateBookingQuery = [
    query('page')
        .optional()
        .isInt({ min: 1 }).withMessage('Page must be a positive integer'),
    query('limit')
        .optional()
        .isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
    query('status')
        .optional()
        .isIn(['PENDING', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'])
        .withMessage('Status must be one of: PENDING, CONFIRMED, IN_PROGRESS, COMPLETED, CANCELLED'),
    query('customerId')
        .optional()
        .isInt({ min: 1 }).withMessage('Customer ID must be a positive integer'),
    query('executiveId')
        .optional()
        .isInt({ min: 1 }).withMessage('Executive ID must be a positive integer'),
    query('fromDate')
        .optional()
        .isISO8601().withMessage('fromDate must be a valid ISO 8601 date'),
    query('toDate')
        .optional()
        .isISO8601().withMessage('toDate must be a valid ISO 8601 date'),
    handleValidationErrors
];

/**
 * Validation rules for marking attendance (POST .../attendance)
 */
const validateAttendanceCreate = [
    body('status')
        .notEmpty().withMessage('Status is required')
        .isIn(['PRESENT', 'ABSENT', 'HALF_DAY'])
        .withMessage('Status must be one of: PRESENT, ABSENT, HALF_DAY'),
    body('attendanceDate')
        .notEmpty().withMessage('Attendance date is required')
        .isISO8601().withMessage('Attendance date must be a valid ISO 8601 date')
        .custom((value) => {
            const attendanceDate = new Date(value);
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            if (attendanceDate > today) {
                throw new Error('Attendance date cannot be in the future');
            }
            return true;
        }),
    body('checkIn')
        .optional()
        .matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/).withMessage('Check-in must be a valid time (HH:MM)'),
    body('checkOut')
        .optional()
        .matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/).withMessage('Check-out must be a valid time (HH:MM)'),
    body('remarks')
        .optional()
        .trim()
        .isLength({ max: 1000 }).withMessage('Remarks must not exceed 1000 characters'),
    body('status').custom((value, { req }) => {
        if (value === 'ABSENT' && (req.body.checkIn || req.body.checkOut)) {
            throw new Error('Check-in and check-out must be empty for ABSENT attendance');
        }
        return true;
    }),
    body().custom((value, { req }) => {
        if (req.body.checkIn && req.body.checkOut) {
            if (req.body.checkIn >= req.body.checkOut) {
                throw new Error('Check-in time must be earlier than check-out time');
            }
        }
        return true;
    }),
    handleValidationErrors
];

/**
 * Validation rules for updating attendance (PATCH .../attendance/:id)
 */
const validateAttendanceUpdate = [
    body('status')
        .optional()
        .isIn(['PRESENT', 'ABSENT', 'HALF_DAY'])
        .withMessage('Status must be one of: PRESENT, ABSENT, HALF_DAY'),
    body('attendanceDate')
        .optional()
        .isISO8601().withMessage('Attendance date must be a valid ISO 8601 date')
        .custom((value) => {
            const attendanceDate = new Date(value);
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            if (attendanceDate > today) {
                throw new Error('Attendance date cannot be in the future');
            }
            return true;
        }),
    body('checkIn')
        .optional()
        .matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/).withMessage('Check-in must be a valid time (HH:MM)'),
    body('checkOut')
        .optional()
        .matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/).withMessage('Check-out must be a valid time (HH:MM)'),
    body('remarks')
        .optional()
        .trim()
        .isLength({ max: 1000 }).withMessage('Remarks must not exceed 1000 characters'),
    body('status').custom((value, { req }) => {
        if (value === 'ABSENT' && (req.body.checkIn || req.body.checkOut)) {
            throw new Error('Check-in and check-out must be empty for ABSENT attendance');
        }
        return true;
    }),
    body().custom((value, { req }) => {
        if (req.body.checkIn && req.body.checkOut) {
            if (req.body.checkIn >= req.body.checkOut) {
                throw new Error('Check-in time must be earlier than check-out time');
            }
        }
        return true;
    }),
    handleValidationErrors
];

module.exports = {
    validateSignup,
    validateLogin,
    validateForgotPassword,
    validateResetPassword,
    validateId,
    validateExecutiveId,
    validateExecutiveStatus,
    validateLabourCategoryCreate,
    validateLabourCategoryUpdate,
    validateLabourCreate,
    validateLabourUpdate,
    validateLabourStatus,
    validateLabourAvailability,
    validatePagination,
    validateBookingCreate,
    validateBookingUpdate,
    validateBookingStatus,
    validateAssignExecutive,
    validateLabourAssignmentCreate,
    validateLabourAssignmentUpdate,
    validateLabourAssignmentStatus,
    validateBookingQuery,
    validateAttendanceCreate,
    validateAttendanceUpdate,
    handleValidationErrors
};