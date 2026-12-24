import express, { type Application } from 'express';

interface Layer {
  handle: ((...args: unknown[]) => unknown) & { stack?: Layer[] };
  route?: { path: string; stack: { method?: string; handle: { name: string } }[] };
  mountPath?: string;
}

type Use = (this: { stack: Layer[] }, ...args: unknown[]) => unknown;

/**
 * Express 5 keeps a layer's mount path only inside a closure, so note it when
 * `use` is called. Must run before any route file is imported.
 */
export const recordMountPaths = (): void => {
  const proto = express.Router.prototype as unknown as { use: Use };
  const original = proto.use;
  proto.use = function use(...args) {
    const before = this.stack.length;
    const result = original.apply(this, args);
    const path = typeof args[0] === 'string' ? args[0] : '/';
    for (const layer of this.stack.slice(before)) layer.mountPath = path;
    return result;
  };
};

const join = (prefix: string, path: string) => (prefix === '/' ? path : `${prefix}${path === '/' ? '' : path}` || '/');

/** Every endpoint and middleware in running order: `METHOD path: handler > handler`. */
export const routeTable = (app: Application): string[] => {
  const rows: string[] = [];
  const walk = (stack: Layer[], prefix: string) => {
    for (const layer of stack) {
      if (layer.route) {
        const { path, stack: handlers } = layer.route;
        const methods = [...new Set(handlers.map(h => (h.method ?? 'all').toUpperCase()))].join(',');
        rows.push(`${methods} ${join(prefix, path)}: ${handlers.map(h => h.handle.name || 'anonymous').join(' > ')}`);
      } else if (layer.handle.stack) {
        walk(layer.handle.stack, join(prefix, layer.mountPath ?? '/'));
      } else {
        rows.push(`USE ${join(prefix, layer.mountPath ?? '/')}: ${layer.handle.name || 'anonymous'}`);
      }
    }
  };
  walk((app as unknown as { router: { stack: Layer[] } }).router.stack, '');
  return rows;
};
