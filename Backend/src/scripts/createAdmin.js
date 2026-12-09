const { AppDataSource } = require('../config/database');
const bcrypt = require('bcryptjs');

const createAdmin = async () => {
    try {
        await AppDataSource.initialize();

        const userRepository = AppDataSource.getRepository('User');

        const existingAdmin = await userRepository.findOne({
            where: { role: 'ADMIN' }
        });

        if (existingAdmin) {
            console.log('An Admin account already exists.');
            return;
        }

        const name = 'System Admin';
        const email = 'admin@kaamsetu.com';
        const password = process.env.ADMIN_PASSWORD;

        if (!password) {
            throw new Error('ADMIN_PASSWORD is required in environment variables');
        }

        const hashedPassword = await bcrypt.hash(password, 12);

        const admin = userRepository.create({
            name,
            email,
            password: hashedPassword,
            role: 'ADMIN',
            isActive: true
        });

        await userRepository.save(admin);

        console.log('Admin account created successfully!');
        console.log('Email:', email);
        console.log('Password:', password);

    } catch (error) {
        console.error('Admin creation failed:', error);
    } finally {
        if (AppDataSource.isInitialized) {
            await AppDataSource.destroy();
        }
    }
};

createAdmin();