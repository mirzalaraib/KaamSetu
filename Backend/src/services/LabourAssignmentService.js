const { AppDataSource } = require('../config/database');
const { AppError } = require('../middlewares/error.middleware');

class LabourAssignmentService {

    static async assignLabour(bookingId, data, user) {
        const { labourId, agreedDailyWage } = data;

        const bookingRepository = AppDataSource.getRepository('Booking');
        const bookingLabourRepository = AppDataSource.getRepository('BookingLabour');
        const bookingRequirementRepository = AppDataSource.getRepository('BookingRequirement');
        const labourRepository = AppDataSource.getRepository('Labour');
        const categoryRepository = AppDataSource.getRepository('LabourCategory');

        const booking = await bookingRepository.findOne({
            where: { id: Number(bookingId) },
            relations: ['requirements']
        });

        if (!booking) {
            throw new AppError('Booking not found', 404);
        }

        if (['CANCELLED', 'COMPLETED'].includes(booking.status)) {
            throw new AppError(`Cannot assign labour to a booking with status ${booking.status}`, 400);
        }

        if (user.role === 'EXECUTIVE') {
            if (!booking.executiveId || booking.executiveId !== user.id) {
                throw new AppError('Only the assigned Executive can manage labour for this booking', 403);
            }
        } else if (user.role !== 'ADMIN') {
            throw new AppError('Unauthorized role for labour assignment', 403);
        }

        const labour = await labourRepository.findOne({
            where: { id: Number(labourId) },
            relations: ['category']
        });

        if (!labour) {
            throw new AppError('Labourer not found', 404);
        }

        if (!labour.isActive) {
            throw new AppError('Labourer is not active', 400);
        }

        if (!labour.isAvailable) {
            throw new AppError('Labourer is not available', 400);
        }

        const matchingRequirement = booking.requirements.find(req => req.categoryId === labour.categoryId);
        if (!matchingRequirement) {
            throw new AppError('Labourer category does not match any booking requirement', 400);
        }

        const existingAssignment = await bookingLabourRepository.findOne({
            where: { bookingId: Number(bookingId), labourId: Number(labourId) }
        });
        if (existingAssignment) {
            throw new AppError('Labourer is already assigned to this booking', 409);
        }

        const assignedCount = await bookingLabourRepository.count({
            where: { bookingId: Number(bookingId) }
        });
        if (assignedCount >= matchingRequirement.requiredQuantity) {
            throw new AppError('Cannot assign more labourers than required quantity for this category', 400);
        }

        const overlappingBooking = await bookingLabourRepository.query(
            `SELECT bl.id, b.id as booking_id, b.booking_date, b.status 
             FROM booking_labours bl 
             JOIN bookings b ON bl.booking_id = b.id 
             WHERE bl.labour_id = ? 
             AND b.status IN ('CONFIRMED', 'IN_PROGRESS') 
             AND b.id != ?
             AND b.booking_date = ?`,
            [labourId, bookingId, booking.bookingDate]
        );

        if (overlappingBooking.length > 0) {
            throw new AppError('Labourer is already assigned to an overlapping booking on this date', 409);
        }

        const queryRunner = AppDataSource.createQueryRunner();
        await queryRunner.connect();
        await queryRunner.startTransaction();

        try {
            const bookingLabour = queryRunner.manager.create('BookingLabour', {
                bookingId: Number(bookingId),
                labourId: Number(labourId),
                agreedDailyWage: parseFloat(agreedDailyWage),
                status: 'ASSIGNED'
            });

            const savedAssignment = await queryRunner.manager.save(bookingLabour);

            labour.isAvailable = false;
            await queryRunner.manager.save(labour);

            await queryRunner.commitTransaction();

            return {
                id: savedAssignment.id,
                bookingId: savedAssignment.bookingId,
                labourId: savedAssignment.labourId,
                agreedDailyWage: savedAssignment.agreedDailyWage,
                status: savedAssignment.status,
                assignedAt: savedAssignment.assignedAt,
                message: 'Labourer assigned to booking successfully'
            };
        } catch (error) {
            await queryRunner.rollbackTransaction();
            throw error;
        } finally {
            await queryRunner.release();
        }
    }

    static async getAssignedLabours(bookingId, user) {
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

        const assignments = await bookingLabourRepository.find({
            where: { bookingId: Number(bookingId) },
            relations: ['labour'],
            order: { assignedAt: 'DESC' }
        });

        return {
            bookingId: Number(bookingId),
            count: assignments.length,
            assignments: assignments.map(a => ({
                id: a.id,
                labourId: a.labourId,
                labourName: a.labour ? a.labour.name : null,
                labourPhone: a.labour ? a.labour.phone : null,
                agreedDailyWage: a.agreedDailyWage,
                status: a.status,
                assignedAt: a.assignedAt,
                updatedAt: a.updatedAt
            }))
        };
    }

    static async getAssignmentDetails(bookingId, labourId, user) {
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

        const assignment = await bookingLabourRepository.findOne({
            where: { bookingId: Number(bookingId), labourId: Number(labourId) },
            relations: ['labour']
        });

        if (!assignment) {
            throw new AppError('Labour assignment not found', 404);
        }

        return {
            id: assignment.id,
            bookingId: assignment.bookingId,
            labourId: assignment.labourId,
            labourName: assignment.labour ? assignment.labour.name : null,
            labourPhone: assignment.labour ? assignment.labour.phone : null,
            agreedDailyWage: assignment.agreedDailyWage,
            status: assignment.status,
            assignedAt: assignment.assignedAt,
            updatedAt: assignment.updatedAt
        };
    }

