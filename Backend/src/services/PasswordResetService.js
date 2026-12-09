const crypto = require('crypto');
const { AppDataSource } = require('../config/database');
const bcrypt = require('bcryptjs');
const { AppError } = require('../middlewares/error.middleware');

class PasswordResetService {

    /**
     * Generate a password reset token for a user
     * Token is a random string stored as hash in database with 15-minute expiry
     */
    static async forgotPassword(email) {
        const userRepository = AppDataSource.getRepository('User');

        const user = await userRepository.findOne({
            where: { email }
        });

        if (!user) {
            // Return success even if user not found (prevent email enumeration)
            return { message: 'If an account exists with this email, a password reset link has been sent.' };
        }

        if (!user.isActive) {
            throw new AppError('Your account is inactive', 403);
        }

        // Generate random reset token (32 bytes = 64 hex characters)
        const resetToken = crypto.randomBytes(32).toString('hex');

        // Hash the token before storing in database (never store plain text)
        const hashedToken = await bcrypt.hash(resetToken, 12);

        // Set expiry to 15 minutes from now
        const resetPasswordExpires = new Date(Date.now() + 15 * 60 * 1000);

        // Store hashed token and expiry in user entity
        user.resetPasswordToken = hashedToken;
        user.resetPasswordExpires = resetPasswordExpires;
        await userRepository.save(user);

        // In production, you would send an email here with the reset link
        // Example: sendEmail(user.email, 'Password Reset', `Reset your password at: http://frontend/reset-password?token=${resetToken}`)

        // For development, log the token (remove in production)
        if (process.env.NODE_ENV === 'development') {
            console.log(`🔑 Password reset token for ${email}: ${resetToken}`);
            console.log(`⏰ Token expires at: ${resetPasswordExpires.toISOString()}`);
        }

        return {
            message: 'If an account exists with this email, a password reset link has been sent.',
            // Only include token in development for testing
            ...(process.env.NODE_ENV === 'development' && { resetToken })
        };
    }

    /**
     * Reset password using a valid reset token
     */
    static async resetPassword(token, newPassword) {
        const userRepository = AppDataSource.getRepository('User');

        // Find user by reset password token hash
        // We can't look up by hash directly, so we find users with non-null tokens
        // and compare the incoming token against each stored hash
        const users = await userRepository.find({
            where: {
                resetPasswordToken: {
                    // TypeORM doesn't support IS NOT NULL directly in where,
                    // so we fetch all users and filter in memory
                }
            }
        });

        // Filter users with non-null resetPasswordToken
        const validUsers = users.filter(u => u.resetPasswordToken);

        let matchedUser = null;
        let tokenMatch = false;

        for (const user of validUsers) {
            const isMatch = await bcrypt.compare(token, user.resetPasswordToken);
            if (isMatch) {
                matchedUser = user;
                tokenMatch = true;
                break;
            }
        }

        if (!tokenMatch || !matchedUser) {
            throw new AppError('Invalid password reset token', 400);
        }

        const user = matchedUser;

        // Check if token has expired
        if (!user.resetPasswordExpires || new Date(user.resetPasswordExpires) < new Date()) {
            throw new AppError('Password reset token has expired', 400);
        }

        if (!user.isActive) {
            throw new AppError('Your account is inactive', 403);
        }

        // Hash new password
        const hashedPassword = await bcrypt.hash(newPassword, 12);

        // Update password and clear reset token fields (single-use token)
        user.password = hashedPassword;
        user.resetPasswordToken = null;
        user.resetPasswordExpires = null;
        await userRepository.save(user);

        return {
            message: 'Password has been reset successfully. You can now login with your new password.'
        };
    }
}

module.exports = PasswordResetService;