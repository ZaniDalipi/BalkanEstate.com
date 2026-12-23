type AudioWindow = Window & { webkitAudioContext?: typeof AudioContext };

/** A soft two-tone chime (C6 → E6) for a new message; silent where audio is unavailable. */
export function playNotificationChime(): void {
  try {
    const Context = window.AudioContext || (window as AudioWindow).webkitAudioContext;
    if (!Context) return;
    const ctx = new Context();
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.18, ctx.currentTime);
    master.connect(ctx.destination);

    const playTone = (freq: number, startTime: number, duration: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, startTime);
      gain.gain.setValueAtTime(0, startTime);
      gain.gain.linearRampToValueAtTime(1, startTime + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
      osc.connect(gain);
      gain.connect(master);
      osc.start(startTime);
      osc.stop(startTime + duration);
    };

    playTone(1046.5, ctx.currentTime, 0.35);
    playTone(1318.5, ctx.currentTime + 0.12, 0.45);
    setTimeout(() => ctx.close(), 700);
  } catch {
    // Audio is a nicety: ignore failures.
  }
}
