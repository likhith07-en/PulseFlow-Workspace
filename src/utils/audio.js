/* ==========================================================================
   PULSEFLOW AUDIO SYSTEM (WEB AUDIO SYNTHESIZERS & SPEECH SYNTHESIS)
   ========================================================================== */

import { store } from "../store.js";

class PulseAudioSystem {
  constructor() {
    this.ctx = null;
    this.nodes = {
      whiteNoise: null,
      rain: null,
      rainCrackle: null,
      binauralLeft: null,
      binauralRight: null,
      masterGain: null
    };
    this.isSynthesizing = false;
  }

  /* Lazy initialization of AudioContext on user interaction */
  init() {
    if (this.ctx) return;
    this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    
    // Master gain controller
    this.nodes.masterGain = this.ctx.createGain();
    this.nodes.masterGain.gain.setValueAtTime(0.5, this.ctx.currentTime);
    this.nodes.masterGain.connect(this.ctx.destination);
  }

  /* ------------------------------------------------------------------------
     1. Ambient Focus Synthesizers (Web Audio API Nodes)
     ------------------------------------------------------------------------ */

  /**
   * Generates Brownian Noise for deep workspace focusing
   */
  startBrownNoise() {
    this.init();
    if (this.ctx.state === "suspended") this.ctx.resume();
    this.stopAllAmbient();

    // Create a 2-second stereo buffer filled with brownian noise
    const bufferSize = this.ctx.sampleRate * 2;
    const noiseBuffer = this.ctx.createBuffer(2, bufferSize, this.ctx.sampleRate);
    
    for (let channel = 0; channel < 2; channel++) {
      const output = noiseBuffer.getChannelData(channel);
      let lastOut = 0.0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        // Brownian accumulation filter
        output[i] = (lastOut + (0.02 * white)) / 1.02;
        lastOut = output[i];
        output[i] *= 3.5; // Compensate loss of amplitude
      }
    }

    const noiseNode = this.ctx.createBufferSource();
    noiseNode.buffer = noiseBuffer;
    noiseNode.loop = true;

