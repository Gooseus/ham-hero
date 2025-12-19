import { MORSE_CODE, PROSIGNS, getLetterFromMorse } from '../constants/morse.js';
import { GameMode } from '../constants/gameStates.js';

// Generate content for a new bomb based on game mode and level
const generateBombContent = (mode, level, recentContent = [], streak = 0) => {
  let content, morse, letter = null;
  
  if (mode === GameMode.LEARNING) {
    // Learning mode: show raw morse to repeat
    // Progress faster based on both level and streak (every 5 streak = +1 letter)
    const streakBonus = Math.floor(streak / 5);
    const maxLetters = Math.min(3 + level + streakBonus, 12);
    let letters = 'ETAOINSHRDLU'.slice(0, maxLetters);
    
    // Filter out recently used letters
    const availableLetters = letters.split('').filter(l => {
      const letterMorse = MORSE_CODE[l];
      return !recentContent.includes(letterMorse);
    });
    
    letters = availableLetters.length > 0 ? availableLetters.join('') : letters;
    const selectedLetter = letters[Math.floor(Math.random() * letters.length)];
    morse = MORSE_CODE[selectedLetter];
    content = morse;
    letter = selectedLetter;
    
  } else if (mode === GameMode.NORMAL) {
    // Normal mode: single letters, progressing through alphabet
    let letters = 'ETAOINSHRDLUCMFWYPVBGKJQXZ'.slice(0, Math.min(5 + level * 2, 26));
    const availableLetters = letters.split('').filter(l => !recentContent.includes(l));
    letters = availableLetters.length > 0 ? availableLetters.join('') : letters;
    
    const selectedLetter = letters[Math.floor(Math.random() * letters.length)];
    morse = MORSE_CODE[selectedLetter];
    content = selectedLetter;
    
  } else if (mode === GameMode.CALL_RESPONSE) {
    // Call/Response: start with letters, progress to words
    if (level < 3) {
      let letters = 'ETAOINSHRDLU'.slice(0, Math.min(3 + level, 12));
      const availableLetters = letters.split('').filter(l => !recentContent.includes(l));
      letters = availableLetters.length > 0 ? availableLetters.join('') : letters;
      
      const selectedLetter = letters[Math.floor(Math.random() * letters.length)];
      morse = MORSE_CODE[selectedLetter];
      content = selectedLetter;
    } else if (level < 6) {
      let words = ['HI', 'OK', 'GO', 'NO', 'YES'];
      const availableWords = words.filter(w => !recentContent.includes(w));
      words = availableWords.length > 0 ? availableWords : words;
      
      const word = words[Math.floor(Math.random() * words.length)];
      morse = word.split('').map(c => MORSE_CODE[c]).join(' ');
      content = word;
    } else {
      let availableProsigns = PROSIGNS.filter(p => !recentContent.includes(p));
      availableProsigns = availableProsigns.length > 0 ? availableProsigns : PROSIGNS;
      
      const word = availableProsigns[Math.floor(Math.random() * availableProsigns.length)];
      morse = word === 'SOS' ? MORSE_CODE.SOS : word.split('').map(c => MORSE_CODE[c]).join(' ');
      content = word;
    }
    
  } else {
    // Advanced mode: words and prosigns
    if (level < 3) {
      let availableProsigns = PROSIGNS.slice(0, Math.min(3 + level, PROSIGNS.length))
        .filter(p => !recentContent.includes(p));
      if (availableProsigns.length === 0) {
        availableProsigns = PROSIGNS.slice(0, Math.min(3 + level, PROSIGNS.length));
      }
      
      const word = availableProsigns[Math.floor(Math.random() * availableProsigns.length)];
      morse = word === 'SOS' ? MORSE_CODE.SOS : word.split('').map(c => MORSE_CODE[c]).join(' ');
      content = word;
    } else {
      let words = ['HI', 'OK', 'GO', 'NO', 'YES', 'HELP', 'STOP'];
      const availableWords = words.filter(w => !recentContent.includes(w));
      words = availableWords.length > 0 ? availableWords : words;
      
      const word = words[Math.floor(Math.random() * words.length)];
      morse = word.split('').map(c => MORSE_CODE[c]).join(' ');
      content = word;
    }
  }
  
  return { content, morse, letter };
};

// Create a new bomb object
export const createBomb = (mode, level, existingBombs = [], streak = 0) => {
  const recentContent = existingBombs.map(b => b.content);
  const { content, morse, letter } = generateBombContent(mode, level, recentContent, streak);
  
  return {
    id: Date.now() + Math.random(),
    content,
    morse,
    letter, // For Learning mode explosion effect
    y: 0,   // Start at top of screen
    x: 100 + Math.random() * 200,
    speed: 0.3 + (level * 0.05),
    width: 120,
    height: 60,
    played: false,
    highlighted: -1,
    decoded: mode === GameMode.CALL_RESPONSE ? false : true, // Hide content in call/response mode
    audioPlayed: false,
    partialMatch: 0 // Track partial input match for visual feedback
  };
};

// Calculate spawn settings based on mode and level
export const getSpawnSettings = (mode, level, settings) => {
  let spawnInterval, maxBombs;
  
  if (mode === GameMode.LEARNING) {
    // Learning mode: slower spawns, fewer bombs
    const baseInterval = settings.learningSpawnInterval;
    const reduction = settings.spawnIntervalReduction * 1.5; // Reduces faster
    spawnInterval = Math.max(baseInterval - level * reduction, settings.minSpawnInterval);
    maxBombs = 1; // Only one bomb at a time
  } else {
    const baseInterval = settings.normalSpawnInterval;
    spawnInterval = Math.max(baseInterval - level * settings.spawnIntervalReduction, settings.minSpawnInterval);
    maxBombs = 3;
  }
  
  return { spawnInterval, maxBombs };
};

// Calculate partial match progress for visual feedback
export const getPartialMatch = (inputStr, bombMorse) => {
  if (!inputStr || !bombMorse) return 0;
  
  let matchCount = 0;
  for (let i = 0; i < Math.min(inputStr.length, bombMorse.length); i++) {
    if (inputStr[i] === bombMorse[i]) {
      matchCount++;
    } else {
      break;
    }
  }
  return matchCount;
};
