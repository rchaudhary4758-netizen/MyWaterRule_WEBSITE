import path from 'node:path';
import { fileURLToPath } from 'node:url';

import dotenv from 'dotenv';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const envFilePath = path.resolve(currentDir, '../../.env');

dotenv.config({ path: envFilePath });

type NodeEnvironment = 'development' | 'production' | 'test';

const VALID_NODE_ENVIRONMENTS: readonly NodeEnvironment[] = ['development', 'production', 'test'];

export interface SmtpConfig {
  readonly host: string;
  readonly port: number;
  readonly user: string;
  readonly pass: string;
  readonly from: string;
}

export interface EnvironmentConfig {
  readonly nodeEnv: NodeEnvironment;
  readonly isProduction: boolean;
  readonly port: number;
  readonly mongodbUri: string;
  readonly clientUrl: string;
  readonly jwtAccessSecret: string;
  readonly jwtAccessExpiresIn: string;
  readonly smtp: SmtpConfig | null;
}

function getRequiredEnvValue(name: string, errors: string[]): string {
  const rawValue = process.env[name]?.trim();
  if (!rawValue) {
    errors.push(`Missing required environment variable: ${name}`);
    return '';
  }
  return rawValue;
}

function parseNodeEnv(errors: string[]): NodeEnvironment {
  const rawNodeEnv = process.env.NODE_ENV?.trim() || 'development';
  if (VALID_NODE_ENVIRONMENTS.includes(rawNodeEnv as NodeEnvironment)) {
    return rawNodeEnv as NodeEnvironment;
  }
  errors.push(
    `Invalid NODE_ENV: "${rawNodeEnv}". Expected one of: ${VALID_NODE_ENVIRONMENTS.join(', ')}`,
  );
  return 'development';
}

function parsePort(errors: string[]): number {
  const rawPort = process.env.PORT?.trim();
  if (!rawPort) {
    errors.push('Missing required environment variable: PORT');
    return 0;
  }

  const parsedPort = Number(rawPort);
  if (!Number.isInteger(parsedPort) || parsedPort <= 0 || parsedPort > 65535) {
    errors.push(`Invalid PORT: "${rawPort}". Expected an integer between 1 and 65535`);
    return 0;
  }

  return parsedPort;
}

function parseMongoDbUri(errors: string[]): string {
  const uri = getRequiredEnvValue('MONGODB_URI', errors);
  if (uri && !uri.startsWith('mongodb://') && !uri.startsWith('mongodb+srv://')) {
    errors.push('Invalid MONGODB_URI: must start with "mongodb://" or "mongodb+srv://"');
    return '';
  }
  return uri;
}

function parseClientUrl(errors: string[]): string {
  const rawUrl = getRequiredEnvValue('CLIENT_URL', errors);
  if (!rawUrl) {
    return '';
  }

  try {
    const parsedUrl = new URL(rawUrl);
    if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
      errors.push('Invalid CLIENT_URL: protocol must be "http:" or "https:"');
      return '';
    }
    return parsedUrl.origin;
  } catch {
    errors.push(`Invalid CLIENT_URL: "${rawUrl}" is not a valid URL`);
    return '';
  }
}

function parseOptionalSmtp(errors: string[]): SmtpConfig | null {
  const host = process.env.SMTP_HOST?.trim() ?? '';
  const user = process.env.SMTP_USER?.trim() ?? '';
  const pass = process.env.SMTP_PASS?.trim() ?? '';
  const rawPort = process.env.SMTP_PORT?.trim() || '587';
  const from = process.env.EMAIL_FROM?.trim() || user;

  // Email is optional: if none of host/user/pass are set, disable cleanly.
  if (!host && !user && !pass) {
    return null;
  }

  if (!host || !user || !pass) {
    errors.push('Incomplete SMTP configuration: set SMTP_HOST, SMTP_USER, and SMTP_PASS together');
    return null;
  }

  const parsedPort = Number(rawPort);
  if (!Number.isInteger(parsedPort) || parsedPort <= 0 || parsedPort > 65535) {
    errors.push(`Invalid SMTP_PORT: "${rawPort}". Expected an integer between 1 and 65535`);
    return null;
  }

  return {
    host,
    port: parsedPort,
    user,
    pass,
    from,
  };
}

function loadEnvironment(): EnvironmentConfig {
  const errors: string[] = [];

  const nodeEnv = parseNodeEnv(errors);
  const port = parsePort(errors);
  const mongodbUri = parseMongoDbUri(errors);
  const clientUrl = parseClientUrl(errors);
  const jwtAccessSecret = getRequiredEnvValue('JWT_ACCESS_SECRET', errors);
  const jwtAccessExpiresIn = getRequiredEnvValue('JWT_ACCESS_EXPIRES_IN', errors);
  const smtp = parseOptionalSmtp(errors);

  if (nodeEnv === 'production' && jwtAccessSecret && jwtAccessSecret.length < 32) {
    errors.push('Invalid JWT_ACCESS_SECRET: must be at least 32 characters in production');
  }

  if (errors.length > 0) {
    throw new Error(
      `Environment validation failed:\n${errors.map((message) => `  - ${message}`).join('\n')}`,
    );
  }

  return Object.freeze({
    nodeEnv,
    isProduction: nodeEnv === 'production',
    port,
    mongodbUri,
    clientUrl,
    jwtAccessSecret,
    jwtAccessExpiresIn,
    smtp: smtp ? Object.freeze(smtp) : null,
  });
}

export const environment: EnvironmentConfig = loadEnvironment();
