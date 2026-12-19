const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.resolve(__dirname, '..', '.env') });

const createApp = require('./app');
const { connectDB, disconnectDB } = require('./config/db');

const PORT = parseInt(process.env.PORT, 10) || 5000;

const startServer = async () => {
  try {
    if (!process.env.JWT_SECRET) {
      throw new Error('JWT_SECRET is missing in server/.env');
    }

    await connectDB();

    const app = createApp();
    const server = app.listen(PORT, () => {
      console.log(`BugTrail API listening on http://localhost:${PORT}`);
      console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
    });

    const shutdown = async (signal) => {
      console.log(`\n${signal} received. Shutting down gracefully...`);
      server.close(async () => {
        await disconnectDB();
        process.exit(0);
      });
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (err) {
    console.error(`\n[BugTrail Startup Error] ${err.message}\n`);
    if (err.code === 'MISSING_MONGO_URI') {
      console.error('Copy server/.env.example to server/.env and configure your MongoDB Atlas URI.');
    }
    process.exit(1);
  }
};

startServer();
