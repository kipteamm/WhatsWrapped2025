type WebkitAudioContextWindow = Window & {
    webkitAudioContext?: typeof AudioContext;
};

export class TickSound {
    private ctx: AudioContext | null = null;
    private noiseBuffer: AudioBuffer | null = null;
    private lastPlayTime = 0;
    public enabled: boolean;

    constructor(enabled: boolean) {
        this.enabled = enabled;
    }

    private ensureContext(): AudioContext | null {
        if (!this.enabled) return null;

        const AudioCtx =
            window.AudioContext ??
            (window as WebkitAudioContextWindow).webkitAudioContext;
        if (!AudioCtx) return null;

        this.ctx ??= new AudioCtx();
        if (this.ctx.state === "suspended") {
            void this.ctx.resume();
        }
        return this.ctx;
    }

    private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
        if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
            return this.noiseBuffer;
        }

        // 12ms of white noise for a crisp mechanical contact transient
        const length = Math.max(1, Math.floor(ctx.sampleRate * 0.012));
        const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
        const data = buffer.getChannelData(0);

        for (let i = 0; i < length; i++) {
            // Slight front-loading so the snap hits immediately
            const env = 1 - i / length;
            data[i] = (Math.random() * 2 - 1) * env;
        }

        this.noiseBuffer = buffer;
        return buffer;
    }

    public play(intensity = 1): void {
        const ctx = this.ensureContext();
        if (!ctx) return;

        const now = ctx.currentTime;
        // Prevents overlapping/phasey stacking on rapid wheel or flick events
        if (now - this.lastPlayTime < 0.018) return;
        this.lastPlayTime = now;

        const clampedIntensity = Math.max(0.35, Math.min(1.25, intensity));
        const jitter = (Math.random() - 0.5) * 2; // [-1, 1]

        // 1. Short band-passed click (gives the "plastic/metal detent" snap)
        const noise = ctx.createBufferSource();
        noise.buffer = this.getNoiseBuffer(ctx);

        const bandpass = ctx.createBiquadFilter();
        bandpass.type = "bandpass";
        bandpass.frequency.setValueAtTime(2400 + jitter * 360, now);
        bandpass.Q.setValueAtTime(2.2, now);

        const noiseGain = ctx.createGain();
        const peakNoise = 0.22 * clampedIntensity;
        noiseGain.gain.setValueAtTime(0.0001, now);
        noiseGain.gain.linearRampToValueAtTime(peakNoise, now + 0.0012);
        noiseGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.011);

        noise.connect(bandpass);
        bandpass.connect(noiseGain);
        noiseGain.connect(ctx.destination);

        noise.start(now);
        noise.stop(now + 0.013);

        // 2. Muted body thud (gives weight instead of a pure sine/triangle sweep)
        const osc = ctx.createOscillator();
        const bodyFilter = ctx.createBiquadFilter();
        const oscGain = ctx.createGain();

        const startFreq = 340 + jitter * 35;
        const endFreq = 105 + jitter * 12;

        osc.type = "triangle";
        osc.frequency.setValueAtTime(startFreq, now);
        osc.frequency.exponentialRampToValueAtTime(endFreq, now + 0.016);

        bodyFilter.type = "lowpass";
        bodyFilter.frequency.setValueAtTime(1100, now);

        const peakBody = 0.085 * clampedIntensity;
        oscGain.gain.setValueAtTime(0.0001, now);
        oscGain.gain.linearRampToValueAtTime(peakBody, now + 0.0015);
        oscGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.02);

        osc.connect(bodyFilter);
        bodyFilter.connect(oscGain);
        oscGain.connect(ctx.destination);

        osc.start(now);
        osc.stop(now + 0.022);
    }
}