const authRoutes = require('./routes/auth.routes');
const adminRoutes = require('./routes/admin.routes');
const passwordResetRoutes = require('./routes/password-reset.routes');
const labourCategoryRoutes = require('./routes/labour-category.routes');
const labourRoutes = require('./routes/labour.routes');
const bookingRoutes = require('./routes/booking.routes');
const labourAssignmentRoutes = require('./routes/labour-assignment.routes');
const attendanceRoutes = require('./routes/attendance.routes');

const express = require('express');
const cors = require('cors');

const swaggerUi = require('swagger-ui-express');
const swaggerSpec = require('./config/swagger');

const { errorHandler } = require('./middlewares/error.middleware');

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Swagger Documentation
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// Authentication Routes
app.use('/api/auth', authRoutes);

// Admin Routes
app.use('/api/admin', adminRoutes);

// Labour Category Routes
app.use('/api/admin', labourCategoryRoutes);

// Labour Routes
app.use('/api/admin', labourRoutes);

// Booking Routes
app.use('/api/bookings', bookingRoutes);

// Labour Assignment Routes
app.use('/api/bookings', labourAssignmentRoutes);

// Attendance Routes
app.use('/api/bookings', attendanceRoutes);
app.use('/api/attendance', attendanceRoutes);

// Password Reset Routes
app.use('/api/auth', passwordResetRoutes);

// Root Route
app.get('/', (req, res) => {
    res.status(200).send(`
        <h1>Welcome to KaamSetu API</h1>
        <p>KaamSetu Server is running successfully!</p>
        <p>Version: 1.0.0</p>
    `);
});

// Health Check API
app.get('/api/health', (req, res) => {
    res.status(200).json({
        success: true,
        message: 'Welcome to KaamSetu API',
        status: 'Server is running'
    });
});

// 404 Handler for undefined routes
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: `Route ${req.originalUrl} not found`
    });
});

// Centralized Error Handling Middleware (must be last)
app.use(errorHandler);

module.exports = app;