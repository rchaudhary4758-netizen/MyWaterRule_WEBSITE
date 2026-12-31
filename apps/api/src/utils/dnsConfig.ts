import dns from 'node:dns';

import { logger } from './logger.js';

const DEFAULT_DNS_SERVERS = ['8.8.8.8', '1.1.1.1'];

/**
 * Configures explicit DNS servers for resolving `mongodb+srv://` records
 * when the host/ISP default resolver refuses SRV DNS queries.
 */
export function configureDnsServers(mongodbUri: string): void {
  if (!mongodbUri.startsWith('mongodb+srv://')) {
    return;
  }

  const customServers = process.env.DNS_SERVERS?.split(',')
    .map((server) => server.trim())
    .filter(Boolean);

  const dnsServers =
    customServers && customServers.length > 0 ? customServers : DEFAULT_DNS_SERVERS;
  dns.setServers(dnsServers);
  logger.info('Configured DNS servers for MongoDB SRV lookup', { dnsServers });
}
