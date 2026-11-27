import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import User from '../models/User.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[+\d\s()-]{7,18}$/;

function formatEmployee(emp) {
  return {
    _id: emp._id,
    id: emp.employeeId,
    name: emp.name,
    email: emp.email,
    phone: emp.phone,
    role: emp.role,
    territory: emp.territory,
    avatar: emp.avatar,
    status: emp.status,
    joinDate: emp.createdAt ? emp.createdAt.toISOString().split('T')[0] : new Date().toISOString().split('T')[0]
  };
}

function buildEmployeeLookup(idParam) {
  if (!idParam || typeof idParam !== 'string') return null;
  if (idParam.startsWith('EMP')) {
    return { employeeId: idParam, role: 'sales_rep' };
  }
  if (mongoose.Types.ObjectId.isValid(idParam)) {
    return { _id: idParam, role: 'sales_rep' };
  }
  return null;
}

async function generateNextEmployeeId() {
  const existing = await User.find({ role: 'sales_rep', employeeId: /^EMP\d+$/ })
    .select('employeeId')
    .lean();

  let maxNum = 100;
  for (const item of existing) {
    const num = parseInt(item.employeeId.replace('EMP', ''), 10);
    if (!Number.isNaN(num) && num > maxNum) {
      maxNum = num;
    }
  }
  return `EMP${maxNum + 1}`;
}

// @desc    Get all sales representatives
// @route   GET /api/employees
export const getEmployees = async (req, res) => {
  try {
    const employees = await User.find({ role: 'sales_rep' })
      .select('-password')
      .sort({ createdAt: -1 });

    const formatted = employees.map(formatEmployee);
    return res.json({ success: true, count: formatted.length, employees: formatted });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Add new sales representative (requires explicit secure password)
// @route   POST /api/employees
export const addEmployee = async (req, res) => {
  try {
    const { name, email, phone, territory, password, avatar } = req.body;

    if (!name?.trim() || !email?.trim() || !phone?.trim()) {
      return res.status(400).json({ success: false, message: 'Name, email, and phone are required.' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    if (!EMAIL_REGEX.test(normalizedEmail)) {
      return res.status(400).json({ success: false, message: 'Please enter a valid email address.' });
    }

    const trimmedPhone = phone.trim();
    if (!PHONE_REGEX.test(trimmedPhone)) {
      return res.status(400).json({
        success: false,
        message: 'Mobile number must be 7 to 18 digits/characters.'
      });
    }

    if (!password || typeof password !== 'string' || password.length < 8) {
      return res.status(400).json({
        success: false,
        message: 'A custom password of at least 8 characters is required.'
      });
    }

    if (avatar && typeof avatar === 'string' && avatar.length > 1500000) {
      return res.status(413).json({
        success: false,
        message: 'Profile photo payload exceeds size limit. Please upload a smaller image.'
      });
    }

    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(400).json({ success: false, message: 'An employee with this email already exists.' });
    }

    const employeeId = await generateNextEmployeeId();
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const employee = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      phone: trimmedPhone,
      territory: territory?.trim() || 'Assigned Territory',
      employeeId,
      password: hashedPassword,
      role: 'sales_rep',
      avatar: typeof avatar === 'string' ? avatar.trim() : '',
      status: 'Active'
    });

    return res.status(201).json({
      success: true,
      employee: formatEmployee(employee)
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: 'An employee with this email or Employee ID already exists.'
      });
    }
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Update employee details (and optionally reset password)
// @route   PUT /api/employees/:id
export const updateEmployee = async (req, res) => {
  try {
    const { name, email, phone, territory, avatar, status, password } = req.body;
    const query = buildEmployeeLookup(req.params.id);
    if (!query) {
      return res.status(404).json({ success: false, message: 'Employee not found.' });
    }

    const employee = await User.findOne(query);
    if (!employee) {
      return res.status(404).json({ success: false, message: 'Employee not found.' });
    }

    if (email !== undefined) {
      const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
      if (!normalizedEmail || !EMAIL_REGEX.test(normalizedEmail)) {
        return res.status(400).json({ success: false, message: 'Please enter a valid email address.' });
      }
      const conflict = await User.findOne({ email: normalizedEmail, _id: { $ne: employee._id } });
      if (conflict) {
        return res.status(400).json({ success: false, message: 'Another account already uses this email.' });
      }
      employee.email = normalizedEmail;
    }

    if (phone !== undefined) {
      const trimmedPhone = typeof phone === 'string' ? phone.trim() : '';
      if (!trimmedPhone || !PHONE_REGEX.test(trimmedPhone)) {
        return res.status(400).json({
          success: false,
          message: 'Mobile number must be 7 to 18 digits/characters.'
        });
      }
      employee.phone = trimmedPhone;
    }

    if (password && password.length > 0) {
      if (password.length < 8) {
        return res.status(400).json({
          success: false,
          message: 'New password must be at least 8 characters.'
        });
      }
      const salt = await bcrypt.genSalt(10);
      employee.password = await bcrypt.hash(password, salt);
    }

    if (avatar && typeof avatar === 'string' && avatar.length > 1500000) {
      return res.status(413).json({
        success: false,
        message: 'Profile photo payload exceeds size limit. Please upload a smaller image.'
      });
    }

    if (name !== undefined) {
      const trimmedName = typeof name === 'string' ? name.trim() : '';
      if (!trimmedName) {
        return res.status(400).json({ success: false, message: 'Full name cannot be empty.' });
      }
      employee.name = trimmedName;
    }
    if (territory !== undefined) {
      employee.territory = typeof territory === 'string' && territory.trim()
        ? territory.trim()
        : 'Assigned Territory';
    }
    if (avatar !== undefined) {
      employee.avatar = typeof avatar === 'string' ? avatar.trim() : '';
    }
    if (status === 'Active' || status === 'Inactive') employee.status = status;

    await employee.save();

    return res.json({
      success: true,
      employee: formatEmployee(employee)
    });
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(404).json({ success: false, message: 'Employee not found.' });
    }
    if (error.code === 11000) {
      return res.status(400).json({ success: false, message: 'Another account already uses this email.' });
    }
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Update employee status (Active/Inactive)
// @route   PUT /api/employees/:id/toggle-status
export const toggleEmployeeStatus = async (req, res) => {
  try {
    const query = buildEmployeeLookup(req.params.id);
    if (!query) {
      return res.status(404).json({ success: false, message: 'Employee not found.' });
    }

    const user = await User.findOne(query);
    if (!user) {
      return res.status(404).json({ success: false, message: 'Employee not found.' });
    }

    user.status = user.status === 'Active' ? 'Inactive' : 'Active';
    await user.save();

    return res.json({
      success: true,
      employee: {
        _id: user._id,
        id: user.employeeId,
        status: user.status
      }
    });
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(404).json({ success: false, message: 'Employee not found.' });
    }
    return res.status(500).json({ success: false, message: error.message });
  }
};
