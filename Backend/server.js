require('dotenv').config();

const app = require('./src/app');
const { AppDataSource } = require('./src/config/database');

const PORT = process.env.PORT || 5000;

const startServer = async () => {
    if (!process.env.JWT_SECRET) {
        console.error('❌ Missing required environment variable: JWT_SECRET');
        process.exit(1);
    }

    try {
        await AppDataSource.initialize();

        console.log('✅ TypeORM Database Connected Successfully!');

        app.listen(PORT, () => {
            console.log(`KaamSetu Server running at: http://localhost:${PORT}`);
            console.log(`Swagger running at: http://localhost:5000/api-docs`);
        });

    } catch (error) {
        console.error('❌ Database Connection Failed:', error);
        process.exit(1);
    }
};

startServer();