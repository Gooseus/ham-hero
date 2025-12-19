import { MORSE_CODE, PROSIGNS, getLetterFromMorse } from '../constants/morse.js';
import { GameMode, LEARNING_SEQUENCE } from '../constants/gameStates.js';

// Generate content for learning mode with proper progression
const generateLearningContent = (learningIndex, learningCompleted, unlockedCharacters, recentContent) => {
  let selectedChar;
  
  if (!learningCompleted && learningIndex < LEARNING_SEQUENCE.length) {
    // Still in initial sequence - use the current character
    selectedChar = LEARNING_SEQUENCE[learningIndex];
  } else {
    // Completed initial sequence - pick randomly from unlocked characters
    // Filter out recently used
    let available = unlockedCharacters.filter(c => {
      const morse = c === 'SOS' ? MORSE_CODE.SOS : MORSE_CODE[c];
      return !recentContent.includes(morse);
    });
    
    // If all were recently used, allow any unlocked
    if (available.length === 0) {
      available = unlockedCharacters;
    }
    
    // Weighted selection - favor easier (earlier) characters
    // Characters earlier in the sequence have higher weight
    const weights = available.map(c => {
      const idx = LEARNING_SEQUENCE.indexOf(c);
      return Math.max(1, LEARNING_SEQUENCE.length - idx);
    });
    const totalWeight = weights.reduce((a, b) => a + b, 0);
    let random = Math.random() * totalWeight;
    
    for (let i = 0; i < available.length; i++) {
      random -= weights[i];
      if (random <= 0) {
        selectedChar = available[i];
        break;
      }
    }
    
    // Fallback
    if (!selectedChar) {
      selectedChar = available[Math.floor(Math.random() * available.length)];
    }
  }
  
  const morse = selectedChar === 'SOS' ? MORSE_CODE.SOS : MORSE_CODE[selectedChar];
  
  return {
    content: morse,      // In learning mode, show morse as content
    morse: morse,
    letter: selectedChar
  };
};

// Generate content for a new bomb based on game mode and level
const generateBombContent = (mode, level, recentContent = [], learningState = {}) => {
  let content, morse, letter = null;
  
  if (mode === GameMode.LEARNING) {
    const { learningIndex = 0, learningCompleted = false, unlockedCharacters = ['E', 'T'] } = learningState;
    return generateLearningContent(learningIndex, learningCompleted, unlockedCharacters, recentContent);
    
  } else if (mode === GameMode.NORMAL) {
    // Normal mode: single letters, progressing through alphabet
    let letters = 'ETAOINSHRDLUCMFWYPVBGKJQXZ'.slice(0, Math.min(5 + level * 2, 26));
    const availableLetters = letters.split('').filter(l => !recentContent.includes(l));
    letters = availableLetters.length > 0 ? availableLetters.join('') : letters;
    
    const selectedLetter = letters[Math.floor(Math.random() * letters.length)];
    morse = MORSE_CODE[selectedLetter];
    content = selectedLetter;
    letter = selectedLetter;
    
  } else if (mode === GameMode.CALL_RESPONSE) {
    // Call/Response: start with letters, progress to words
    if (level < 3) {
      let letters = 'ETAOINSHRDLU'.slice(0, Math.min(3 + level, 12));
      const availableLetters = letters.split('').filter(l => !recentContent.includes(l));
      letters = availableLetters.length > 0 ? availableLetters.join('') : letters;
      
      const selectedLetter = letters[Math.floor(Math.random() * letters.length)];
      morse = MORSE_CODE[selectedLetter];
      content = selectedLetter;
      letter = selectedLetter;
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
export const createBomb = (mode, level, existingBombs = [], learningState = {}) => {
  const recentContent = existingBombs.map(b => b.content);
  const { content, morse, letter } = generateBombContent(mode, level, recentContent, learningState);
  
  // Size based on morse code length (more elements = bigger bomb)
  const morseLength = morse.replace(/ /g, '').length;
  const baseSize = 70;
  const sizeBonus = Math.min(morseLength * 8, 50);
  const size = baseSize + sizeBonus;
  
  return {
    id: Date.now() + Math.random(),
    content,
    morse,
    letter,
    y: -size, // Start above screen (accounting for fuse)
    x: 80 + Math.random() * 220,
    speed: 0.3 + (level * 0.05),
    width: size,
    height: size,
    played: false,
    highlighted: -1,
    currentElement: -1, // Track which element is currently being played
    decoded: mode === GameMode.CALL_RESPONSE ? false : true,
    audioPlayed: false,
    partialMatch: 0,
    // Rotation properties
    rotation: (Math.random() - 0.5) * 0.3, // Initial slight random tilt (-0.15 to 0.15 radians)
    rotationSpeed: (Math.random() - 0.5) * 0.002 // Gentle wobble speed
  };
};

// Calculate spawn settings based on mode and level
export const getSpawnSettings = (mode, level, settings) => {
  let spawnInterval, maxBombs;
  
  if (mode === GameMode.LEARNING) {
    const baseInterval = settings.learningSpawnInterval;
    const reduction = settings.spawnIntervalReduction * 1.5;
    spawnInterval = Math.max(baseInterval - level * reduction, settings.minSpawnInterval);
    maxBombs = 1;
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
