import type { NextFunction, Request, Response } from 'express';
import { ipKeyGenerator } from 'express-rate-limit';
import ipaddr from 'ipaddr.js';

/**
 * Who is really calling.
 *
 * `req.ip` is the address the hosting proxy saw (Express' "trust proxy"). When
 * the site is behind Cloudflare that is a Cloudflare address, shared by many
 * visitors, and the visitor is in `CF-Connecting-IP`. That header is believed
 * only when the caller really is Cloudflare. The left end of X-Forwarded-For is
 * never used: anyone can write there, and a limiter counting by it counts nothing.
 */

/** https://www.cloudflare.com/ips/ — changes rarely; see docs/security/RATE_LIMITING.md. */
const CLOUDFLARE_RANGES = [
  '173.245.48.0/20', '103.21.244.0/22', '103.22.200.0/22', '103.31.4.0/22', '141.101.64.0/18', '108.162.192.0/18',
  '190.93.240.0/20', '188.114.96.0/20', '197.234.240.0/22', '198.41.128.0/17', '162.158.0.0/15', '104.16.0.0/13',
  '104.24.0.0/14', '172.64.0.0/13', '131.0.72.0/22',
  '2400:cb00::/32', '2606:4700::/32', '2803:f800::/32', '2405:b500::/32', '2405:8100::/32', '2a06:98c0::/29', '2c0f:f248::/32',
].map((range) => ipaddr.parseCIDR(range));

export const isCloudflareAddress = (address: string): boolean => {
  if (!ipaddr.isValid(address)) return false;
  const parsed = ipaddr.process(address);
  return CLOUDFLARE_RANGES.some((range) => range[0].kind() === parsed.kind() && (parsed.match as (r: typeof range) => boolean).call(parsed, range));
};

export const resolveClientIp = (peer: string | undefined, cfConnectingIp: unknown): string => {
  const address = peer ?? 'unknown';
  if (typeof cfConnectingIp !== 'string' || !isCloudflareAddress(address)) return address;
  const visitor = cfConnectingIp.trim();
  return ipaddr.isValid(visitor) ? visitor : address;
};

/** Makes `req.ip` the visitor for every limiter, log line and audit record that follows. */
export const clientIpMiddleware = (req: Request, _res: Response, next: NextFunction): void => {
  const ip = resolveClientIp(req.ip, req.headers['cf-connecting-ip']);
  Object.defineProperty(req, 'ip', { value: ip, configurable: true, enumerable: true });
  next();
};

export const clientIpOf = (req: Request): string => req.ip || req.socket?.remoteAddress || 'unknown';

/** Who a visitor is for counting. With IPv6 one person owns a whole network, so the network is counted. */
export const visitorOf = (req: Request): string => ipKeyGenerator(clientIpOf(req));

/** How many proxies stand in front of the server (hosting edge = 1). */
export const trustedProxyHops = (env: NodeJS.ProcessEnv = process.env): number => {
  const hops = Number(env.TRUST_PROXY_HOPS ?? 1);
  return Number.isInteger(hops) && hops >= 0 && hops <= 5 ? hops : 1;
};