    // Apply lowpass filter to make it softer
    const filter = this.ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(400, this.ctx.currentTime);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.4, this.ctx.currentTime);

    noiseNode.connect(filter);
    filter.connect(gain);
    gain.connect(this.nodes.masterGain);

    noiseNode.start();
    this.nodes.whiteNoise = { source: noiseNode, gain };
    this.isSynthesizing = true;
  }

  /**
   * Synthesizes dynamic rain: pink-filtered noise baseline
   * coupled with rapid random gain-spiked impulse droplets
   */
  startRain() {
    this.init();
    if (this.ctx.state === "suspended") this.ctx.resume();
    this.stopAllAmbient();

    // 1. Rain base hum (Pinkish low-pass noise)
    const bufferSize = this.ctx.sampleRate * 2;
    const pinkBuffer = this.ctx.createBuffer(2, bufferSize, this.ctx.sampleRate);
    for (let channel = 0; channel < 2; channel++) {
      const output = pinkBuffer.getChannelData(channel);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        output[i] = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362;
        output[i] *= 0.11; // normal gain
        b6 = white * 0.115926;
      }
    }

    const rainBase = this.ctx.createBufferSource();
    rainBase.buffer = pinkBuffer;
    rainBase.loop = true;

    const baseFilter = this.ctx.createBiquadFilter();
    baseFilter.type = "lowpass";
    baseFilter.frequency.setValueAtTime(1200, this.ctx.currentTime);

    const baseGain = this.ctx.createGain();
    baseGain.gain.setValueAtTime(0.35, this.ctx.currentTime);

    rainBase.connect(baseFilter);
    baseFilter.connect(baseGain);
    baseGain.connect(this.nodes.masterGain);
    rainBase.start();

    // 2. Synthesize droplets (crackle grain oscillator)
    const dropletBuffer = this.ctx.createBuffer(1, this.ctx.sampleRate * 0.05, this.ctx.sampleRate);
    const dropData = dropletBuffer.getChannelData(0);
    // Fill with high-passed impulse grain envelope
    for (let i = 0; i < dropData.length; i++) {
      dropData[i] = (Math.random() * 2 - 1) * Math.exp(-i * 0.005);
    }

    const dropletNode = this.ctx.createBufferSource();
    dropletNode.buffer = dropletBuffer;
    dropletNode.loop = true;

    const dropFilter = this.ctx.createBiquadFilter();
    dropFilter.type = "highpass";
    dropFilter.frequency.setValueAtTime(4500, this.ctx.currentTime);

    const dropGain = this.ctx.createGain();
    dropGain.gain.setValueAtTime(0.12, this.ctx.currentTime);

    dropletNode.connect(dropFilter);
    dropFilter.connect(dropGain);
    dropGain.connect(this.nodes.masterGain);
    dropletNode.start();

    this.nodes.rain = { source: rainBase, gain: baseGain };
    this.nodes.rainCrackle = { source: dropletNode, gain: dropGain };
    this.isSynthesizing = true;
  }

  /**
   * Generates Alpha Brainwaves using Binaural Beats:
   * 150Hz left ear + 160Hz right ear = 10Hz entrainment beat
   */
  startBinauralBeats() {
    this.init();
    if (this.ctx.state === "suspended") this.ctx.resume();
    this.stopAllAmbient();

    const oscLeft = this.ctx.createOscillator();
    const oscRight = this.ctx.createOscillator();
    
    oscLeft.type = "sine";
    oscLeft.frequency.setValueAtTime(150, this.ctx.currentTime); // 150 Hz Left

    oscRight.type = "sine";
    oscRight.frequency.setValueAtTime(160, this.ctx.currentTime); // 160 Hz Right

    // Pan nodes to separate stereo channels
    const pannerLeft = this.ctx.createStereoPanner();
    pannerLeft.pan.setValueAtTime(-1, this.ctx.currentTime);

    const pannerRight = this.ctx.createStereoPanner();
    pannerRight.pan.setValueAtTime(1, this.ctx.currentTime);

    const beatsGain = this.ctx.createGain();
    beatsGain.gain.setValueAtTime(0.08, this.ctx.currentTime); // keep beat hum low and soothing

    oscLeft.connect(pannerLeft);
    pannerLeft.connect(beatsGain);

    oscRight.connect(pannerRight);
    pannerRight.connect(beatsGain);

    beatsGain.connect(this.nodes.masterGain);

    oscLeft.start();
    oscRight.start();

    this.nodes.binauralLeft = { source: oscLeft, gain: beatsGain };
    this.nodes.binauralRight = { source: oscRight, gain: beatsGain };
    this.isSynthesizing = true;
  }

  stopAllAmbient() {
    this.isSynthesizing = false;
    
    if (this.nodes.whiteNoise) {
      try { this.nodes.whiteNoise.source.stop(); } catch(e) {}
      this.nodes.whiteNoise = null;
    }
    if (this.nodes.rain) {
      try { this.nodes.rain.source.stop(); } catch(e) {}
      this.nodes.rain = null;
    }
    if (this.nodes.rainCrackle) {
      try { this.nodes.rainCrackle.source.stop(); } catch(e) {}
      this.nodes.rainCrackle = null;
    }
    if (this.nodes.binauralLeft) {
      try { this.nodes.binauralLeft.source.stop(); } catch(e) {}
      this.nodes.binauralLeft = null;
    }
    if (this.nodes.binauralRight) {
      try { this.nodes.binauralRight.source.stop(); } catch(e) {}
      this.nodes.binauralRight = null;
    }
  }

  /* ------------------------------------------------------------------------
     2. Text-to-Speech vocal feedback (SpeechSynthesis API)
     ------------------------------------------------------------------------ */

  speak(text) {
    // Check if voice-replies are activated from assistant panel state
    const voiceReplyToggle = document.getElementById("voice-reply-toggle");
    const isVoiceRepliesEnabled = voiceReplyToggle ? voiceReplyToggle.checked : false;
    
    if (!isVoiceRepliesEnabled || !('speechSynthesis' in window)) {
      return;
    }

    // Cancel current speaking queues to avoid overlapping voices
    window.speechSynthesis.cancel();

    const cleanText = text.replace(/[*#]/g, ""); // strip formatting symbols
    const utterance = new SpeechSynthesisUtterance(cleanText);
    
    // Customize speech attributes for a sleek, intelligent advisor voice
    utterance.volume = 1.0;
    utterance.rate = 1.05; // conversational velocity
    utterance.pitch = 0.95; // professional, low-bass timber resonance

    // Select suitable english assistant voice if available
    const voices = window.speechSynthesis.getVoices();
    const premiumVoice = voices.find(v => 
      v.name.includes("Google US English") || 
      v.name.includes("Natural") || 
      (v.lang.startsWith("en-") && v.name.includes("Zira")) ||
      v.lang.startsWith("en-US")
    );
    if (premiumVoice) {
      utterance.voice = premiumVoice;
    }

    window.speechSynthesis.speak(utterance);
  }
}

export const audioSystem = new PulseAudioSystem();
// Setup triggers on document load to load synthesis voices
if ('speechSynthesis' in window) {
  window.speechSynthesis.onvoiceschanged = () => {};
}
