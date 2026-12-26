/** Two soft tones, C6 then E6, for a message that arrives in the open conversation. */
export const playMessageChime = (): void => {
  try {
    const ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.18, ctx.currentTime);
    master.connect(ctx.destination);

    const playTone = (frequency: number, start: number, duration: number): void => {
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(frequency, start);
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(1, start + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
      oscillator.connect(gain);
      gain.connect(master);
      oscillator.start(start);
      oscillator.stop(start + duration);
    };

    playTone(1046.5, ctx.currentTime, 0.35);
    playTone(1318.5, ctx.currentTime + 0.12, 0.45);
    setTimeout(() => void ctx.close(), 700);
  } catch {
    // A browser that plays no sound still shows the message.
  }
};
