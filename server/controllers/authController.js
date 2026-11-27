import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { getJwtSecret } from '../config/env.js';

const generateToken = (id) => {
  return jwt.sign({ id }, getJwtSecret(), { expiresIn: '30d' });
};

// @desc    Auth user & get token
// @route   POST /api/auth/login
export const loginUser = async (req, res) => {
  try {
    const { employeeId, password } = req.body;

    if (!employeeId || !employeeId.trim() || !password) {
      return res.status(400).json({ success: false, message: 'Employee ID/email and password are required.' });
    }

    const trimmedIdentifier = employeeId.trim();

    const user = await User.findOne({
      $or: [
        { employeeId: trimmedIdentifier },
        { employeeId: trimmedIdentifier.toUpperCase() },
        { email: trimmedIdentifier.toLowerCase() }
      ]
    });

    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid employee ID or password.' });
    }

    if (user.status === 'Inactive') {
      return res.status(403).json({ success: false, message: 'Account is deactivated. Contact administrator.' });
    }

    // Strict bcrypt password verification only
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid employee ID or password.' });
    }

    return res.json({
      success: true,
      user: {
        id: user.employeeId,
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        designation: user.role === 'admin' ? 'Administrator' : 'Sales Representative',
        phone: user.phone,
        territory: user.territory,
        avatar: user.avatar
      },
      token: generateToken(user._id)
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get current user profile
// @route   GET /api/auth/me
export const getMe = async (req, res) => {
  try {
    return res.json({
      success: true,
      user: {
        id: req.user.employeeId,
        _id: req.user._id,
        name: req.user.name,
        email: req.user.email,
        role: req.user.role,
        designation: req.user.role === 'admin' ? 'Administrator' : 'Sales Representative',
        phone: req.user.phone,
        territory: req.user.territory,
        avatar: req.user.avatar,
        status: req.user.status
      }
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};
