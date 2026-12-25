/** The canvas prototype, marked once patched. */
type PatchedCanvas = HTMLCanvasElement & { _willReadFrequentlyPatched?: boolean };

// Patch canvas getContext to add willReadFrequently for better performance
// This fixes the Chrome warning about multiple readback operations
// Runs immediately when module loads (IIFE)
const _canvasPatch = (() => {
  if (typeof window === 'undefined' || typeof HTMLCanvasElement === 'undefined') return;

  // Check if already patched
  if ((HTMLCanvasElement.prototype as PatchedCanvas)._willReadFrequentlyPatched) return;
  (HTMLCanvasElement.prototype as PatchedCanvas)._willReadFrequentlyPatched = true;

  const originalGetContext = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function(
    contextId: string,
    options?: Record<string, unknown>
  ): RenderingContext | null {
    if (contextId === '2d') {
      options = { ...options, willReadFrequently: true };
    }
    return originalGetContext.call(this, contextId, options);
  } as typeof HTMLCanvasElement.prototype.getContext;
})();

export {};