    static async updateAssignment(bookingId, labourId, data, user) {
        const { agreedDailyWage } = data;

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
                throw new AppError('Only the assigned Executive can update labour assignments', 403);
            }
        } else if (user.role !== 'ADMIN') {
            throw new AppError('Unauthorized role', 403);
        }

        const assignment = await bookingLabourRepository.findOne({
            where: { bookingId: Number(bookingId), labourId: Number(labourId) }
        });

        if (!assignment) {
            throw new AppError('Labour assignment not found', 404);
        }

        if (['CANCELLED', 'COMPLETED'].includes(assignment.status)) {
            throw new AppError(`Cannot update assignment with status ${assignment.status}`, 400);
        }

        if (agreedDailyWage !== undefined) {
            assignment.agreedDailyWage = parseFloat(agreedDailyWage);
        }

        const updatedAssignment = await bookingLabourRepository.save(assignment);

        return {
            id: updatedAssignment.id,
            bookingId: updatedAssignment.bookingId,
            labourId: updatedAssignment.labourId,
            agreedDailyWage: updatedAssignment.agreedDailyWage,
            status: updatedAssignment.status,
            message: 'Labour assignment updated successfully'
        };
    }

    static async updateAssignmentStatus(bookingId, labourId, status, user) {
        const bookingRepository = AppDataSource.getRepository('Booking');
        const bookingLabourRepository = AppDataSource.getRepository('BookingLabour');
        const labourRepository = AppDataSource.getRepository('Labour');

        const booking = await bookingRepository.findOne({
            where: { id: Number(bookingId) }
        });

        if (!booking) {
            throw new AppError('Booking not found', 404);
        }

        if (user.role === 'EXECUTIVE') {
            if (!booking.executiveId || booking.executiveId !== user.id) {
                throw new AppError('Only the assigned Executive can update labour assignment status', 403);
            }
        } else if (user.role !== 'ADMIN') {
            throw new AppError('Unauthorized role', 403);
        }

        const assignment = await bookingLabourRepository.findOne({
            where: { bookingId: Number(bookingId), labourId: Number(labourId) }
        });

        if (!assignment) {
            throw new AppError('Labour assignment not found', 404);
        }

        const labour = await labourRepository.findOne({
            where: { id: Number(labourId) }
        });

        const queryRunner = AppDataSource.createQueryRunner();
        await queryRunner.connect();
        await queryRunner.startTransaction();

        try {
            assignment.status = status;
            await queryRunner.manager.save(assignment);

            if (status === 'CANCELLED' || status === 'COMPLETED') {
                const activeAssignments = await queryRunner.manager.find('BookingLabour', {
                    where: { labourId: Number(labourId), status: 'ASSIGNED' }
                });

                if (activeAssignments.length === 0 && labour) {
                    labour.isAvailable = true;
                    await queryRunner.manager.save(labour);
                }
            }

            await queryRunner.commitTransaction();

            return {
                id: assignment.id,
                bookingId: assignment.bookingId,
                labourId: assignment.labourId,
                status: assignment.status,
                labourIsAvailable: labour ? labour.isAvailable : null,
                message: `Labour assignment status updated to ${status}`
            };
        } catch (error) {
            await queryRunner.rollbackTransaction();
            throw error;
        } finally {
            await queryRunner.release();
        }
    }

    
    static async removeAssignment(bookingId, labourId, user) {
        const bookingRepository = AppDataSource.getRepository('Booking');
        const bookingLabourRepository = AppDataSource.getRepository('BookingLabour');
        const labourRepository = AppDataSource.getRepository('Labour');

        const booking = await bookingRepository.findOne({
            where: { id: Number(bookingId) }
        });

        if (!booking) {
            throw new AppError('Booking not found', 404);
        }

        if (user.role === 'EXECUTIVE') {
            if (!booking.executiveId || booking.executiveId !== user.id) {
                throw new AppError('Only the assigned Executive can remove labour assignments', 403);
            }
        } else if (user.role !== 'ADMIN') {
            throw new AppError('Unauthorized role', 403);
        }

        const assignment = await bookingLabourRepository.findOne({
            where: { bookingId: Number(bookingId), labourId: Number(labourId) }
        });

        if (!assignment) {
            throw new AppError('Labour assignment not found', 404);
        }

        const queryRunner = AppDataSource.createQueryRunner();
        await queryRunner.connect();
        await queryRunner.startTransaction();

        try {
            await queryRunner.manager.remove(assignment);

            const labour = await queryRunner.manager.findOne('Labour', {
                where: { id: Number(labourId) }
            });

            if (labour) {
                const remainingAssignments = await queryRunner.manager.find('BookingLabour', {
                    where: { labourId: Number(labourId), status: 'ASSIGNED' }
                });

                if (remainingAssignments.length === 0) {
                    labour.isAvailable = true;
                    await queryRunner.manager.save(labour);
                }
            }

            await queryRunner.commitTransaction();

            return {
                id: Number(labourId),
                message: 'Labour assignment removed successfully'
            };
        } catch (error) {
            await queryRunner.rollbackTransaction();
            throw error;
        } finally {
            await queryRunner.release();
        }
    }
}
module.exports = LabourAssignmentService;
