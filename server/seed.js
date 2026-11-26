import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import connectDB from './config/db.js';
import User from './models/User.js';
import Visit from './models/Visit.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '.env') });

const seedDatabase = async () => {
  // Hard guard against running in production
  if (process.env.NODE_ENV === 'production') {
    console.error('❌ Refusing to run destructive seed script when NODE_ENV=production.');
    process.exit(1);
  }

  // Require explicit CLI flag to avoid accidental wipes
  if (!process.argv.includes('--confirm-wipe')) {
    console.error(
      '❌ Safety block: seed.js clears existing users and visits. Re-run with --confirm-wipe only in a non-production test database.'
    );
    process.exit(1);
  }

  const adminPass = process.env.SEED_ADMIN_PASSWORD;
  const salesPass = process.env.SEED_SALES_PASSWORD;

  if (!adminPass || adminPass.length < 8 || !salesPass || salesPass.length < 8) {
    console.error(
      '❌ Missing credentials: Set SEED_ADMIN_PASSWORD and SEED_SALES_PASSWORD (min 8 chars) in environment before seeding.'
    );
    process.exit(1);
  }

  try {
    await connectDB();

    console.log('Clearing existing non-production collections...');
    await User.deleteMany({});
    await Visit.deleteMany({});

    console.log('Seeding Users...');
    const adminPassword = await bcrypt.hash(adminPass, 10);
    const salesPassword = await bcrypt.hash(salesPass, 10);

    await User.create([
      {
        name: 'Anshika Dubey',
        email: 'admin@inextsoftware.in',
        employeeId: 'INS001',
        password: adminPassword,
        role: 'admin',
        phone: '+91 7880091996',
        territory: 'Headquarters - Raipur',
        avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=256&q=80',
        status: 'Active'
      },
      {
        name: 'Rahul Verma',
        email: 'rahul.verma@inextsoftware.in',
        employeeId: 'EMP101',
        password: salesPassword,
        role: 'sales_rep',
        phone: '+91 98271 44521',
        territory: 'Raipur Central & Pandri',
        avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=256&q=80',
        status: 'Active'
      },
      {
        name: 'Pooja Sharma',
        email: 'pooja.sharma@inextsoftware.in',
        employeeId: 'EMP102',
        password: salesPassword,
        role: 'sales_rep',
        phone: '+91 94252 88190',
        territory: 'Bhilai & Durg Industrial Area',
        avatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=256&q=80',
        status: 'Active'
      }
    ]);

    console.log('Seeding Initial Visits...');
    await Visit.create([
      {
        employeeId: 'EMP101',
        employeeName: 'Rahul Verma',
        customerName: 'Shree Balaji Electricals',
        personMet: 'Sunil Agrawal (Owner)',
        contactNumber: '+91 98271 11223',
        date: '2026-10-14',
        startTime: '10:30 AM',
        endTime: null,
        durationMinutes: 0,
        checkInLocation: {
          latitude: 21.2514,
          longitude: 81.6296,
          accuracy: 12,
          timestamp: '2026-10-14T10:30:15Z',
          address: 'Pandri Cloth Market, Raipur, Chhattisgarh 492004',
          isSimulated: false
        },
        status: 'In Progress',
        remarks: 'Product catalogue presentation for upcoming festive season.'
      },
      {
        employeeId: 'EMP102',
        employeeName: 'Pooja Sharma',
        customerName: 'Kailash Medical Equipment',
        personMet: 'Dr. Kailash Dewangan',
        contactNumber: '+91 94252 55667',
        date: '2026-10-14',
        startTime: '10:45 AM',
        endTime: '11:40 AM',
        durationMinutes: 55,
        checkInLocation: {
          latitude: 21.2188,
          longitude: 81.3855,
          accuracy: 15,
          timestamp: '2026-10-14T10:45:00Z',
          address: 'Civic Centre, Sector 5, Bhilai, Chhattisgarh 490006',
          isSimulated: false
        },
        checkOutLocation: {
          latitude: 21.2191,
          longitude: 81.3858,
          accuracy: 10,
          timestamp: '2026-10-14T11:40:00Z',
          address: 'Civic Centre, Sector 5, Bhilai, Chhattisgarh 490006',
          isSimulated: false
        },
        status: 'Completed',
        remarks: 'Order discussion for hospital sanitary supplies.'
      }
    ]);

    console.log('✅ MongoDB Seed completed successfully!');
    process.exit(0);
  } catch (err) {
    console.error('❌ Seeding error:', err);
    process.exit(1);
  }
};

seedDatabase();
