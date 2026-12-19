/**
 * Custom error class for operational errors with status code
 */
class AppError extends Error {
    constructor(message, statusCode) {
        super(message);
        this.statusCode = statusCode;
        this.status = `${statusCode}`.startsWith('4') ? 'fail' : 'error';
        this.isOperational = true;

        Error.captureStackTrace(this, this.constructor);
    }
}

/**
 * Centralized error handling middleware
 * Catches all errors from controllers and services and returns consistent JSON response
 */
const errorHandler = (err, req, res, next) => {
    let statusCode = err.statusCode || 500;
    let message = err.message || 'Internal server error';

    // Handle JWT errors
    if (err.name === 'TokenExpiredError') {
        statusCode = 401;
        message = 'Token has expired';
    } else if (err.name === 'JsonWebTokenError') {
        statusCode = 401;
        message = 'Invalid authentication token';
    }

    // Handle bcrypt errors
    if (err.name === 'BcryptError') {
        statusCode = 500;
        message = 'Password processing error';
    }

    // Handle TypeORM / database errors
    if (err.name === 'QueryFailedError') {
        statusCode = 400;
        message = 'Database query failed';
        const errorCode = err.code || (err.driverError && err.driverError.code);
        if (errorCode === 'ER_DUP_ENTRY' || (err.message && err.message.toLowerCase().includes('duplicate'))) {
            statusCode = 409;
            message = 'Duplicate entry: record already exists';
        }
    }

    // Handle validation errors from express-validator
    if (err.array && Array.isArray(err.array())) {
        statusCode = 400;
        message = 'Validation failed';
    }

    // Log error details in development
    if (process.env.NODE_ENV === 'development') {
        console.error('❌ Error:', {
            message: err.message,
            stack: err.stack,
            statusCode,
            path: req.path,
            method: req.method
        });
    } else {
        console.error('❌ Error:', err.message);
    }

    // Don't send stack trace in production
    const response = {
        success: false,
        message
    };

    if (process.env.NODE_ENV === 'development') {
        response.stack = err.stack;
    }

    res.status(statusCode).json(response);
};

/**
 * Async wrapper to catch errors in async route handlers
 * Eliminates the need for try/catch in every controller method
 */
const catchAsync = (fn) => {
    return (req, res, next) => {
        Promise.resolve(fn(req, res, next)).catch(next);
    };
};

module.exports = {
    AppError,
    errorHandler,
    catchAsync
};