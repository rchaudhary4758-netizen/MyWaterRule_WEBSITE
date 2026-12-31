import type { DatabaseConnectionStatus } from '@my-water-rule/shared';
import mongoose from 'mongoose';

import { logger } from '../utils/logger.js';
import { environment } from './environment.js';

let listenersRegistered = false;

function registerConnectionListeners(): void {
  if (listenersRegistered) {
    return;
  }
  listenersRegistered = true;

  mongoose.connection.on('connected', () => {
    logger.info('MongoDB connection established');
  });

  mongoose.connection.on('disconnected', () => {
    logger.warn('MongoDB connection disconnected');
  });

  mongoose.connection.on('error', (error: Error) => {
    logger.error('MongoDB connection error', { error: error.message });
  });
}

export async function connectDatabase(): Promise<void> {
  mongoose.set('strictQuery', true);
  registerConnectionListeners();

  await mongoose.connect(environment.mongodbUri, {
    serverSelectionTimeoutMS: 15000,
    socketTimeoutMS: 45000,
    maxPoolSize: 20,
    minPoolSize: 2,
    heartbeatFrequencyMS: 10000,
    autoIndex: !environment.isProduction,
  });
}

export async function disconnectDatabase(): Promise<void> {
  if (mongoose.connection.readyState === 0) {
    return;
  }

  await mongoose.disconnect();
}

export function getDatabaseStatus(): DatabaseConnectionStatus {
  switch (mongoose.connection.readyState) {
    case 1:
      return 'connected';
    case 2:
      return 'connecting';
    case 3:
      return 'disconnecting';
    default:
      return 'disconnected';
  }
}
