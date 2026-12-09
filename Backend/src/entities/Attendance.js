const { EntitySchema } = require('typeorm');

const Attendance = new EntitySchema({
    name: 'Attendance',
    tableName: 'attendances',

    columns: {
        id: {
            type: 'int',
            primary: true,
            generated: true
        },

        attendanceDate: {
            type: 'date',
            nullable: false
        },

        status: {
            type: 'enum',
            enum: ['PRESENT', 'ABSENT', 'HALF_DAY'],
            default: 'PRESENT'
        },

        checkIn: {
            type: 'time',
            nullable: true
        },

        checkOut: {
            type: 'time',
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
        bookingLabour: {
            type: 'many-to-one',
            target: 'BookingLabour',
            joinColumn: {
                name: 'bookingLabourId'
            },
            nullable: false,
            onDelete: 'CASCADE'
        }
    }
});

module.exports = Attendance;