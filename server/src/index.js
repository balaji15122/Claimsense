// [ClaimSense] Deps: express, mongoose | Purpose: Server entry point that connects to MongoDB, starts HTTP server, and handles shutdown.
const env = require('./config/env');
const { connectDB, disconnectDB } = require('./config/db');
const app = require('./app');
const logger = require('./utils/logger');

async function start() {
  await connectDB();
  const server = app.listen(env.PORT, () => {
    logger.info(`ClaimSense API listening on port ${env.PORT}`, { mockAi: env.MOCK_AI });
  });

  const shutdown = async () => {
    logger.info('Shutting down ClaimSense API');
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

start().catch((err) => {
  logger.error('Failed to start server', { message: err.message });
  process.exit(1);
});
