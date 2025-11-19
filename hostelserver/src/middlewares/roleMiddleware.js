/**
 * Role-based middleware factory.
 * Usage: import roleMiddleware from './roleMiddleware.js'; router.post(..., authMiddleware, roleMiddleware('admin'), handler)
 * It checks req.user.role and also allows fallback via ADMIN_EMAILS env var (comma-separated list).
 */
export default function roleMiddleware(requiredRole = 'admin') {
	return (req, res, next) => {
		try {
			if (!req.user) return res.status(401).json({ message: 'Unauthorized' });

			// If user object contains a role property, use it
			if (req.user.role && req.user.role === requiredRole) return next();

			// Fallback: check ADMIN_EMAILS env var (comma-separated)
			const adminEmails = process.env.ADMIN_EMAILS ? process.env.ADMIN_EMAILS.split(',').map(s => s.trim().toLowerCase()) : [];
			if (req.user.email && adminEmails.includes(req.user.email.toLowerCase())) return next();

			// Not authorized
			return res.status(403).json({ message: 'Forbidden: admin role required' });
		} catch (err) {
			console.error('roleMiddleware error:', err);
			return res.status(500).json({ message: 'Internal server error' });
		}
	};
}

