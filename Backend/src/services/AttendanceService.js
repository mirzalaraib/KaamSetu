const { AppDataSource } = require('../config/database');
const { AppError } = require('../middlewares/error.middleware');

class AttendanceService {

    static async resolveBookingLabourId(bookingId, labourId, user) {
        const bookingRepository = AppDataSource.getRepository('Booking');
        const bookingLabourRepository = AppDataSource.getRepository('BookingLabour');

        const booking = await bookingRepository.findOne({
            where: { id: Number(bookingId) }
        });

        if (!booking) {
            throw new AppError('Booking not found', 404);
        }

        if (user.role === 'EXECUTIVE') {
            if (!booking.executiveId || booking.executiveId !== user.id) {
                throw new AppError('You do not have permission to access this booking', 403);
            }
        } else if (user.role === 'CUSTOMER') {
            if (booking.customerId !== user.id) {
                throw new AppError('You do not have permission to access this booking', 403);
            }
        } else if (user.role !== 'ADMIN') {
            throw new AppError('Unauthorized role', 403);
        }

        const bookingLabour = await bookingLabourRepository.findOne({
            where: { bookingId: Number(bookingId), labourId: Number(labourId) },
            relations: ['booking', 'labour']
        });

        if (!bookingLabour) {
            throw new AppError('Labour assignment not found for this booking', 404);
        }

        return bookingLabour;
    }

    static async markAttendance(bookingId, labourId, data, user) {
        const { status, attendanceDate, checkIn, checkOut, remarks } = data;

        const bookingLabourRepository = AppDataSource.getRepository('BookingLabour');
        const attendanceRepository = AppDataSource.getRepository('Attendance');

        const bookingLabour = await this.resolveBookingLabourId(bookingId, labourId, user);

        if (['CANCELLED', 'COMPLETED'].includes(bookingLabour.status)) {
            throw new AppError(`Cannot mark attendance for assignment with status ${bookingLabour.status}`, 400);
        }

        const queryRunner = AppDataSource.createQueryRunner();
        await queryRunner.connect();
        await queryRunner.startTransaction();

        try {
            const existingAttendance = await queryRunner.manager.findOne('Attendance', {
                where: {
                    bookingLabourId: bookingLabour.id,
                    attendanceDate: new Date(attendanceDate)
                }
            });

            let attendance;
            if (existingAttendance) {
                existingAttendance.status = status;
                existingAttendance.checkIn = checkIn || null;
                existingAttendance.checkOut = checkOut || null;
                existingAttendance.remarks = remarks || null;
                attendance = await queryRunner.manager.save(existingAttendance);
            } else {
                attendance = queryRunner.manager.create('Attendance', {
                    bookingLabourId: bookingLabour.id,
                    attendanceDate: new Date(attendanceDate),
                    status: status,
                    checkIn: checkIn || null,
                    checkOut: checkOut || null,
                    remarks: remarks || null
                });
                attendance = await queryRunner.manager.save(attendance);
            }

            if ((status === 'PRESENT' || status === 'HALF_DAY') && bookingLabour.status === 'ASSIGNED') {
                bookingLabour.status = 'STARTED';
                await queryRunner.manager.save(bookingLabour);
            }

            await queryRunner.commitTransaction();

            return {
                id: attendance.id,
                bookingLabourId: attendance.bookingLabourId,
                labourId: bookingLabour.labourId,
                labourName: bookingLabour.labour ? bookingLabour.labour.name : null,
                attendanceDate: attendance.attendanceDate,
                status: attendance.status,
                checkIn: attendance.checkIn,
                checkOut: attendance.checkOut,
                remarks: attendance.remarks,
                bookingLabourStatus: bookingLabour.status,
                createdAt: attendance.createdAt,
                message: existingAttendance ? 'Attendance updated successfully' : 'Attendance marked successfully'
            };
        } catch (error) {
            await queryRunner.rollbackTransaction();
            throw error;
        } finally {
            await queryRunner.release();
        }
    }

