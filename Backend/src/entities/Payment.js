const { EntitySchema } = require('typeorm');

const Payment = new EntitySchema({
    name: 'Payment',
    tableName: 'payments',

    columns: {
        id: {
            type: 'int',
            primary: true,
            generated: true
        },

        type: {
            type: 'enum',
            enum: ['CUSTOMER_PAYMENT', 'LABOUR_PAYOUT'],
            nullable: false
        },

        amount: {
            type: 'decimal',
            precision: 10,
            scale: 2,
            nullable: false
        },

        method: {
            type: 'enum',
            enum: ['CASH', 'ONLINE'],
            nullable: false
        },

        status: {
            type: 'enum',
            enum: ['PENDING', 'COMPLETED', 'FAILED'],
            default: 'PENDING'
        },

        transactionReference: {
            type: 'varchar',
            length: 150,
            nullable: true
        },

        paidAt: {
            type: 'timestamp',
            nullable: true
        },

        remarks: {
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
            onDelete: 'RESTRICT'
        },

        bookingLabour: {
            type: 'many-to-one',
            target: 'BookingLabour',
            joinColumn: {
                name: 'bookingLabourId'
            },
            nullable: true,
            onDelete: 'RESTRICT'
        }
    }
});

module.exports = Payment; 