const { EntitySchema } = require('typeorm');

const User = new EntitySchema({
    name: 'User',
    tableName: 'users',

    columns: {
        id: {
            type: 'int',
            primary: true,
            generated: true
        },

        name: {
            type: 'varchar',
            length: 100,
            nullable: false
        },

        email: {
            type: 'varchar',
            length: 150,
            unique: true,
            nullable: false
        },

        password: {
            type: 'varchar',
            length: 255,
            nullable: false
        },

        phone: {
            type: 'varchar',
            length: 15,
            nullable: true
        },

        role: {
            type: 'enum',
            enum: ['ADMIN', 'EXECUTIVE', 'CUSTOMER'],
            nullable: false
        },

        isActive: {
            type: 'boolean',
            default: true
        },

        resetPasswordToken: {
            type: 'varchar',
            length: 255,
            nullable: true
        },

        resetPasswordExpires: {
            type: 'timestamp',
            nullable: true
        },

        createdAt: {
            type: 'timestamp',
            createDate: true
        },

        updatedAt: {
            type: 'timestamp',
            updateDate: true
        }
    }
});

module.exports = User;
