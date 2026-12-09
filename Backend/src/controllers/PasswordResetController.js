const PasswordResetService = require('../services/PasswordResetService');

class PasswordResetController {

    /**
     * Forgot password - send reset link
     * POST /api/auth/forgot-password
     */
    static async forgotPassword(req, res) {
        const { email } = req.body;

        const result = await PasswordResetService.forgotPassword(email);

        return res.status(200).json({
            success: true,
            message: result.message,
            ...(result.resetToken && { resetToken: result.resetToken })
        });
    }

    /**
     * Reset password - set new password using token
     * POST /api/auth/reset-password
     */
    static async resetPassword(req, res) {
        const { token, password } = req.body;

        const result = await PasswordResetService.resetPassword(token, password);

        return res.status(200).json({
            success: true,
            message: result.message
        });
    }
}

module.exports = PasswordResetController;