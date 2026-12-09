const { EntitySchema } = require('typeorm');

const BookingLabour = new EntitySchema({
    name: 'BookingLabour',
    tableName: 'booking_labours',

    columns: {
        id: {
            type: 'int',
            primary: true,
            generated: true
        },

        agreedDailyWage: {
            type: 'decimal',
            precision: 10,
            scale: 2,
            nullable: false
        },

        status: {
            type: 'enum',
            enum: ['ASSIGNED', 'STARTED', 'COMPLETED', 'CANCELLED'],
            default: 'ASSIGNED'
        },

        assignedAt: {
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

        labour: {
            type: 'many-to-one',
            target: 'Labour',
            joinColumn: {
                name: 'labourId'
            },
            nullable: false,
            onDelete: 'RESTRICT'
        }
    }
});

module.exports = BookingLabour;