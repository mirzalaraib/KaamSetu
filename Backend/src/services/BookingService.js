const { AppDataSource } = require('../config/database');
const { AppError } = require('../middlewares/error.middleware');

class BookingService {

    /**
     * Create a new booking with requirements (transactional)
     * CUSTOMER: customerId auto-set from req.user.id
     * ADMIN: customerId must be provided in request body
     */
    static async createBooking(data, user) {
        const bookingRepository = AppDataSource.getRepository('Booking');
        const requirementRepository = AppDataSource.getRepository('BookingRequirement');
        const categoryRepository = AppDataSource.getRepository('LabourCategory');
        const userRepository = AppDataSource.getRepository('User');

        const { bookingDate, siteAddress, description, requirements, customerId } = data;

        // Determine customerId based on role
        let assignedCustomerId;
        if (user.role === 'CUSTOMER') {
            assignedCustomerId = user.id;
        } else if (user.role === 'ADMIN') {
            if (!customerId) {
                throw new AppError('Customer ID is required for Admin booking creation', 400);
            }
            const customer = await userRepository.findOne({
                where: { id: Number(customerId), role: 'CUSTOMER' }
            });
            if (!customer) {
                throw new AppError('Invalid customer: user not found or not a CUSTOMER', 400);
            }
            assignedCustomerId = Number(customerId);
        } else {
            throw new AppError('Unauthorized role for booking creation', 403);
        }

        // Validate booking date (today or future)
        const bookingDateObj = new Date(bookingDate);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        if (bookingDateObj < today) {
            throw new AppError('Booking date must be today or a future date', 400);
        }

        // Validate all categories exist and are active, check for duplicates
        const categoryIds = requirements.map(r => r.categoryId);
        const uniqueCategoryIds = new Set(categoryIds);
        if (categoryIds.length !== uniqueCategoryIds.size) {
            throw new AppError('Duplicate category IDs are not allowed in requirements', 400);
        }

        for (const req of requirements) {
            const category = await categoryRepository.findOne({
                where: { id: Number(req.categoryId), isActive: true }
            });
            if (!category) {
                throw new AppError(`Invalid or inactive labour category: ID ${req.categoryId}`, 400);
            }
        }

        // Create booking and requirements in a transaction
        const queryRunner = AppDataSource.createQueryRunner();
        await queryRunner.connect();
        await queryRunner.startTransaction();

        try {
            const booking = queryRunner.manager.create(Booking, {
                bookingDate: bookingDateObj,
                siteAddress: siteAddress.trim(),
                description: description ? description.trim() : null,
                status: 'PENDING',
                customerId: assignedCustomerId,
                executiveId: null
            });

            const savedBooking = await queryRunner.manager.save(booking);

            const requirementEntities = requirements.map(req =>
                queryRunner.manager.create(BookingRequirement, {
                    requiredQuantity: req.requiredQuantity,
                    description: req.description ? req.description.trim() : null,
                    bookingId: savedBooking.id,
                    categoryId: Number(req.categoryId)
                })
            );

            await queryRunner.manager.save(requirementEntities);

            await queryRunner.commitTransaction();

            // Fetch the complete booking with requirements
            const completeBooking = await bookingRepository.findOne({
                where: { id: savedBooking.id },
                relations: ['requirements', 'requirements.category']
            });

            return {
                id: completeBooking.id,
                bookingDate: completeBooking.bookingDate,
                siteAddress: completeBooking.siteAddress,
                description: completeBooking.description,
                status: completeBooking.status,
                customerId: completeBooking.customerId,
                executiveId: completeBooking.executiveId,
                requirements: completeBooking.requirements.map(r => ({
                    id: r.id,
                    requiredQuantity: r.requiredQuantity,
                    description: r.description,
                    categoryId: r.categoryId,
                    categoryName: r.category ? r.category.name : null
                })),
                createdAt: completeBooking.createdAt,
                updatedAt: completeBooking.updatedAt
            };
        } catch (error) {
            await queryRunner.rollbackTransaction();
            throw error;
        } finally {
            await queryRunner.release();
        }
    }

