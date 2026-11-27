import mongoose from 'mongoose';
import Visit from '../models/Visit.js';

const APP_TIMEZONE = process.env.APP_TIMEZONE || 'Asia/Kolkata';

function formatLocalDate(date) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: APP_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(date);
}

function formatLocalTime(date) {
  return date.toLocaleTimeString('en-US', {
    timeZone: APP_TIMEZONE,
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  });
}

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function sanitizeLocation(rawLocation) {
  if (!rawLocation || typeof rawLocation !== 'object') {
    return { valid: false, message: 'Valid GPS coordinates are required.' };
  }

  const lat = Number(rawLocation.latitude);
  const lng = Number(rawLocation.longitude);

  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
    lat < -90 ||
    lat > 90 ||
    lng < -180 ||
    lng > 180 ||
    (lat === 0 && lng === 0)
  ) {
    return { valid: false, message: 'GPS latitude and longitude must be valid finite coordinates.' };
  }

  const isSimulated = Boolean(rawLocation.isSimulated);
  if (process.env.NODE_ENV === 'production' && isSimulated) {
    return {
      valid: false,
      message: 'Simulated test GPS coordinates are not permitted in production.'
    };
  }

  const accuracyNum = Number(rawLocation.accuracy);
  return {
    valid: true,
    location: {
      latitude: Number(lat.toFixed(6)),
      longitude: Number(lng.toFixed(6)),
      accuracy: Number.isFinite(accuracyNum) && accuracyNum >= 0 ? Math.round(accuracyNum) : 0,
      timestamp:
        typeof rawLocation.timestamp === 'string' && rawLocation.timestamp.trim()
          ? rawLocation.timestamp.trim()
          : new Date().toISOString(),
      address: typeof rawLocation.address === 'string' ? rawLocation.address.trim() : '',
      isSimulated
    }
  };
}

