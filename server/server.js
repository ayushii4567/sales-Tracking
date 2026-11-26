import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
import connectDB from './config/db.js';
import { validateEnv } from './config/env.js';
import authRoutes from './routes/authRoutes.js';
import visitRoutes from './routes/visitRoutes.js';
import employeeRoutes from './routes/employeeRoutes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '.env') });

// Fail immediately if required security/database env vars are missing or weak
validateEnv();

const app = express();

// Trust reverse proxy in production / Vercel for HTTPS awareness
if (process.env.NODE_ENV === 'production' || process.env.VERCEL === '1') {
  app.set('trust proxy', 1);
}

// Strict CORS configuration (supports configured CLIENT_URL + Vercel preview/production deployment hosts)
const configuredOrigins = (process.env.CLIENT_URL || '')
  .split(',')
  .map((o) => o.trim().replace(/\/+$/, ''))
  .filter(Boolean);

const vercelOrigins = [
  process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '',
  process.env.VERCEL_BRANCH_URL ? `https://${process.env.VERCEL_BRANCH_URL}` : '',
  process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : ''
].filter(Boolean);

const devOrigins = ['http://localhost:5173', 'http://localhost:5174', 'http://localhost:3000'];

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) {
        return callback(null, true);
      }
      const normalizedOrigin = origin.replace(/\/+$/, '');
      const validList =
        process.env.NODE_ENV === 'production'
          ? [...configuredOrigins, ...(process.env.VERCEL === '1' ? vercelOrigins : [])]
          : [...configuredOrigins, ...vercelOrigins, ...devOrigins];

      if (validList.includes(normalizedOrigin)) {
        return callback(null, true);
      }
      return callback(new Error('Blocked by CORS policy'));
    },
    credentials: true
  })
);

// Keep JSON limit under Vercel's 4.5MB serverless payload ceiling
app.use(express.json({ limit: '4mb' }));
app.use(express.urlencoded({ extended: true, limit: '4mb' }));

// Health Check API (establishes cached DB connection if needed, returns 503 if disconnected)
app.get('/api/health', async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      await connectDB();
    }
  } catch {
    // ReadyState check below returns 503 cleanly
  }

  const readyState = mongoose.connection.readyState;
  const isDbConnected = readyState === 1;

  res.status(isDbConnected ? 200 : 503).json({
    status: isDbConnected ? 'online' : 'unhealthy',
    database: isDbConnected ? 'connected' : 'disconnected',
    readyState,
    system: 'Sales Visit Tracking Enterprise Backend',
    timestamp: new Date().toISOString()
  });
});

// Ensure cached MongoDB connection is active before serving API routes (serverless cold-start safe)
app.use('/api', async (req, res, next) => {
  try {
    await connectDB();
    return next();
  } catch {
    return res.status(503).json({
      success: false,
      message: 'Database service unavailable. Please try again shortly.'
    });
  }
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/visits', visitRoutes);
app.use('/api/employees', employeeRoutes);

// JSON 404 for unknown API paths
app.use('/api', (req, res) => {
  res.status(404).json({ success: false, message: 'API route not found.' });
});

// Error Handler
app.use((err, req, res, _next) => {
  const statusCode =
    err.message === 'Blocked by CORS policy' ? 403 : err.type === 'entity.too.large' ? 413 : 500;
  if (process.env.NODE_ENV !== 'production') {
    console.error(err.stack);
  } else {
    console.error(err.message);
  }
  res.status(statusCode).json({
    success: false,
    message:
      process.env.NODE_ENV === 'production' && statusCode === 500
        ? 'Internal Server Error'
        : err.message || 'Internal Server Error'
  });
});

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    await connectDB();
    app.listen(PORT, () => {
      console.log(`🚀 Node.js API Server running on port ${PORT} [${process.env.NODE_ENV || 'development'}]`);
      console.log(`📍 Health check: http://localhost:${PORT}/api/health`);
    });
  } catch (err) {
    console.error('❌ Server startup aborted due to database connection failure:', err.message);
    process.exit(1);
  }
}

const isDirectExecution =
  process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;

if (process.env.VERCEL !== '1' && isDirectExecution) {
  startServer();
}

export default app;