    static async getAttendanceByBookingLabour(bookingId, labourId, user) {
        const bookingLabourRepository = AppDataSource.getRepository('BookingLabour');
        const attendanceRepository = AppDataSource.getRepository('Attendance');

        const bookingLabour = await this.resolveBookingLabourId(bookingId, labourId, user);

        const attendanceRecords = await attendanceRepository.find({
            where: { bookingLabourId: bookingLabour.id },
            order: { attendanceDate: 'DESC' }
        });

        return {
            bookingId: Number(bookingId),
            labourId: Number(labourId),
            labourName: bookingLabour.labour ? bookingLabour.labour.name : null,
            count: attendanceRecords.length,
            attendance: attendanceRecords.map(a => ({
                id: a.id,
                bookingLabourId: a.bookingLabourId,
                attendanceDate: a.attendanceDate,
                status: a.status,
                checkIn: a.checkIn,
                checkOut: a.checkOut,
                remarks: a.remarks,
                createdAt: a.createdAt,
                updatedAt: a.updatedAt
            }))
        };
    }

    static async getAttendanceByBooking(bookingId, user) {
        const bookingRepository = AppDataSource.getRepository('Booking');
        const bookingLabourRepository = AppDataSource.getRepository('BookingLabour');
        const attendanceRepository = AppDataSource.getRepository('Attendance');

        const booking = await bookingRepository.findOne({
            where: { id: Number(bookingId) },
            relations: ['requirements', 'requirements.category']
        });

        if (!booking) {
            throw new AppError('Booking not found', 404);
        }

        if (user.role === 'EXECUTIVE') {
            if (!booking.executiveId || booking.executiveId !== user.id) {
                throw new AppError('You do not have permission to access this booking', 403);
            }
        } else if (user.role === 'CUSTOMER') {
            if (booking.customerId !== user.id) {
                throw new AppError('You do not have permission to access this booking', 403);
            }
        } else if (user.role !== 'ADMIN') {
            throw new AppError('Unauthorized role', 403);
        }

        const bookingLabours = await bookingLabourRepository.find({
            where: { bookingId: Number(bookingId) },
            relations: ['labour']
        });

        if (bookingLabours.length === 0) {
            return {
                bookingId: Number(bookingId),
                bookingStatus: booking.status,
                count: 0,
                attendance: []
            };
        }

        const bookingLabourIds = bookingLabours.map(bl => bl.id);

        const attendanceRecords = await attendanceRepository.find({
            where: { bookingLabourId: bookingLabourIds },
            order: { attendanceDate: 'DESC' }
        });

        return {
            bookingId: Number(bookingId),
            bookingStatus: booking.status,
            count: attendanceRecords.length,
            attendance: attendanceRecords.map(a => {
                const bl = bookingLabours.find(bl => bl.id === a.bookingLabourId);
                return {
                    id: a.id,
                    bookingLabourId: a.bookingLabourId,
                    labourId: bl ? bl.labourId : null,
                    labourName: bl && bl.labour ? bl.labour.name : null,
                    attendanceDate: a.attendanceDate,
                    status: a.status,
                    checkIn: a.checkIn,
                    checkOut: a.checkOut,
                    remarks: a.remarks,
                    createdAt: a.createdAt,
                    updatedAt: a.updatedAt
                };
            })
        };
    }

