const AppError = require('../utils/AppError');

/**
 * Returns middleware that allows only users with specified roles.
 * Must be used after the protect middleware.
 *
 * Usage: authorize('admin') or authorize('admin', 'user')
 */
const authorize = (...allowedRoles) => (req, res, next) => {
  if (!allowedRoles.includes(req.user.role)) {
    return next(
      new AppError(
        `Access denied. Required role: ${allowedRoles.join(' or ')}.`,
        403
      )
    );
  }
  next();
};

module.exports = { authorize };