// @desc    Start/Check-in to a new field visit
// @route   POST /api/visits/check-in
export const startVisit = async (req, res) => {
  try {
    const {
      customerName,
      personMet,
      contactNumber,
      remarks,
      checkInLocation
    } = req.body;

    if (!customerName || !customerName.trim()) {
      return res.status(400).json({ success: false, message: 'Customer or shop name is required.' });
    }
    if (!personMet || !personMet.trim()) {
      return res.status(400).json({ success: false, message: 'Person met name is required.' });
    }

    const trimmedContact = typeof contactNumber === 'string' ? contactNumber.trim() : '';
    if (trimmedContact && !/^[+\d\s()-]{7,18}$/.test(trimmedContact)) {
      return res.status(400).json({
        success: false,
        message: 'Contact phone number must be 7 to 18 digits/characters.'
      });
    }

    const locValidation = sanitizeLocation(checkInLocation);
    if (!locValidation.valid) {
      return res.status(400).json({ success: false, message: locValidation.message });
    }

    // Authenticated employee identity is strictly derived from JWT req.user
    const empId = req.user.employeeId;
    const empName = req.user.name;

    if (req.user.status === 'Inactive') {
      return res.status(403).json({ success: false, message: 'Your account is deactivated. Cannot check in.' });
    }

    const existingActive = await Visit.findOne({
      employeeId: empId,
      status: 'In Progress'
    });

    if (existingActive) {
      return res.status(400).json({
        success: false,
        message: 'You already have a visit currently In Progress. Please complete it first.'
      });
    }

    const now = new Date();
    const dateStr = formatLocalDate(now);
    const timeStr = formatLocalTime(now);

    const visit = await Visit.create({
      employeeId: empId,
      employeeName: empName,
      customerName: customerName.trim(),
      personMet: personMet.trim(),
      contactNumber: trimmedContact,
      date: dateStr,
      startTime: timeStr,
      checkInLocation: locValidation.location,
      remarks: typeof remarks === 'string' ? remarks.trim() : '',
      status: 'In Progress'
    });

    return res.status(201).json({
      success: true,
      visit: {
        ...visit.toObject(),
        id: visit._id.toString()
      }
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: 'Concurrency conflict: An active visit is already registered for this representative.'
      });
    }
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    End/Check-out from a field visit
// @route   PUT /api/visits/:id/check-out
export const endVisit = async (req, res) => {
  try {
    const { checkOutLocation, checkoutRemarks } = req.body;
    const visitId = req.params.id;

    if (!visitId || !mongoose.Types.ObjectId.isValid(visitId)) {
      return res.status(404).json({ success: false, message: 'Visit record not found.' });
    }

    const visit = await Visit.findById(visitId);
    if (!visit) {
      return res.status(404).json({ success: false, message: 'Visit record not found.' });
    }

    if (req.user.role !== 'admin' && visit.employeeId !== req.user.employeeId) {
      return res.status(403).json({
        success: false,
        message: "Forbidden: You cannot complete another representative's visit."
      });
    }

    // Network retry / duplicate submission idempotency
    if (visit.status === 'Completed') {
      return res.json({
        success: true,
        message: 'Visit already completed.',
        visit: {
          ...visit.toObject(),
          id: visit._id.toString()
        }
      });
    }

    let sanitizedCheckoutLoc = null;
    if (checkOutLocation !== undefined && checkOutLocation !== null) {
      const locValidation = sanitizeLocation(checkOutLocation);
      if (!locValidation.valid) {
        return res.status(400).json({ success: false, message: locValidation.message });
      }
      sanitizedCheckoutLoc = locValidation.location;
    }

    const now = new Date();
    const endTimeStr = formatLocalTime(now);

    const createdAtMs = visit.createdAt ? new Date(visit.createdAt).getTime() : NaN;
    const duration = Number.isFinite(createdAtMs)
      ? Math.max(1, Math.round((now.getTime() - createdAtMs) / 60000))
      : 1;

    visit.endTime = endTimeStr;
    visit.checkOutLocation = sanitizedCheckoutLoc;
    visit.checkoutRemarks = typeof checkoutRemarks === 'string' ? checkoutRemarks.trim() : '';
    visit.durationMinutes = duration;
    visit.status = 'Completed';

    await visit.save();

    return res.json({
      success: true,
      visit: {
        ...visit.toObject(),
        id: visit._id.toString()
      }
    });
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(404).json({ success: false, message: 'Visit record not found.' });
    }
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get visits (isolated: Sales Reps get only their own, Admin gets all)
// @route   GET /api/visits
export const getVisits = async (req, res) => {
  try {
    const { employeeId, date, status, search } = req.query;
    const query = {};

    if (req.user.role === 'sales_rep') {
      query.employeeId = req.user.employeeId;
    } else if (employeeId && employeeId !== 'All') {
      query.employeeId = employeeId;
    }

    if (date && date !== 'all' && date !== 'All') query.date = date;
    if (status && status !== 'All') query.status = status;

    if (search && typeof search === 'string' && search.trim()) {
      const safeRegex = escapeRegex(search.trim());
      query.$or = [
        { customerName: { $regex: safeRegex, $options: 'i' } },
        { personMet: { $regex: safeRegex, $options: 'i' } },
        { employeeName: { $regex: safeRegex, $options: 'i' } },
        { employeeId: { $regex: safeRegex, $options: 'i' } },
        { remarks: { $regex: safeRegex, $options: 'i' } },
        { checkoutRemarks: { $regex: safeRegex, $options: 'i' } }
      ];
    }

    const visits = await Visit.find(query).sort({ createdAt: -1 });
    const formatted = visits.map((v) => ({
      ...v.toObject(),
      id: v._id.toString()
    }));

    return res.json({ success: true, count: formatted.length, visits: formatted });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get active visit for an employee
// @route   GET /api/visits/active/:employeeId
export const getActiveVisit = async (req, res) => {
  try {
    const targetEmpId = req.user.role === 'sales_rep' ? req.user.employeeId : req.params.employeeId;

    const visit = await Visit.findOne({
      employeeId: targetEmpId,
      status: 'In Progress'
    });

    return res.json({
      success: true,
      activeVisit: visit ? { ...visit.toObject(), id: visit._id.toString() } : null
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};
