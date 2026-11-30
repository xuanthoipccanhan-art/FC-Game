/* Âm thanh sân vận động tổng hợp bằng Web Audio API (không cần file ngoài) */
(function () {
  const FC = (window.FC = window.FC || {});

  class StadiumAudio {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.noiseBuf = null;
    }

    ensure() {
      if (this.muted) return null;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!this.ctx) this.ctx = new AC();
      if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
      if (!this.noiseBuf) {
        const sr = this.ctx.sampleRate;
        const buf = this.ctx.createBuffer(1, sr * 2, sr);
        const data = buf.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
        this.noiseBuf = buf;
      }
      return this.ctx;
    }

    setMuted(m) {
      this.muted = !!m;
    }

    // Còi trọng tài có độ rung bi còi chân thực
    whistle(duration = 0.42) {
      const ctx = this.ensure();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      const gain = ctx.createGain();

      osc1.type = "sine";
      osc2.type = "triangle";
      osc1.frequency.setValueAtTime(2860, now);
      osc2.frequency.setValueAtTime(2980, now);

      lfo.frequency.setValueAtTime(34, now);
      lfoGain.gain.setValueAtTime(110, now);
      lfo.connect(lfoGain);
      lfoGain.connect(osc1.frequency);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.11, now + 0.03);
      gain.gain.setValueAtTime(0.1, now + Math.max(0.06, duration - 0.08));
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(ctx.destination);

      osc1.start(now);
      osc2.start(now);
      lfo.start(now);
      osc1.stop(now + duration + 0.02);
      osc2.stop(now + duration + 0.02);
      lfo.stop(now + duration + 0.02);
    }

    // Tiếng sút/chuyền bóng da
    kick(power = 0.6) {
      const ctx = this.ensure();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const p = Math.max(0.2, Math.min(1.2, power));

      osc.type = "sine";
      osc.frequency.setValueAtTime(145 + p * 75, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.11);

      gain.gain.setValueAtTime(0.22 * p, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.14);
    }

    // Tiếng bóng dội cột dọc / xà ngang
    post() {
      const ctx = this.ensure();
      if (!ctx) return;
      const now = ctx.currentTime;
      [620, 945, 1420].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = i === 0 ? "triangle" : "sine";
        osc.frequency.setValueAtTime(freq, now);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.94, now + 0.45);
        gain.gain.setValueAtTime(0.12 / (i + 1), now);
        gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.48);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.5);
      });
    }

    // Tiếng thủ môn cản phá
    save() {
      const ctx = this.ensure();
      if (!ctx || !this.noiseBuf) return;
      const now = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(1200, now);
      filter.Q.setValueAtTime(1.4, now);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(now);
      src.stop(now + 0.16);
      this.crowdSwell(0.55);
    }

    // Tiếng khán đài ồ lên khi có tình huống nguy hiểm
    crowdSwell(duration = 0.9) {
      const ctx = this.ensure();
      if (!ctx || !this.noiseBuf) return;
      const now = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(520, now);
      filter.frequency.linearRampToValueAtTime(960, now + duration * 0.45);
      filter.frequency.linearRampToValueAtTime(480, now + duration);
      filter.Q.setValueAtTime(0.9, now);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.085, now + duration * 0.3);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(now);
      src.stop(now + duration + 0.04);
    }

    // Tiếng nổ tung cầu trường khi ghi bàn
    goal() {
      const ctx = this.ensure();
      if (!ctx || !this.noiseBuf) return;
      const now = ctx.currentTime;

      // Tiếng hò reo đám đông
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      src.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(650, now);
      filter.frequency.linearRampToValueAtTime(1450, now + 0.45);
      filter.frequency.linearRampToValueAtTime(820, now + 2.1);
      filter.Q.setValueAtTime(0.65, now);

      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.001, now);
      ng.gain.linearRampToValueAtTime(0.18, now + 0.14);
      ng.gain.setValueAtTime(0.16, now + 1.1);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 2.2);

      src.connect(filter);
      filter.connect(ng);
      ng.connect(ctx.destination);
      src.start(now);
      src.stop(now + 2.25);

      // Kèn ăn mừng nhẹ (stadium horn chord)
      [261.6, 329.6, 392.0, 523.25].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "triangle";
        const t0 = now + idx * 0.055;
        osc.frequency.setValueAtTime(freq, t0);
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(0.045, t0 + 0.06);
        g.gain.exponentialRampToValueAtTime(0.0005, t0 + 0.72);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(t0);
        osc.stop(t0 + 0.75);
      });
    }

    // Âm thanh gọn khi bấm chỉ đạo / chốt tình huống
    uiClick(pitch = 520) {
      const ctx = this.ensure();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(pitch, now);
      osc.frequency.exponentialRampToValueAtTime(pitch * 1.25, now + 0.06);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.08);
    }
  }

  FC.audio = new StadiumAudio();
})();
