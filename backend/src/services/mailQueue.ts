/**
 * Sends emails one after another, so the mail provider's limit is never hit.
 *
 * There are two lanes. Alerts can go to many people at once and are spread out.
 * Everything else answers something a person just did (a confirmation link, a
 * new message) and never waits behind an alert.
 */
export type MailLane = 'direct' | 'alerts';

interface Waiting { send: () => Promise<void>; resolve: () => void; reject: (reason: unknown) => void }

const pause = (ms: number): Promise<void> => new Promise((resolve) => { setTimeout(resolve, ms); });

export class MailQueue {
  private readonly waiting: Record<MailLane, Waiting[]> = { direct: [], alerts: [] };
  private readonly running: Record<MailLane, boolean> = { direct: false, alerts: false };
  /** Shared by both lanes: when the provider may be called next. */
  private nextSlot = 0;

  /**
   * @param gapMs time between any two emails
   * @param alertPauseMs extra pause while more alerts are waiting
   */
  constructor(private readonly gapMs: number, private readonly alertPauseMs: number) {}

  /** Resolves once the email was handed to the provider. */
  add(send: () => Promise<void>, lane: MailLane): Promise<void> {
    return new Promise((resolve, reject) => {
      this.waiting[lane].push({ send, resolve, reject });
      void this.run(lane);
    });
  }

  private async run(lane: MailLane): Promise<void> {
    if (this.running[lane]) return;
    this.running[lane] = true;
    for (let next = this.waiting[lane].shift(); next; next = this.waiting[lane].shift()) {
      await this.takeSlot();
      await next.send().then(next.resolve, next.reject);
      if (lane === 'alerts' && this.waiting.alerts.length > 0) await pause(this.alertPauseMs);
    }
    this.running[lane] = false;
  }

  private async takeSlot(): Promise<void> {
    const now = Date.now();
    const slot = Math.max(now, this.nextSlot);
    this.nextSlot = slot + this.gapMs;
    if (slot > now) await pause(slot - now);
  }
}
