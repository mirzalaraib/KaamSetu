const app = require('./src/app');
const { AppDataSource } = require('./src/config/database');

require('dotenv').config();

const PORT = process.env.PORT || 5000;

const startServer = async () => {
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