    /**
     * Get all bookings with pagination and filters
     * ADMIN: all bookings + optional filters
     * EXECUTIVE: where executiveId = user.id + optional filters
     * CUSTOMER: where customerId = user.id + optional filters
     */
    static async getAllBookings(user, {
        page = 1, limit = 10, status, customerId, executiveId, fromDate, toDate
    }) {
        const bookingRepository = AppDataSource.getRepository('Booking');

        const where = {};

        if (user.role === 'EXECUTIVE') {
            where.executiveId = user.id;
        } else if (user.role === 'CUSTOMER') {
            where.customerId = user.id;
        }
        // ADMIN: no restriction

        if (status) {
            where.status = status;
        }
        if (customerId && user.role === 'ADMIN') {
            where.customerId = Number(customerId);
        }
        if (executiveId && user.role === 'ADMIN') {
            where.executiveId = Number(executiveId);
        }
        if (fromDate || toDate) {
            where.bookingDate = {};
            if (fromDate) where.bookingDate.gte = new Date(fromDate);
            if (toDate) where.bookingDate.lte = new Date(toDate);
        }

        const skip = (page - 1) * limit;

        const [bookings, total] = await bookingRepository.findAndCount({
            where,
            relations: ['customer', 'executive', 'requirements', 'requirements.category'],
            select: {
                id: true,
                bookingDate: true,
                siteAddress: true,
                description: true,
                status: true,
                customerId: true,
                executiveId: true,
                createdAt: true,
                updatedAt: true
            },
            skip,
            take: limit,
            order: { createdAt: 'DESC' }
        });

        const totalPages = Math.ceil(total / limit);

        return {
            data: bookings.map(b => ({
                id: b.id,
                bookingDate: b.bookingDate,
                siteAddress: b.siteAddress,
                description: b.description,
                status: b.status,
                customerId: b.customerId,
                executiveId: b.executiveId,
                customerName: b.customer ? b.customer.name : null,
                executiveName: b.executive ? b.executive.name : null,
                requirements: b.requirements ? b.requirements.map(r => ({
                    id: r.id,
                    requiredQuantity: r.requiredQuantity,
                    description: r.description,
                    categoryId: r.categoryId,
                    categoryName: r.category ? r.category.name : null
                })) : [],
                createdAt: b.createdAt,
                updatedAt: b.updatedAt
            })),
            pagination: {
                page: Number(page),
                limit: Number(limit),
                total,
                totalPages
            }
        };
    }

    /**
     * Get a single booking by ID with ownership check
     * ADMIN: any booking
     * EXECUTIVE: only assigned bookings
     * CUSTOMER: only own bookings
     */
    static async getBookingById(id, user) {
        const bookingRepository = AppDataSource.getRepository('Booking');

        const where = { id: Number(id) };

        if (user.role === 'EXECUTIVE') {
            where.executiveId = user.id;
        } else if (user.role === 'CUSTOMER') {
            where.customerId = user.id;
        }

        const booking = await bookingRepository.findOne({
            where,
            relations: ['customer', 'executive', 'requirements', 'requirements.category']
        });

        return booking;
    }

    /**
     * Update booking details and requirements
     * ADMIN: any booking
     * EXECUTIVE: only assigned, if status is PENDING or CONFIRMED
     * CUSTOMER: only own, if status is PENDING
     */
    static async updateBooking(id, data, user) {
        const bookingRepository = AppDataSource.getRepository('Booking');
        const requirementRepository = AppDataSource.getRepository('BookingRequirement');
        const categoryRepository = AppDataSource.getRepository('LabourCategory');

        const where = { id: Number(id) };

        if (user.role === 'EXECUTIVE') {
            where.executiveId = user.id;
        } else if (user.role === 'CUSTOMER') {
            where.customerId = user.id;
        }

        const booking = await bookingRepository.findOne({ where });

        if (!booking) {
            throw new AppError('Booking not found or you do not have permission to access this booking', 404);
        }

        // CUSTOMER can only update PENDING bookings
        if (user.role === 'CUSTOMER' && booking.status !== 'PENDING') {
            throw new AppError('Customers can only update bookings in PENDING status', 403);
        }

        // EXECUTIVE can only update PENDING or CONFIRMED bookings
        if (user.role === 'EXECUTIVE' && !['PENDING', 'CONFIRMED'].includes(booking.status)) {
            throw new AppError('Executives can only update bookings in PENDING or CONFIRMED status', 403);
        }

        // Update fields
        if (data.siteAddress !== undefined) booking.siteAddress = data.siteAddress.trim();
        if (data.description !== undefined) booking.description = data.description.trim() || null;
        if (data.bookingDate !== undefined) {
            const bookingDateObj = new Date(data.bookingDate);
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            if (bookingDateObj < today) {
                throw new AppError('Booking date must be today or a future date', 400);
            }
            booking.bookingDate = bookingDateObj;
        }

        // Update requirements if provided (only for PENDING bookings)
        if (data.requirements !== undefined) {
            if (booking.status !== 'PENDING') {
                throw new AppError('Requirements can only be updated when booking is in PENDING status', 400);
            }

            // Validate categories
            const categoryIds = data.requirements.map(r => r.categoryId);
            const uniqueCategoryIds = new Set(categoryIds);
            if (categoryIds.length !== uniqueCategoryIds.size) {
                throw new AppError('Duplicate category IDs are not allowed in requirements', 400);
            }

            for (const req of data.requirements) {
                const category = await categoryRepository.findOne({
                    where: { id: Number(req.categoryId), isActive: true }
                });
                if (!category) {
                    throw new AppError(`Invalid or inactive labour category: ID ${req.categoryId}`, 400);
                }
            }

            // Delete old requirements and create new ones in a transaction
            const queryRunner = AppDataSource.createQueryRunner();
            await queryRunner.connect();
            await queryRunner.startTransaction();

            try {
                await queryRunner.manager.delete(BookingRequirement, { bookingId: Number(id) });

                const requirementEntities = data.requirements.map(req =>
                    queryRunner.manager.create(BookingRequirement, {
                        requiredQuantity: req.requiredQuantity,
                        description: req.description ? req.description.trim() : null,
                        bookingId: Number(id),
                        categoryId: Number(req.categoryId)
                    })
                );

                await queryRunner.manager.save(requirementEntities);
                await queryRunner.commitTransaction();
            } catch (error) {
                await queryRunner.rollbackTransaction();
                throw error;
            } finally {
                await queryRunner.release();
            }
        }

        const updatedBooking = await bookingRepository.save(booking);

        // Fetch complete booking with requirements
        const completeBooking = await bookingRepository.findOne({
            where: { id: updatedBooking.id },
            relations: ['customer', 'executive', 'requirements', 'requirements.category']
        });

        return {
            id: completeBooking.id,
            bookingDate: completeBooking.bookingDate,
            siteAddress: completeBooking.siteAddress,
            description: completeBooking.description,
            status: completeBooking.status,
            customerId: completeBooking.customerId,
            executiveId: completeBooking.executiveId,
            requirements: completeBooking.requirements ? completeBooking.requirements.map(r => ({
                id: r.id,
                requiredQuantity: r.requiredQuantity,
                description: r.description,
                categoryId: r.categoryId,
                categoryName: r.category ? r.category.name : null
            })) : [],
            createdAt: completeBooking.createdAt,
            updatedAt: completeBooking.updatedAt
        };
    }

