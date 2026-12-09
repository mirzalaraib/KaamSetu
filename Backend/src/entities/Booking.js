const { EntitySchema } = require('typeorm');

const Booking = new EntitySchema({
    name: 'Booking',
    tableName: 'bookings',

    columns: {
        id: {
            type: 'int',
            primary: true,
            generated: true
        },

        bookingDate: {
            type: 'date',
            nullable: false
        },

        siteAddress: {
            type: 'text',
            nullable: false
        },

        description: {
            type: 'text',
            nullable: true
        },

        status: {
            type: 'enum',
            enum: [
                'PENDING',
                'CONFIRMED',
                'IN_PROGRESS',
                'COMPLETED',
                'CANCELLED'
            ],
            default: 'PENDING'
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
        customer: {
            type: 'many-to-one',
            target: 'User',
            joinColumn: {
                name: 'customerId'
            },
            nullable: false,
            onDelete: 'RESTRICT'
        },

        assignedExecutive: {
            type: 'many-to-one',
            target: 'User',
            joinColumn: {
                name: 'executiveId'
            },
            nullable: true,
            onDelete: 'RESTRICT'
        }
    }
});

module.exports = Booking;
