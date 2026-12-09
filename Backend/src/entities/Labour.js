const { EntitySchema } = require('typeorm');

const Labour = new EntitySchema({
    name: 'Labour',
    tableName: 'labours',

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

        phone: {
            type: 'varchar',
            length: 15,
            nullable: false
        },

        address: {
            type: 'text',
            nullable: true
        },

        dailyWage: {
            type: 'decimal',
            precision: 10,
            scale: 2,
            nullable: false
        },

        isAvailable: {
            type: 'boolean',
            default: true
        },

        isActive: {
            type: 'boolean',
            default: true
        },

        createdAt: {
            type: 'timestamp',
            createDate: true
        },

        updatedAt: {
            type: 'timestamp',
            updateDate: true
        }
    },

    relations: {
        category: {
            type: 'many-to-one',
            target: 'LabourCategory',
            joinColumn: {
                name: 'categoryId'
            },
            nullable: false,
            onDelete: 'RESTRICT'
        },
        onboardedBy: {
            type: 'many-to-one',
            target: 'User',
            joinColumn: {
                name: 'executiveId'
            },
            nullable: false,
            onDelete: 'RESTRICT'
        }
    }
});

module.exports = Labour;