    /**
     * Update booking status
     * ADMIN: any booking
     * EXECUTIVE: only assigned bookings
     * CUSTOMER: NOT allowed
     */
    static async updateBookingStatus(id, { status }, user) {
        const bookingRepository = AppDataSource.getRepository('Booking');

        const where = { id: Number(id) };

        if (user.role === 'EXECUTIVE') {
            where.executiveId = user.id;
        } else if (user.role === 'CUSTOMER') {
            throw new AppError('Customers cannot update booking status directly', 403);
        }

        const booking = await bookingRepository.findOne({ where });

        if (!booking) {
            throw new AppError('Booking not found or you do not have permission to access this booking', 404);
        }

        // Enforce status transition rules
        const validTransitions = {
            PENDING: ['CONFIRMED', 'CANCELLED'],
            CONFIRMED: ['IN_PROGRESS', 'CANCELLED'],
            IN_PROGRESS: ['COMPLETED'],
            COMPLETED: [],
            CANCELLED: []
        };

        const allowedNext = validTransitions[booking.status];
        if (!allowedNext || !allowedNext.includes(status)) {
            throw new AppError(
                `Cannot transition booking from ${booking.status} to ${status}`,
                400
            );
        }

        // Prevent cancellation once IN_PROGRESS
        if (status === 'CANCELLED' && booking.status === 'IN_PROGRESS') {
            throw new AppError('Cannot cancel a booking that is already in progress', 400);
        }

        booking.status = status;
        const updatedBooking = await bookingRepository.save(booking);

        return {
            id: updatedBooking.id,
            status: updatedBooking.status,
            message: `Booking status updated to ${status}`
        };
    }

    /**
     * Assign an Executive to a booking
     * ADMIN only
     */
    static async assignExecutive(id, { executiveId }, user) {
        const bookingRepository = AppDataSource.getRepository('Booking');
        const userRepository = AppDataSource.getRepository('User');

        if (user.role !== 'ADMIN') {
            throw new AppError('Only ADMIN can assign an Executive to a booking', 403);
        }

        const booking = await bookingRepository.findOne({
            where: { id: Number(id) }
        });

        if (!booking) {
            throw new AppError('Booking not found', 404);
        }

        // Booking must not be cancelled or completed
        if (['CANCELLED', 'COMPLETED'].includes(booking.status)) {
            throw new AppError(
                `Cannot assign Executive to a booking with status ${booking.status}`,
                400
            );
        }

        // Verify executive exists and has EXECUTIVE role
        const executive = await userRepository.findOne({
            where: { id: Number(executiveId), role: 'EXECUTIVE' }
        });

        if (!executive) {
            throw new AppError('Invalid executive: user not found or not an EXECUTIVE', 400);
        }

        booking.executiveId = Number(executiveId);
        const updatedBooking = await bookingRepository.save(booking);

        return {
            id: updatedBooking.id,
            executiveId: updatedBooking.executiveId,
            executiveName: executive.name,
            message: `Executive assigned to booking successfully`
        };
    }
}