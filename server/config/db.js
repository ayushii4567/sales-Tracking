import mongoose from 'mongoose';

let cached = globalThis.__mongooseCache;
if (!cached) {
  cached = globalThis.__mongooseCache = {
    conn: null,
    promise: null,
    listenersBound: false
  };
}

const connectDB = async () => {
  if (!process.env.MONGO_URI) {
    throw new Error('MONGO_URI environment variable is missing.');
  }

  if (cached.conn && mongoose.connection.readyState === 1) {
    return cached.conn;
  }

  if (!cached.listenersBound) {
    mongoose.connection.on('disconnected', () => {
      console.error('❌ MongoDB disconnected.');
      cached.conn = null;
      cached.promise = null;
    });
    mongoose.connection.on('error', () => {
      cached.conn = null;
      cached.promise = null;
    });
    mongoose.connection.on('reconnected', () => {
      console.log('✅ MongoDB reconnected.');
    });
    cached.listenersBound = true;
  }

  if (!cached.promise) {
    cached.promise = mongoose
      .connect(process.env.MONGO_URI, {
        serverSelectionTimeoutMS: 10000,
        bufferCommands: false,
        maxPoolSize: 10
      })
      .then((mongooseInstance) => {
        console.log(`✅ MongoDB Connected: ${mongooseInstance.connection.host}`);
        return mongooseInstance;
      })
      .catch((error) => {
        console.error(`❌ MongoDB Connection Error: ${error.message}`);
        cached.promise = null;
        cached.conn = null;
        throw error;
      });
  }

  cached.conn = await cached.promise;
  return cached.conn;
};

export default connectDB;
