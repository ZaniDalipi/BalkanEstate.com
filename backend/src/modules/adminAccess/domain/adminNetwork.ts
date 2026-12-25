import ipaddr from 'ipaddr.js';

/**
 * From where the admin panel may be reached: this machine, and the listed
 * addresses and ranges ("203.0.113.7", "10.8.0.0/16").
 */
export const parseAddressList = (value: string | undefined): string[] =>
  (value ?? '').split(',').map((entry) => entry.trim()).filter(Boolean);

const parseRange = (entry: string): [ipaddr.IPv4 | ipaddr.IPv6, number] | null => {
  try {
    if (entry.includes('/')) return ipaddr.parseCIDR(entry);
    const address = ipaddr.process(entry);
    return [address, address.kind() === 'ipv4' ? 32 : 128];
  } catch {
    return null;
  }
};

const isWithin = (visitor: ipaddr.IPv4 | ipaddr.IPv6, [network, bits]: [ipaddr.IPv4 | ipaddr.IPv6, number]): boolean => {
  if (visitor instanceof ipaddr.IPv4) return network instanceof ipaddr.IPv4 && visitor.match(network, bits);
  return network instanceof ipaddr.IPv6 && visitor.match(network, bits);
};

export const isAllowedAddress = (address: string, allowed: readonly string[]): boolean => {
  if (!ipaddr.isValid(address)) return false;
  const visitor = ipaddr.process(address);
  if (visitor.range() === 'loopback') return true;
  return allowed.some((entry) => {
    const range = parseRange(entry);
    return range !== null && isWithin(visitor, range);
  });
};
