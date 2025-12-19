import { useState, useCallback, useRef } from 'react';
import { getAudioContext, initAudioContext, startTone, stopTone, playTone, INPUT_FREQUENCY } from '../utils/audio.js';

export const useAudio = (settings) => {
  const [audioReady, setAudioReady] = useState(false);
  const [audioError, setAudioError] = useState(null);
  const currentToneRef = useRef(null);
  
  // Initialize audio context (must be called from user interaction)
  const initAudio = useCallback(async () => {
    try {
      const ctx = getAudioContext();
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }
      setAudioReady(true);
      setAudioError(null);
    } catch (err) {
      console.error('Audio initialization failed:', err);
      setAudioError('Audio not supported in this browser.');
      setAudioReady(false);
    }
  }, []);
  
  // Start playing a continuous tone (telegraph key down)
  const startInputTone = useCallback(() => {
    if (!settings.audioEnabled) return;
    
    // Stop any existing tone first
    if (currentToneRef.current) {
      stopTone(currentToneRef.current, false);
      currentToneRef.current = null;
    }
    
    currentToneRef.current = startTone(INPUT_FREQUENCY, settings.volume);
  }, [settings.audioEnabled, settings.volume]);
  
  // Stop the continuous tone (telegraph key up)
  const stopInputTone = useCallback((fadeOut = true) => {
    if (currentToneRef.current) {
      stopTone(currentToneRef.current, fadeOut);
      currentToneRef.current = null;
    }
  }, []);
  
  // Play a dah tone (for double-tap mode)
  const playDahTone = useCallback(() => {
    if (!settings.audioEnabled) return;
    
    const dahDuration = settings.dahDuration / settings.speed;
    playTone(dahDuration, INPUT_FREQUENCY, settings.volume);
  }, [settings.audioEnabled, settings.dahDuration, settings.speed, settings.volume]);
  
  // Clean up any playing tones
  const cleanup = useCallback(() => {
    if (currentToneRef.current) {
      stopTone(currentToneRef.current, false);
      currentToneRef.current = null;
    }
  }, []);
  
  return {
    audioReady,
    audioError,
    initAudio,
    startInputTone,
    stopInputTone,
    playDahTone,
    cleanup
  };
};

export default useAudio;
