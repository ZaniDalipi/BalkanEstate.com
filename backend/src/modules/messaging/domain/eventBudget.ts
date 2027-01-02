/** How many events one connection may send. Over it, events are dropped; far over it, the connection is closed. */
export interface EventBudget { take: (now?: number) => 'ok' | 'over' | 'flood' }

export const createEventBudget = (perWindow = 60, windowMs = 10_000): EventBudget => {
  let start = 0;
  let used = 0;
  return {
    take: (now = Date.now()) => {
      if (now - start >= windowMs) {
        start = now;
        used = 0;
      }
      used += 1;
      if (used > perWindow * 10) return 'flood';
      return used > perWindow ? 'over' : 'ok';
    },
  };
};