    static async getAllAttendance(user, { page = 1, limit = 10, status, attendanceDate, bookingId, labourId }) {
        const attendanceRepository = AppDataSource.getRepository('Attendance');

        const queryBuilder = attendanceRepository.createQueryBuilder('attendance');

        if (status) queryBuilder.andWhere('attendance.status = :status', { status });
        if (attendanceDate) queryBuilder.andWhere('attendance.attendanceDate = :attendanceDate', { attendanceDate: new Date(attendanceDate) });

        if (user.role === 'EXECUTIVE') {
            queryBuilder
                .innerJoin('attendance.bookingLabour', 'bookingLabour')
                .innerJoin('bookingLabour.booking', 'booking')
                .andWhere('booking.executiveId = :executiveId', { executiveId: user.id });
        } else if (user.role === 'CUSTOMER') {
            throw new AppError('Customers cannot list all attendance records', 403);
        }

        if (bookingId) {
            queryBuilder
                .innerJoin('attendance.bookingLabour', 'bookingLabour')
                .andWhere('bookingLabour.bookingId = :bookingId', { bookingId: Number(bookingId) });
        }

        const skip = (page - 1) * limit;

        const [attendanceRecords, total] = await queryBuilder
            .orderBy('attendance.attendanceDate', 'DESC')
            .skip(skip)
            .take(limit)
            .getManyAndCount();

        const totalPages = Math.ceil(total / limit);

        return {
            data: attendanceRecords.map(a => ({
                id: a.id,
                bookingLabourId: a.bookingLabourId,
                attendanceDate: a.attendanceDate,
                status: a.status,
                checkIn: a.checkIn,
                checkOut: a.checkOut,
                remarks: a.remarks,
                createdAt: a.createdAt,
                updatedAt: a.updatedAt
            })),
            pagination: {
                page: Number(page),
                limit: Number(limit),
                total,
                totalPages
            }
        };
    }

    static async updateAttendance(id, data, user) {
        const { status, attendanceDate, checkIn, checkOut, remarks } = data;

        const attendanceRepository = AppDataSource.getRepository('Attendance');
        const bookingLabourRepository = AppDataSource.getRepository('BookingLabour');

        const attendance = await attendanceRepository.findOne({
            where: { id: Number(id) },
            relations: ['bookingLabour']
        });

        if (!attendance) {
            throw new AppError('Attendance record not found', 404);
        }

        const bookingLabour = await bookingLabourRepository.findOne({
            where: { id: attendance.bookingLabourId },
            relations: ['booking']
        });

        if (!bookingLabour || !bookingLabour.booking) {
            throw new AppError('Booking not found', 404);
        }

        if (user.role === 'EXECUTIVE') {
            if (!bookingLabour.booking.executiveId || bookingLabour.booking.executiveId !== user.id) {
                throw new AppError('You do not have permission to update this attendance record', 403);
            }
        } else if (user.role === 'CUSTOMER') {
            throw new AppError('Customers cannot update attendance records', 403);
        } else if (user.role !== 'ADMIN') {
            throw new AppError('Unauthorized role', 403);
        }

        const queryRunner = AppDataSource.createQueryRunner();
        await queryRunner.connect();
        await queryRunner.startTransaction();

        try {
            if (status !== undefined) attendance.status = status;
            if (attendanceDate !== undefined) attendance.attendanceDate = new Date(attendanceDate);
            if (checkIn !== undefined) attendance.checkIn = checkIn || null;
            if (checkOut !== undefined) attendance.checkOut = checkOut || null;
            if (remarks !== undefined) attendance.remarks = remarks || null;

            const updatedAttendance = await queryRunner.manager.save(attendance);

            if (attendance.status === 'PRESENT' || attendance.status === 'HALF_DAY') {
                if (bookingLabour.status === 'ASSIGNED') {
                    bookingLabour.status = 'STARTED';
                    await queryRunner.manager.save(bookingLabour);
                }
            }

            await queryRunner.commitTransaction();

            return {
                id: updatedAttendance.id,
                bookingLabourId: updatedAttendance.bookingLabourId,
                attendanceDate: updatedAttendance.attendanceDate,
                status: updatedAttendance.status,
                checkIn: updatedAttendance.checkIn,
                checkOut: updatedAttendance.checkOut,
                remarks: updatedAttendance.remarks,
                message: 'Attendance updated successfully'
            };
        } catch (error) {
            await queryRunner.rollbackTransaction();
            throw error;
        } finally {
            await queryRunner.release();
        }
    }
}
module.exports = AttendanceService;