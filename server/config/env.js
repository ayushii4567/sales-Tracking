const KNOWN_WEAK_SECRETS = new Set([
  'secret',
  'super_secret_jwt_key_sales_track_2026_inext',
  'your_production_secure_jwt_secret_change_this_before_deploy'
]);

export function validateEnv() {
  if (!process.env.MONGO_URI) {
    throw new Error('FATAL: MONGO_URI environment variable is required.');
  }

  const secret = process.env.JWT_SECRET;
  if (!secret || !secret.trim()) {
    throw new Error('FATAL: JWT_SECRET environment variable is required.');
  }

  if (process.env.NODE_ENV === 'production') {
    if (secret.length < 32 || KNOWN_WEAK_SECRETS.has(secret)) {
      throw new Error(
        'FATAL: JWT_SECRET must be a unique, high-entropy secret of at least 32 characters in production.'
      );
    }
    if (!process.env.CLIENT_URL || !process.env.CLIENT_URL.trim()) {
      throw new Error('FATAL: CLIENT_URL environment variable is required for CORS in production.');
    }
  }
}

export function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret || !secret.trim()) {
    throw new Error('JWT_SECRET environment variable is missing.');
  }
  return secret;
}
