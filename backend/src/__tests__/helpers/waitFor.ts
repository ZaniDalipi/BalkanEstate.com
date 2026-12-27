/**
 * Waits until something has happened. A fixed pause is a guess about how fast
 * the machine is: it passes on a laptop and fails on a busy test server.
 */
export const waitFor = async (check: () => boolean | Promise<boolean>, withinMs = 10_000): Promise<void> => {
  const end = Date.now() + withinMs;
  while (!(await check())) {
    if (Date.now() > end) throw new Error(`Did not happen within ${withinMs} ms`);
    await new Promise((resolve) => setTimeout(resolve, 5));
  }
};
