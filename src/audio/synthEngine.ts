import { Song, SynthSpec } from '@/src/types/music';

const SCALES: Record<SynthSpec['mode'], number[]> = {
  major: [0, 2, 4, 5, 7, 9, 11],
  minor: [0, 2, 3, 5, 7, 8, 10],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  lydian: [0, 2, 4, 6, 7, 9, 11],
};

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function getChordNotes(spec: SynthSpec, degree: number): number[] {
  const scale = SCALES[spec.mode];
  const note = (idx: number) => {
    const oct = Math.floor(idx / scale.length);
    const step = ((idx % scale.length) + scale.length) % scale.length;
    return spec.rootMidi + scale[step] + oct * 12;
  };
  // Lush 7th/9th chord voicing
  return [note(degree) - 12, note(degree), note(degree + 2), note(degree + 4), note(degree + 6)];
}

export class CadenciaAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private stepTimer: number | null = null;
  private currentSong: Song | null = null;
  private isPlaying = false;
  private volume = 0.72;
  private stepIndex = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume * 0.35;

      // Gentle master warm low-pass filter
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 3400;
      filter.Q.value = 0.6;

      this.masterGain.connect(filter);
      filter.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setVolume(vol: number) {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume * 0.35, this.ctx.currentTime, 0.04);
    }
  }

  public getAudioPipelineInfo(): {
    sampleRate: number | null;
    state: AudioContextState | 'idle';
    outputLatencyMs: number | null;
    filterCutoffHz: number;
  } {
    if (!this.ctx) {
      return {
        sampleRate: null,
        state: 'idle',
        outputLatencyMs: null,
        filterCutoffHz: 3400,
      };
    }
    const rawLatency = (this.ctx as AudioContext & { outputLatency?: number }).outputLatency;
    return {
      sampleRate: this.ctx.sampleRate || null,
      state: this.ctx.state,
      outputLatencyMs:
        typeof rawLatency === 'number' && Number.isFinite(rawLatency) && rawLatency > 0
          ? Math.round(rawLatency * 1000)
          : null,
      filterCutoffHz: 3400,
    };
  }

  public async setOutputDevice(deviceId: string): Promise<boolean> {
    if (!this.ctx) return false;
    const sinkCtx = this.ctx as AudioContext & {
      setSinkId?: (id: string) => Promise<void>;
    };
    if (typeof sinkCtx.setSinkId !== 'function') return false;
    try {
      await sinkCtx.setSinkId(deviceId === 'default' ? '' : deviceId);
      return true;
    } catch {
      return false;
    }
  }

  public startSynth(song: Song, startSeconds = 0) {
    this.stopSynth();
    this.currentSong = song;
    if (!song.synth) return;

    const ctx = this.ensureContext();
    if (!ctx) return;

    this.isPlaying = true;
    const spec = song.synth;
    const beatMs = (60 / spec.bpm) * 1000;
    const stepMs = beatMs / 2; // eighth-note steps
    this.stepIndex = Math.floor((startSeconds * 1000) / stepMs);

    const triggerStep = () => {
      if (!this.isPlaying || !this.ctx || !this.masterGain || !this.currentSong?.synth) return;
      const now = this.ctx.currentTime;
      const currentSpec = this.currentSong.synth;
      const chordPos = Math.floor(this.stepIndex / 8) % currentSpec.chordOffsets.length;
      const stepInBar = this.stepIndex % 8;
      const chord = getChordNotes(currentSpec, currentSpec.chordOffsets[chordPos]);

      // Play lush chord pad on bar downbeat
      if (stepInBar === 0) {
        this.playChordPad(chord, (stepMs / 1000) * 8, currentSpec.timbre, now);
      }

      // Soft melodic/arpeggio pluck on gentle rhythmic pattern
      const arpPattern = [1, 2, 3, 2, 4, 3, 2, 1];
      const shouldPlayMel =
        currentSpec.timbre === 'analog-synth'
          ? true
          : currentSpec.timbre === 'plucked'
            ? stepInBar % 2 === 0 || stepInBar === 5
            : stepInBar === 0 || stepInBar === 3 || stepInBar === 6;

      if (shouldPlayMel) {
        const noteIdx = arpPattern[stepInBar] % chord.length;
        const octaveShift = currentSpec.timbre === 'ambient-pad' ? 12 : 0;
        this.playMelodyNote(
          chord[noteIdx] + octaveShift,
          (stepMs / 1000) * (currentSpec.timbre === 'analog-synth' ? 1.4 : 2.6),
          currentSpec.timbre,
          now,
          stepInBar === 0 ? 0.14 : 0.095
        );
      }

      // Warm sub-bass pulse on beat 1 and beat 3
      if (stepInBar === 0 || (stepInBar === 4 && currentSpec.timbre === 'analog-synth')) {
        this.playBassNote(chord[0], (stepMs / 1000) * 3.8, now);
      }

      this.stepIndex += 1;
    };

    triggerStep();
    this.stepTimer = window.setInterval(triggerStep, stepMs);
  }

  public stopSynth() {
    this.isPlaying = false;
    if (this.stepTimer !== null) {
      window.clearInterval(this.stepTimer);
      this.stepTimer = null;
    }
  }

  private playChordPad(
    midiNotes: number[],
    duration: number,
    timbre: SynthSpec['timbre'],
    startTime: number
  ) {
    if (!this.ctx || !this.masterGain) return;
    const waveType: OscillatorType =
      timbre === 'analog-synth'
        ? 'sawtooth'
        : timbre === 'strings'
          ? 'triangle'
          : 'sine';

    // Use top 4 notes of voicing for warmth
    midiNotes.slice(1).forEach((midi, i) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();

      osc.type = waveType;
      osc.frequency.setValueAtTime(midiToFreq(midi), startTime);
      osc.detune.setValueAtTime((i - 1.5) * 3.5, startTime);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(
        timbre === 'lo-fi' ? 950 : timbre === 'analog-synth' ? 1500 : 1200,
        startTime
      );

      const peak = timbre === 'analog-synth' ? 0.025 : 0.042;
      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.exponentialRampToValueAtTime(peak, startTime + Math.min(0.45, duration * 0.25));
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration * 1.08);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);

      osc.start(startTime);
      osc.stop(startTime + duration * 1.12);
    });
  }

  private playMelodyNote(
    midi: number,
    duration: number,
    timbre: SynthSpec['timbre'],
    startTime: number,
    peakGain: number
  ) {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();

    osc.type =
      timbre === 'plucked' || timbre === 'analog-synth'
        ? 'triangle'
        : 'sine';
    osc.frequency.setValueAtTime(midiToFreq(midi), startTime);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(timbre === 'lo-fi' ? 1300 : 2200, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.exponentialRampToValueAtTime(peakGain, startTime + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc.start(startTime);
    osc.stop(startTime + duration + 0.05);
  }

  private playBassNote(midi: number, duration: number, startTime: number) {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(midiToFreq(midi), startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.exponentialRampToValueAtTime(0.14, startTime + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(startTime);
    osc.stop(startTime + duration + 0.05);
  }

  public dispose() {
    this.stopSynth();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
      this.masterGain = null;
    }
  }
}

export const synthEngine = new CadenciaAudioEngine();
