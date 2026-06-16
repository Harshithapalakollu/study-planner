class AmbientSoundManager {
  private ctx: AudioContext | null = null;
  private source: AudioBufferSourceNode | null = null;
  private gainNode: GainNode | null = null;
  private lfo: OscillatorNode | null = null;
  private playState: 'none' | 'rain' | 'waves' | 'forest' | 'white-noise' = 'none';

  private initCtx() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  private createNoiseBuffer(): AudioBuffer {
    const sampleRate = this.ctx!.sampleRate;
    const bufferSize = 2 * sampleRate;
    const noiseBuffer = this.ctx!.createBuffer(1, bufferSize, sampleRate);
    const output = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      output[i] = Math.random() * 2 - 1;
    }
    return noiseBuffer;
  }

  stop() {
    if (this.source) {
      try {
        this.source.stop();
      } catch (e) {
        // Already stopped
      }
      this.source.disconnect();
      this.source = null;
    }
    if (this.lfo) {
      try {
        this.lfo.stop();
      } catch (e) {
        // Already stopped
      }
      this.lfo.disconnect();
      this.lfo = null;
    }
    if (this.gainNode) {
      this.gainNode.disconnect();
      this.gainNode = null;
    }
    this.playState = 'none';
  }

  play(type: 'rain' | 'waves' | 'forest' | 'white-noise') {
    this.stop();
    this.initCtx();
    if (!this.ctx) return;

    this.playState = type;
    const buffer = this.createNoiseBuffer();
    this.source = this.ctx.createBufferSource();
    this.source.buffer = buffer;
    this.source.loop = true;

    this.gainNode = this.ctx.createGain();

    if (type === 'white-noise') {
      // Pink/Brown sound like filtering: low pass filter for focus
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(600, this.ctx.currentTime);

      this.source.connect(filter);
      filter.connect(this.gainNode);
      this.gainNode.gain.setValueAtTime(0.12, this.ctx.currentTime);
    } else if (type === 'rain') {
      // Simulating heavy rain: standard double filter low + high
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(900, this.ctx.currentTime);

      const hp = this.ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(150, this.ctx.currentTime);

      this.source.connect(lp);
      lp.connect(hp);
      hp.connect(this.gainNode);
      this.gainNode.gain.setValueAtTime(0.10, this.ctx.currentTime);
    } else if (type === 'waves') {
      // Wave effect: low rumbling brown noise modulated by LFO (Sine)
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(350, this.ctx.currentTime);

      this.lfo = this.ctx.createOscillator();
      this.lfo.frequency.setValueAtTime(0.12, this.ctx.currentTime); // Wave every ~8 seconds

      const lfoGain = this.ctx.createGain();
      lfoGain.gain.setValueAtTime(0.06, this.ctx.currentTime);

      const baseGain = this.ctx.createGain();
      baseGain.gain.setValueAtTime(0.08, this.ctx.currentTime);

      this.source.connect(filter);
      filter.connect(baseGain);

      this.lfo.connect(lfoGain);
      lfoGain.connect(baseGain.gain);

      baseGain.connect(this.gainNode);
      this.gainNode.gain.setValueAtTime(1.0, this.ctx.currentTime);

      this.lfo.start();
    } else if (type === 'forest') {
      // Calming wind rustle: bandpass filter swept by slow LFO
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(500, this.ctx.currentTime);
      filter.Q.setValueAtTime(1.5, this.ctx.currentTime);

      this.lfo = this.ctx.createOscillator();
      this.lfo.frequency.setValueAtTime(0.07, this.ctx.currentTime); // Slow sweep

      const lfoGain = this.ctx.createGain();
      lfoGain.gain.setValueAtTime(180, this.ctx.currentTime); // sweeps between 320Hz and 680Hz

      this.lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);

      this.source.connect(filter);
      filter.connect(this.gainNode);
      this.gainNode.gain.setValueAtTime(0.08, this.ctx.currentTime);

      this.lfo.start();
    }

    this.gainNode.connect(this.ctx.destination);
    this.source.start();
  }

  getCurrentSound() {
    return this.playState;
  }
}

export const audioManager = new AmbientSoundManager();
