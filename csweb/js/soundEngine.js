/**
 * Biometric Heartbeat Sound Synthesizer (Web Audio API)
 * Generates realistic acoustic cardiac "lub-dub" pulses without external audio files.
 */
class HeartbeatSoundEngine {
  constructor() {
    this.audioCtx = null;
    this.isPlaying = false;
    this.bpm = 68;
    this.intervalId = null;
    this.volume = 0.4;
  }

  init() {
    if (!this.audioCtx) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      this.audioCtx = new AudioContext();
    }
    if (this.audioCtx.state === 'suspended') {
      this.audioCtx.resume();
    }
  }

  playLubDub() {
    if (!this.audioCtx || !this.isPlaying) return;

    const now = this.audioCtx.currentTime;

    // S1 ("Lub") Sound: Lower frequency, slightly longer duration (closure of mitral/tricuspid valves)
    this.playTone(now, 55, 38, 0.14, this.volume * 0.9);

    // S2 ("Dub") Sound: Higher frequency, shorter snap (closure of aortic/pulmonary valves)
    this.playTone(now + 0.16, 78, 48, 0.10, this.volume * 0.7);
  }

  playTone(time, startFreq, endFreq, duration, peakVol) {
    try {
      const osc = this.audioCtx.createOscillator();
      const gain = this.audioCtx.createGain();
      const filter = this.audioCtx.createBiquadFilter();

      // Sine wave with low-pass resonance for warm chest acoustics
      osc.type = 'sine';
      osc.frequency.setValueAtTime(startFreq, time);
      osc.frequency.exponentialRampToValueAtTime(endFreq, time + duration);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(140, time);
      filter.Q.setValueAtTime(3.5, time);

      gain.gain.setValueAtTime(0.001, time);
      gain.gain.exponentialRampToValueAtTime(peakVol, time + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.audioCtx.destination);

      osc.start(time);
      osc.stop(time + duration + 0.05);
    } catch (e) {
      console.warn('Audio node error:', e);
    }
  }

  start() {
    this.init();
    this.isPlaying = true;
    this.scheduleNextBeat();
  }

  stop() {
    this.isPlaying = false;
    if (this.intervalId) {
      clearTimeout(this.intervalId);
      this.intervalId = null;
    }
  }

  toggle() {
    if (this.isPlaying) {
      this.stop();
      return false;
    } else {
      this.start();
      return true;
    }
  }

  setBpm(newBpm) {
    this.bpm = Math.max(50, Math.min(130, newBpm));
  }

  scheduleNextBeat() {
    if (!this.isPlaying) return;
    this.playLubDub();
    const intervalMs = (60 / this.bpm) * 1000;
    this.intervalId = setTimeout(() => {
      this.scheduleNextBeat();
    }, intervalMs);
  }
}

window.heartSound = new HeartbeatSoundEngine();
