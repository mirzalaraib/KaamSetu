const { EntitySchema } = require('typeorm');

const BookingRequirement = new EntitySchema({
    name: 'BookingRequirement',
    tableName: 'booking_requirements',

    columns: {
        id: {
            type: 'int',
            primary: true,
            generated: true
        },

        requiredQuantity: {
            type: 'int',
            nullable: false
        },

        description: {
            type: 'text',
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
    },

    relations: {
        booking: {
            type: 'many-to-one',
            target: 'Booking',
            joinColumn: {
                name: 'bookingId'
            },
            nullable: false,
            onDelete: 'CASCADE'
        },

        category: {
            type: 'many-to-one',
            target: 'LabourCategory',
            joinColumn: {
                name: 'categoryId'
            },
            nullable: false,
            onDelete: 'RESTRICT'
        }
    }
});

module.exports = BookingRequirement;