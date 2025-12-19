import {
  BASE_DIT_DURATION,
  BASE_DAH_DURATION,
  BASE_ELEMENT_GAP,
  BASE_CHAR_GAP,
  BASE_WORD_GAP
} from './timing.js';

// Default game settings
export const DEFAULT_SETTINGS = {
  // Speed and audio
  speed: 1.0,              // Speed multiplier (1.0 = normal, 0.5 = slow, 2.0 = fast)
  volume: 0.3,             // Audio volume (0.0 to 1.0)
  audioEnabled: true,
  
  // Input tolerance
  timingTolerance: 1.5,    // Multiplier for dit/dah threshold (higher = more forgiving)
  
  // Morse timing (in ms)
  ditDuration: BASE_DIT_DURATION,
  dahDuration: BASE_DAH_DURATION,
  elementGap: BASE_ELEMENT_GAP,
  charGap: BASE_CHAR_GAP,
  wordGap: BASE_WORD_GAP,
  
  // Double-tap mode (alternative to long-press)
  useDoubleTap: false,
  doubleTapWindow: 200,    // Max time between taps for double-tap (ms)
  
  // Game timing
  messageDisplayTime: 1000,      // How long to show messages like "DEFUSED!" (ms)
  bombAudioDelay: 500,           // Delay before playing bomb morse code (ms)
  inputCheckMultiplier: 2.0,     // Multiplier for charGap when auto-checking input
  inputResetTimeout: BASE_CHAR_GAP * 2, // Time before wrong input resets (600ms default)
  
  // Spawn timing
  learningSpawnInterval: 5000,   // Base spawn interval for learning mode (ms)
  normalSpawnInterval: 3000,     // Base spawn interval for other modes (ms)
  spawnIntervalReduction: 200,   // How much spawn interval reduces per level (ms)
  minSpawnInterval: 1500,        // Minimum spawn interval (ms)
  
  // Progression
  levelUpThreshold: 500          // Points needed per level
};

// Storage key for settings
export const SETTINGS_STORAGE_KEY = 'morseHeroSettings';

// Load settings from localStorage
export const loadSettings = () => {
  try {
    const saved = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (saved) {
      return { ...DEFAULT_SETTINGS, ...JSON.parse(saved) };
    }
  } catch (e) {
    console.warn('Failed to load settings:', e);
  }
  return DEFAULT_SETTINGS;
};

// Save settings to localStorage
export const saveSettings = (settings) => {
  try {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch (e) {
    console.warn('Failed to save settings:', e);
  }
};
