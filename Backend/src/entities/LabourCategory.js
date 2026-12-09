const { EntitySchema } = require('typeorm');

const LabourCategory = new EntitySchema({
    name: 'LabourCategory',
    tableName: 'labour_categories',

    columns: {
        id: {
            type: 'int',
            primary: true,
            generated: true
        },

        name: {
            type: 'varchar',
            length: 100,
            unique: true,
            nullable: false
        },

        description: {
            type: 'text',
            nullable: true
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
    }
});

module.exports = LabourCategory;