import mongoose from 'mongoose';

const locationSubSchema = new mongoose.Schema(
  {
    latitude: { type: Number, required: true },
    longitude: { type: Number, required: true },
    accuracy: { type: Number, default: 0 },
    timestamp: { type: String, default: '' },
    address: { type: String, default: '' },
    isSimulated: { type: Boolean, default: false }
  },
  { _id: false }
);

const visitSchema = new mongoose.Schema(
  {
    employeeId: { type: String, required: true, ref: 'User' },
    employeeName: { type: String, required: true },
    customerName: { type: String, required: true },
    personMet: { type: String, required: true },
    contactNumber: { type: String, default: '' },
    date: { type: String, required: true }, // Format: YYYY-MM-DD
    startTime: { type: String, required: true }, // e.g. "10:30 AM"
    endTime: { type: String, default: null }, // e.g. "11:15 AM"
    durationMinutes: { type: Number, default: 0 },
    checkInLocation: { type: locationSubSchema, required: true },
    checkOutLocation: { type: locationSubSchema, default: null },
    status: { type: String, enum: ['In Progress', 'Completed'], default: 'In Progress' },
    remarks: { type: String, default: '' },
    checkoutRemarks: { type: String, default: '' }
  },
  { timestamps: true }
);

// Partial unique index: Guarantees at database level that an employee can NEVER have more than 1 active "In Progress" visit,
// even under concurrent/simultaneous API check-in requests!
visitSchema.index(
  { employeeId: 1, status: 1 },
  { unique: true, partialFilterExpression: { status: 'In Progress' } }
);

const Visit = mongoose.model('Visit', visitSchema);
export default Visit;
