import { DEFAULT_SETTINGS } from '../constants/settings.js';

// Audio context singleton
let audioCtx = null;

export const getAudioContext = () => {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  return audioCtx;
};

// Initialize audio context (must be called from user interaction)
export const initAudioContext = async () => {
  const ctx = getAudioContext();
  if (ctx.state === 'suspended') {
    await ctx.resume();
  }
  return ctx;
};

// Play a tone for morse code (non-interactive, fixed duration)
export const playTone = (duration, frequency = 600, volume = 0.3) => {
  const ctx = getAudioContext();
  const oscillator = ctx.createOscillator();
  const gainNode = ctx.createGain();
  
  oscillator.connect(gainNode);
  gainNode.connect(ctx.destination);
  
  oscillator.frequency.value = frequency;
  oscillator.type = 'sine';
  
  // Smooth envelope to avoid clicks
  const now = ctx.currentTime;
  gainNode.gain.setValueAtTime(0, now);
  gainNode.gain.linearRampToValueAtTime(volume, now + 0.01);
  gainNode.gain.linearRampToValueAtTime(volume, now + duration / 1000 - 0.01);
  gainNode.gain.linearRampToValueAtTime(0, now + duration / 1000);
  
  oscillator.start(now);
  oscillator.stop(now + duration / 1000);
};

// Start a continuous tone (for telegraph key simulation)
// Returns a reference object to stop the tone later
export const startTone = (frequency = 500, volume = 0.3) => {
  const ctx = getAudioContext();
  const oscillator = ctx.createOscillator();
  const gainNode = ctx.createGain();
  
  oscillator.connect(gainNode);
  gainNode.connect(ctx.destination);
  
  oscillator.frequency.value = frequency;
  oscillator.type = 'sine';
  
  // Smooth fade in to avoid clicks
  const now = ctx.currentTime;
  gainNode.gain.setValueAtTime(0, now);
  gainNode.gain.linearRampToValueAtTime(volume, now + 0.01);
  
  oscillator.start(now);
  
  return { oscillator, gainNode };
};

// Stop a continuous tone (for telegraph key simulation)
export const stopTone = (toneRef, fadeOut = true) => {
  if (!toneRef || !toneRef.oscillator || !toneRef.gainNode) return;
  
  const ctx = getAudioContext();
  const now = ctx.currentTime;
  
  if (fadeOut) {
    // Smooth fade out to avoid clicks
    toneRef.gainNode.gain.linearRampToValueAtTime(0, now + 0.01);
    toneRef.oscillator.stop(now + 0.02);
  } else {
    toneRef.oscillator.stop(now);
  }
};

// Audio frequencies
export const BOMB_FREQUENCY = 700;  // Higher pitch for bomb audio (urgent)
export const INPUT_FREQUENCY = 500; // Lower pitch for user input

// Play morse code sequence (for bomb audio playback)
export const playMorseSequence = async (morse, onElement, settings = DEFAULT_SETTINGS) => {
  if (!settings.audioEnabled) return;
  
  const ditDuration = settings.ditDuration / settings.speed;
  const dahDuration = settings.dahDuration / settings.speed;
  const elementGap = settings.elementGap / settings.speed;
  const charGap = settings.charGap / settings.speed;
  
  for (let i = 0; i < morse.length; i++) {
    const element = morse[i];
    if (element === '.') {
      onElement?.(i, '.');
      playTone(ditDuration, BOMB_FREQUENCY, settings.volume);
      await new Promise(r => setTimeout(r, ditDuration + elementGap));
    } else if (element === '-') {
      onElement?.(i, '-');
      playTone(dahDuration, BOMB_FREQUENCY, settings.volume);
      await new Promise(r => setTimeout(r, dahDuration + elementGap));
    } else if (element === ' ') {
      await new Promise(r => setTimeout(r, charGap));
    }
  }
};
