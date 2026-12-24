/**
 * Why a restyle failed, so the controller can answer with the right status:
 * `no_image` — the model answered but gave no picture (the photo didn't suit the
 * style, or a safety block); `unavailable` — no image model could be reached.
 */
export type RestyleFailureReason = 'quota' | 'auth' | 'model_gone' | 'overloaded';

export class RestyleError extends Error {
  constructor(
    public readonly kind: 'no_image' | 'unavailable',
    message: string,
    public readonly reason?: RestyleFailureReason
  ) {
    super(message);
    this.name = 'RestyleError';
  }
}

export const RESTYLE_UNAVAILABLE_MESSAGES: Record<RestyleFailureReason, string> = {
  quota: 'The AI image quota is used up. Please try again later.',
  auth: 'The AI image service refused our API key. Please try again later.',
  model_gone: 'The AI image model is no longer available. Please try again later.',
  overloaded: 'The AI image service is busy right now. Please try again in a minute.',
};
