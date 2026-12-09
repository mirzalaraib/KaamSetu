const authRoutes = require('./routes/auth.routes');
const adminRoutes = require('./routes/admin.routes');

const express = require('express');
const cors = require('cors');

const swaggerUi = require('swagger-ui-express');
const swaggerSpec = require('./config/swagger');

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

module.exports = app;