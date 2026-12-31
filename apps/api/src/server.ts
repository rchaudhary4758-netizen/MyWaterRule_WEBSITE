import type { Server } from 'node:http';

import { createApp } from './app.js';
import { connectDatabase, disconnectDatabase } from './config/database.js';
import { environment } from './config/environment.js';
import { configureDnsServers } from './utils/dnsConfig.js';
import { logger } from './utils/logger.js';

const SHUTDOWN_TIMEOUT_MS = 10_000;

let httpServer: Server | null = null;
let isShuttingDown = false;

async function shutdown(signal: string, exitCode = 0): Promise<void> {
  if (isShuttingDown) {
    return;
  }
  isShuttingDown = true;

  logger.info('Starting graceful shutdown', { signal });

  const forceExitTimer = setTimeout(() => {
    logger.error('Graceful shutdown timed out; forcing exit', { timeoutMs: SHUTDOWN_TIMEOUT_MS });
    process.exit(1);
  }, SHUTDOWN_TIMEOUT_MS);
  forceExitTimer.unref();

  try {
    if (httpServer) {
      await new Promise<void>((resolve, reject) => {
        httpServer?.close((error) => {
          if (error) {
            reject(error);
            return;
          }
          resolve();
        });
      });
      logger.info('HTTP server closed');
    }

    await disconnectDatabase();
    clearTimeout(forceExitTimer);
    logger.info('Graceful shutdown complete');
    process.exit(exitCode);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    logger.error('Error during graceful shutdown', { error: message });
    clearTimeout(forceExitTimer);
    process.exit(1);
  }
}

async function startServer(): Promise<void> {
  try {
    configureDnsServers(environment.mongodbUri);
    await connectDatabase();

    const app = createApp();
    httpServer = app.listen(environment.port, () => {
      logger.info('API server started', {
        port: environment.port,
        nodeEnv: environment.nodeEnv,
      });
    });

    httpServer.on('error', (error: NodeJS.ErrnoException) => {
      logger.error('HTTP server error', { error: error.message, code: error.code });
      void shutdown('serverError', 1);
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    logger.error('Failed to start API server', { error: message });
    await disconnectDatabase().catch(() => undefined);
    process.exit(1);
  }
}

process.on('SIGINT', () => {
  void shutdown('SIGINT');
});

process.on('SIGTERM', () => {
  void shutdown('SIGTERM');
});

process.on('unhandledRejection', (reason) => {
  const message = reason instanceof Error ? reason.message : String(reason);
  logger.error('Unhandled promise rejection', { error: message });
  void shutdown('unhandledRejection', 1);
});

process.on('uncaughtException', (error) => {
  logger.error('Uncaught exception', { error: error.message });
  void shutdown('uncaughtException', 1);
});

void startServer();
