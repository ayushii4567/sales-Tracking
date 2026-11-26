import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { getJwtSecret } from '../config/env.js';

export const protect = async (req, res, next) => {
  let token;
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {
      token = req.headers.authorization.split(' ')[1];
      const decoded = jwt.verify(token, getJwtSecret());
      const user = await User.findById(decoded.id).select('-password');

      if (!user) {
        return res.status(401).json({ success: false, message: 'User belonging to this token no longer exists.' });
      }

      if (user.status === 'Inactive') {
        return res.status(403).json({ success: false, message: 'Account is deactivated. Access revoked.' });
      }

      req.user = user;
      return next();
    } catch {
      return res.status(401).json({ success: false, message: 'Not authorized, token invalid or expired.' });
    }
  }

  return res.status(401).json({ success: false, message: 'Not authorized, no token provided.' });
};

export const adminOnly = (req, res, next) => {
  if (req.user && req.user.role === 'admin') {
    return next();
  }
  return res.status(403).json({ success: false, message: 'Forbidden: Admin access required.' });
};
