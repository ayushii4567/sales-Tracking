import Visit from '../models/Visit.js';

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

    // Strict validation
    if (!customerName || !customerName.trim()) {
      return res.status(400).json({ success: false, message: 'Customer or shop name is required.' });
    }
    if (!personMet || !personMet.trim()) {
      return res.status(400).json({ success: false, message: 'Person met name is required.' });
    }
    if (!checkInLocation || typeof checkInLocation.latitude !== 'number' || typeof checkInLocation.longitude !== 'number') {
      return res.status(400).json({ success: false, message: 'Valid GPS check-in coordinates are required.' });
    }

    // Authenticated employee identity is strictly taken from JWT req.user
    const empId = req.user.employeeId;
    const empName = req.user.name;

    // Check if employee is inactive
    if (req.user.status === 'Inactive') {
      return res.status(403).json({ success: false, message: 'Your account is deactivated. Cannot check in.' });
    }

    // Check if employee already has an active in-progress visit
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
    const dateStr = now.toISOString().split('T')[0];
    const timeStr = now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });

    const visit = await Visit.create({
      employeeId: empId,
      employeeName: empName,
      customerName: customerName.trim(),
      personMet: personMet.trim(),
      contactNumber: contactNumber?.trim() || '',
      date: dateStr,
      startTime: timeStr,
      checkInLocation,
      remarks: remarks?.trim() || '',
      status: 'In Progress'
    });

    res.status(201).json({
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
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    End/Check-out from a field visit
// @route   PUT /api/visits/:id/check-out
export const endVisit = async (req, res) => {
  try {
    const { checkOutLocation, checkoutRemarks } = req.body;
    const visitId = req.params.id;

    const visit = await Visit.findById(visitId);
    if (!visit) {
      return res.status(404).json({ success: false, message: 'Visit record not found.' });
    }

    // Authorization & Ownership check: Sales Reps can only complete their own visits
    if (req.user.role !== 'admin' && visit.employeeId !== req.user.employeeId) {
      return res.status(403).json({ success: false, message: 'Forbidden: You cannot complete another representative\'s visit.' });
    }

    // Lifecycle check & Network Timeout Retry (Idempotency):
    // If client retries because a previous checkout response timed out on network, return success with current state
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

    const now = new Date();
    const endTimeStr = now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });

    // Derive authoritative duration in minutes from server timestamps
    let duration = 15;
    try {
      const createdAtMs = new Date(visit.createdAt).getTime();
      const currentMs = now.getTime();
      duration = Math.max(1, Math.round((currentMs - createdAtMs) / 60000));
    } catch {
      duration = 15;
    }

    visit.endTime = endTimeStr;
    visit.checkOutLocation = checkOutLocation || null;
    visit.checkoutRemarks = checkoutRemarks || visit.remarks;
    visit.durationMinutes = duration;
    visit.status = 'Completed';

    await visit.save();

    res.json({
      success: true,
      visit: {
        ...visit.toObject(),
        id: visit._id.toString()
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get visits (isolated: Sales Reps get only their own, Admin gets all)
// @route   GET /api/visits
export const getVisits = async (req, res) => {
  try {
    const { employeeId, date, status, search } = req.query;
    let query = {};

    // Data Isolation: If caller is Sales Rep, strictly enforce employeeId = req.user.employeeId
    if (req.user.role === 'sales_rep') {
      query.employeeId = req.user.employeeId;
    } else if (employeeId && employeeId !== 'All') {
      query.employeeId = employeeId;
    }

    if (date && date !== 'all' && date !== 'All') query.date = date;
    if (status && status !== 'All') query.status = status;

    if (search) {
      query.$or = [
        { customerName: { $regex: search, $options: 'i' } },
        { personMet: { $regex: search, $options: 'i' } },
        { employeeName: { $regex: search, $options: 'i' } }
      ];
    }

    const visits = await Visit.find(query).sort({ createdAt: -1 });
    const formatted = visits.map(v => ({
      ...v.toObject(),
      id: v._id.toString()
    }));

    res.json({ success: true, count: formatted.length, visits: formatted });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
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

    res.json({
      success: true,
      activeVisit: visit ? { ...visit.toObject(), id: visit._id.toString() } : null
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
