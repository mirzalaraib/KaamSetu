const swaggerJsDoc = require('swagger-jsdoc');

const swaggerOptions = {
    definition: {
        openapi: '3.0.0',

        info: {
            title: 'KaamSetu API Documentation',
            version: '1.0.0',
            description: 'API documentation for KaamSetu Labour Management System'
        },

        servers: [
            {
                url: 'http://localhost:5000',
                description: 'Development Server'
            }
        ],

        components: {
            securitySchemes: {
                bearerAuth: {
                    type: 'http',
                    scheme: 'bearer',
                    bearerFormat: 'JWT'
                }
            }
        }
    },

    apis: [
        './src/routes/auth.routes.js',
        './src/routes/password-reset.routes.js',
        './src/routes/admin.routes.js',
        './src/routes/labour-category.routes.js',
        './src/routes/labour.routes.js',
        './src/routes/booking.routes.js',
        './src/routes/labour-assignment.routes.js',
        './src/routes/attendance.routes.js'
    ]
};

const swaggerSpec = swaggerJsDoc(swaggerOptions);

module.exports = swaggerSpec;