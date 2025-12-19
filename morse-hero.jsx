import React, { useState, useEffect, useRef, useCallback } from 'react';

// Morse code dictionary
const MORSE_CODE = {
  'A': '.-', 'B': '-...', 'C': '-.-.', 'D': '-..', 'E': '.', 'F': '..-.',
  'G': '--.', 'H': '....', 'I': '..', 'J': '.---', 'K': '-.-', 'L': '.-..',
  'M': '--', 'N': '-.', 'O': '---', 'P': '.--.', 'Q': '--.-', 'R': '.-.',
  'S': '...', 'T': '-', 'U': '..-', 'V': '...-', 'W': '.--', 'X': '-..-',
  'Y': '-.--', 'Z': '--..', '0': '-----', '1': '.----', '2': '..---',
  '3': '...--', '4': '....-', '5': '.....', '6': '-....', '7': '--...',
  '8': '---..', '9': '----.', 'SOS': '...---...'
};

// Common prosigns and Q-codes for advanced mode
const PROSIGNS = ['SOS', 'CQ', 'QTH', 'QSL', 'RST', 'DE', 'AR', 'SK'];

// Timing constants (in ms) - base values, can be adjusted
const BASE_DIT_DURATION = 100;
const BASE_DAH_DURATION = BASE_DIT_DURATION * 3;
const BASE_ELEMENT_GAP = BASE_DIT_DURATION;
const BASE_CHAR_GAP = BASE_DIT_DURATION * 3;
const BASE_WORD_GAP = BASE_DIT_DURATION * 7;
const BASE_DIT_DAH_THRESHOLD = BASE_DIT_DURATION * 2;

// Default settings
const DEFAULT_SETTINGS = {
  speed: 1.0, // Speed multiplier (1.0 = normal, 0.5 = slow, 2.0 = fast)
  volume: 0.3, // Audio volume (0.0 to 1.0)
  audioEnabled: true,
  timingTolerance: 1.5, // Multiplier for dit/dah threshold (higher = more forgiving)
  ditDuration: BASE_DIT_DURATION, // Base dit duration in ms
  dahDuration: BASE_DAH_DURATION, // Base dah duration in ms
  elementGap: BASE_ELEMENT_GAP, // Gap between elements in ms
  charGap: BASE_CHAR_GAP, // Gap between characters in ms
  wordGap: BASE_WORD_GAP, // Gap between words in ms
  useDoubleTap: false, // Use double-tap for dash instead of long press
  doubleTapWindow: 200, // Max time between taps for double-tap (ms)
  messageDisplayTime: 1000, // How long to show messages like "DEFUSED!" (ms)
  bombAudioDelay: 500, // Delay before playing bomb morse code (ms)
  inputCheckMultiplier: 2.0, // Multiplier for charGap when auto-checking input (higher = more time)
  learningSpawnInterval: 5000, // Base spawn interval for learning mode (ms)
  normalSpawnInterval: 3000, // Base spawn interval for other modes (ms)
  spawnIntervalReduction: 200, // How much spawn interval reduces per level (ms)
  minSpawnInterval: 1500, // Minimum spawn interval (ms)
  levelUpThreshold: 500, // Points needed per level (500 = level 2, 1000 = level 3, etc.)
  inputResetTimeout: BASE_CHAR_GAP * 2 // Time to wait before resetting input if no match (default: 2 character gaps = 600ms)
};

// Audio context singleton
let audioCtx = null;
const getAudioContext = () => {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  return audioCtx;
};

// Play a tone for morse code
const playTone = (duration, frequency = 600, volume = 0.3) => {
  const ctx = getAudioContext();
  const oscillator = ctx.createOscillator();
  const gainNode = ctx.createGain();
  
  oscillator.connect(gainNode);
  gainNode.connect(ctx.destination);
  
  oscillator.frequency.value = frequency;
  oscillator.type = 'sine';
  
  // Smooth envelope to avoid clicks
  gainNode.gain.setValueAtTime(0, ctx.currentTime);
  gainNode.gain.linearRampToValueAtTime(volume, ctx.currentTime + 0.01);
  gainNode.gain.linearRampToValueAtTime(volume, ctx.currentTime + duration / 1000 - 0.01);
  gainNode.gain.linearRampToValueAtTime(0, ctx.currentTime + duration / 1000);
  
  oscillator.start(ctx.currentTime);
  oscillator.stop(ctx.currentTime + duration / 1000);
};

// Start a continuous tone (for telegraph key simulation)
const startTone = (frequency = 500, volume = 0.3) => {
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
const stopTone = (toneRef, fadeOut = true) => {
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

// Play morse code sequence (bomb audio - higher pitch)
const playMorseSequence = async (morse, onElement, settings = DEFAULT_SETTINGS) => {
  if (!settings.audioEnabled) return;
  
  const ditDuration = settings.ditDuration / settings.speed;
  const dahDuration = settings.dahDuration / settings.speed;
  const elementGap = settings.elementGap / settings.speed;
  const charGap = settings.charGap / settings.speed;
  
  // Use 700Hz for bomb audio (higher pitch, more urgent)
  const bombFrequency = 700;
  
  for (let i = 0; i < morse.length; i++) {
    const element = morse[i];
    if (element === '.') {
      onElement?.(i, '.');
      playTone(ditDuration, bombFrequency, settings.volume);
      await new Promise(r => setTimeout(r, ditDuration + elementGap));
    } else if (element === '-') {
      onElement?.(i, '-');
      playTone(dahDuration, bombFrequency, settings.volume);
      await new Promise(r => setTimeout(r, dahDuration + elementGap));
    } else if (element === ' ') {
      await new Promise(r => setTimeout(r, charGap));
    }
  }
};

// Game modes
const MODES = {
  LEARNING: 'learning',
  NORMAL: 'normal',
  ADVANCED: 'advanced',
  CALL_RESPONSE: 'call_response'
};

// Reverse lookup: morse code to letter
const getLetterFromMorse = (morseStr) => {
  for (const [letter, code] of Object.entries(MORSE_CODE)) {
    if (code === morseStr) {
      return letter;
    }
  }
  return null;
};

// Bomb component data generator
const generateBomb = (mode, level, existingBombs = [], streak = 0) => {
  let content, morse;
  
  // Get list of recently spawned content to avoid duplicates
  const recentContent = existingBombs.map(b => b.content);
  
  if (mode === MODES.LEARNING) {
    // Just show raw morse to repeat
    // Progress faster based on both level and streak (every 5 streak = +1 letter)
    const streakBonus = Math.floor((streak || 0) / 5);
    const maxLetters = Math.min(3 + level + streakBonus, 12);
    let letters = 'ETAOINSHRDLU'.slice(0, maxLetters);
    // Filter out recently used letters
    const availableLetters = letters.split('').filter(l => {
      const letterMorse = MORSE_CODE[l];
      return !recentContent.includes(letterMorse);
    });
    // If all letters were recently used, allow any
    letters = availableLetters.length > 0 ? availableLetters.join('') : letters;
    const letter = letters[Math.floor(Math.random() * letters.length)];
    morse = MORSE_CODE[letter];
    content = morse;
  } else if (mode === MODES.NORMAL) {
    // Single letters, progressing through alphabet
    let letters = 'ETAOINSHRDLUCMFWYPVBGKJQXZ'.slice(0, Math.min(5 + level * 2, 26));
    // Filter out recently used letters
    const availableLetters = letters.split('').filter(l => !recentContent.includes(l));
    // If all letters were recently used, allow any
    letters = availableLetters.length > 0 ? availableLetters.join('') : letters;
    const letter = letters[Math.floor(Math.random() * letters.length)];
    morse = MORSE_CODE[letter];
    content = letter;
  } else if (mode === MODES.CALL_RESPONSE) {
    // Call/Response mode: start with letters, progress to words
    if (level < 3) {
      let letters = 'ETAOINSHRDLU'.slice(0, Math.min(3 + level, 12));
      const availableLetters = letters.split('').filter(l => !recentContent.includes(l));
      letters = availableLetters.length > 0 ? availableLetters.join('') : letters;
      const letter = letters[Math.floor(Math.random() * letters.length)];
      morse = MORSE_CODE[letter];
      content = letter;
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
      morse = word === 'SOS' ? MORSE_CODE.SOS : 
        word.split('').map(c => MORSE_CODE[c]).join(' ');
      content = word;
    }
  } else {
    // Words and prosigns
    if (level < 3) {
      let availableProsigns = PROSIGNS.slice(0, Math.min(3 + level, PROSIGNS.length))
        .filter(p => !recentContent.includes(p));
      if (availableProsigns.length === 0) {
        availableProsigns = PROSIGNS.slice(0, Math.min(3 + level, PROSIGNS.length));
      }
      const word = availableProsigns[Math.floor(Math.random() * availableProsigns.length)];
      morse = word === 'SOS' ? MORSE_CODE.SOS : 
        word.split('').map(c => MORSE_CODE[c]).join(' ');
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
  
  // Store the letter for Learning mode explosion effect
  let letter = null;
  if (mode === MODES.LEARNING) {
    letter = getLetterFromMorse(morse);
  }
  
  return {
    id: Date.now() + Math.random(),
    content,
    morse,
    letter, // Store letter for Learning mode
    y: 0, // Start visible at top of screen instead of above
    x: 100 + Math.random() * 200,
    speed: 0.3 + (level * 0.05),
    width: 120,
    height: 60,
    played: false,
    highlighted: -1,
    decoded: mode === MODES.CALL_RESPONSE ? false : true, // Hide content until decoded in call/response mode
    audioPlayed: false,
    partialMatch: 0 // Track partial input match for visual feedback
  };
};

export default function MorseHero() {
  const canvasRef = useRef(null);
  const [gameState, setGameState] = useState('menu'); // menu, playing, paused, gameover
  const [mode, setMode] = useState(MODES.LEARNING);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [level, setLevel] = useState(1);
  const [bombs, setBombs] = useState([]);
  const [input, setInput] = useState([]);
  const [isKeyDown, setIsKeyDown] = useState(false);
  const [lastKeyDown, setLastKeyDown] = useState(0);
  const [message, setMessage] = useState('');
  const [streak, setStreak] = useState(0);
  const [explodingLetter, setExplodingLetter] = useState(null); // {letter, x, y, id}
  
  // Keep streak ref in sync
  useEffect(() => {
    streakRef.current = streak;
  }, [streak]);
  const [settings, setSettings] = useState(() => {
    // Load settings from localStorage or use defaults
    try {
      const saved = localStorage.getItem('morseHeroSettings');
      if (saved) {
        return {...DEFAULT_SETTINGS, ...JSON.parse(saved)};
      }
    } catch (e) {
      console.warn('Failed to load settings:', e);
    }
    return DEFAULT_SETTINGS;
  });
  const [showSettings, setShowSettings] = useState(false);
  const [audioReady, setAudioReady] = useState(false);
  const [audioError, setAudioError] = useState(null);
  const [highScores, setHighScores] = useState(() => {
    try {
      const saved = localStorage.getItem('morseHeroHighScores');
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (e) {
      console.warn('Failed to load high scores:', e);
    }
    return [];
  });
  
  const gameLoopRef = useRef(null);
  const keyDownTimeRef = useRef(0);
  const lastInputTimeRef = useRef(0);
  const inputTimeoutRef = useRef(null);
  const inputResetTimeoutRef = useRef(null);
  const lastSpawnRef = useRef(Date.now());
  const bombsCountRef = useRef(0);
  const lastTapTimeRef = useRef(0);
  const pendingTapRef = useRef(null);
  const streakRef = useRef(0);
  const currentToneRef = useRef(null); // Store current playing tone (oscillator + gainNode)
  
  // Initialize audio context on first interaction
  const initAudio = useCallback(() => {
    try {
      const ctx = getAudioContext();
      if (ctx.state === 'suspended') {
        ctx.resume().then(() => {
          setAudioReady(true);
          setAudioError(null);
        }).catch(err => {
          console.error('Audio context resume failed:', err);
          setAudioError('Audio initialization failed. Please interact with the page first.');
        });
      } else {
        setAudioReady(true);
        setAudioError(null);
      }
    } catch (err) {
      console.error('Audio context creation failed:', err);
      setAudioError('Audio not supported in this browser.');
      setAudioReady(false);
    }
  }, []);
  
  // Draw game
  const draw = useCallback((currentMode = mode) => {
    const canvas = canvasRef.current;
    if (!canvas) {
      console.warn('Canvas not available for drawing');
      return;
    }
    
    const ctx = canvas.getContext('2d');
    const width = canvas.width;
    const height = canvas.height;
    
    // Clear with dark background
    ctx.fillStyle = '#0a0f0a';
    ctx.fillRect(0, 0, width, height);
    
    // Draw scanlines for CRT effect
    ctx.strokeStyle = 'rgba(0, 255, 0, 0.03)';
    for (let i = 0; i < height; i += 3) {
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(width, i);
      ctx.stroke();
    }
    
    // Draw ground/city silhouette
    ctx.fillStyle = '#001a00';
    ctx.beginPath();
    ctx.moveTo(0, height - 40);
    for (let x = 0; x < width; x += 30) {
      const buildingHeight = 20 + Math.sin(x * 0.1) * 15 + Math.random() * 5;
      ctx.lineTo(x, height - 40 - buildingHeight);
      ctx.lineTo(x + 20, height - 40 - buildingHeight);
    }
    ctx.lineTo(width, height - 40);
    ctx.lineTo(width, height);
    ctx.lineTo(0, height);
    ctx.closePath();
    ctx.fill();
    
    // Draw ground line
    ctx.strokeStyle = '#00ff00';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, height - 40);
    ctx.lineTo(width, height - 40);
    ctx.stroke();
    
    // Draw bombs
    if (bombs.length > 0) {
      // Debug: log bomb count (remove in production)
      // console.log('Drawing', bombs.length, 'bombs');
    }
    bombs.forEach(bomb => {
      // Bomb glow
      const gradient = ctx.createRadialGradient(
        bomb.x + bomb.width/2, bomb.y + bomb.height/2, 0,
        bomb.x + bomb.width/2, bomb.y + bomb.height/2, bomb.width
      );
      gradient.addColorStop(0, 'rgba(255, 100, 0, 0.3)');
      gradient.addColorStop(1, 'rgba(255, 0, 0, 0)');
      ctx.fillStyle = gradient;
      ctx.fillRect(bomb.x - 20, bomb.y - 20, bomb.width + 40, bomb.height + 40);
      
      // Bomb body
      ctx.fillStyle = '#1a0500';
      ctx.strokeStyle = '#ff3300';
      ctx.lineWidth = 2;
      ctx.beginPath();
      // Use roundRect if available, otherwise draw manually
      if (ctx.roundRect) {
        ctx.roundRect(bomb.x, bomb.y, bomb.width, bomb.height, 8);
      } else {
        // Manual rounded rectangle
        const r = 8;
        const x = bomb.x;
        const y = bomb.y;
        const w = bomb.width;
        const h = bomb.height;
        ctx.moveTo(x + r, y);
        ctx.lineTo(x + w - r, y);
        ctx.quadraticCurveTo(x + w, y, x + w, y + r);
        ctx.lineTo(x + w, y + h - r);
        ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
        ctx.lineTo(x + r, y + h);
        ctx.quadraticCurveTo(x, y + h, x, y + h - r);
        ctx.lineTo(x, y + r);
        ctx.quadraticCurveTo(x, y, x + r, y);
        ctx.closePath();
      }
      ctx.fill();
      ctx.stroke();
      
      // Bomb content
      ctx.fillStyle = '#00ff00';
      ctx.font = 'bold 14px "Courier New", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      
      // Draw content (letter or morse) - hide if not decoded in call/response mode
      const displayContent = bomb.decoded ? bomb.content : '???';
      ctx.fillText(displayContent, bomb.x + bomb.width/2, bomb.y + 20);
      
      // Draw morse pattern below with highlighting
      ctx.font = '18px "Courier New", monospace';
      
      // Draw each element, highlighting the current one
      // In call/response mode, only show morse if decoded
      if (bomb.decoded || currentMode !== MODES.CALL_RESPONSE) {
        const elements = bomb.morse.split('');
        const bombMorseNoSpaces = bomb.morse.replace(/ /g, '');
        let elementIndex = 0; // Track position in morse without spaces
        let xOffset = bomb.x + bomb.width/2 - (elements.length * 10);
        elements.forEach((el, i) => {
          if (el === ' ') {
            xOffset += 10;
            return;
          }
          // Highlight based on partial match progress
          const isPartialMatch = bomb.partialMatch !== undefined && elementIndex < bomb.partialMatch;
          const isCurrentHighlight = i === bomb.highlighted;
          const isPastHighlight = i < bomb.highlighted;
          
          if (isPartialMatch) {
            ctx.fillStyle = '#00ffff'; // Cyan for correct partial match
          } else if (isCurrentHighlight) {
            ctx.fillStyle = '#ffff00'; // Yellow for current element being played
          } else if (isPastHighlight) {
            ctx.fillStyle = '#004400'; // Dark green for past elements
          } else {
            ctx.fillStyle = '#00ff00'; // Green for future elements
          }
          ctx.fillText(el, xOffset, bomb.y + 42);
          xOffset += 20;
          elementIndex++;
        });
      } else {
        // Show "LISTEN" indicator in call/response mode
        ctx.fillStyle = '#ffff00';
        ctx.font = '12px "Courier New", monospace';
        ctx.fillText('LISTEN...', bomb.x + bomb.width/2, bomb.y + 42);
      }
    });
    
    // Draw input buffer
    ctx.fillStyle = '#00ff00';
    ctx.font = '24px "Courier New", monospace';
    ctx.textAlign = 'left';
    const inputDisplay = input.join(' ') + (isKeyDown ? '_' : '');
    ctx.fillText('TX: ' + inputDisplay, 20, 30);
    
    // Draw key indicator
    if (isKeyDown) {
      ctx.fillStyle = '#ffff00';
      ctx.beginPath();
      ctx.arc(width - 30, 30, 10, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.strokeStyle = '#00ff00';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(width - 30, 30, 10, 0, Math.PI * 2);
      ctx.stroke();
    }
    
    // Draw HUD
    ctx.fillStyle = '#00ff00';
    ctx.font = '16px "Courier New", monospace';
    ctx.textAlign = 'right';
    ctx.fillText(`SCORE: ${score}`, width - 20, height - 15);
    ctx.textAlign = 'left';
    ctx.fillText(`LIVES: ${'♥'.repeat(lives)}${'♡'.repeat(3-lives)}`, 20, height - 15);
    ctx.textAlign = 'center';
    ctx.fillText(`LEVEL ${level} - ${mode.toUpperCase()}`, width/2, height - 15);
    
    // Draw streak
    if (streak >= 3) {
      ctx.fillStyle = '#ffff00';
      ctx.fillText(`🔥 ${streak} STREAK!`, width/2, 30);
    }
    
    // Draw message
    if (message) {
      ctx.fillStyle = message.includes('DEFUSED') ? '#00ff00' : '#ff3300';
      ctx.font = 'bold 24px "Courier New", monospace';
      ctx.fillText(message, width/2, height/2);
    }
    
    // Draw exploding letter (Learning mode)
    if (explodingLetter) {
      const elapsed = Date.now() - explodingLetter.id;
      const progress = Math.min(elapsed / 2000, 1); // 2 second animation
      const scale = 1 + progress * 2; // Grow from 1x to 3x
      const alpha = 1 - progress; // Fade out
      const yOffset = -progress * 100; // Move up
      
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#ffff00';
      ctx.font = `bold ${48 * scale}px "Courier New", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      
      // Add glow effect
      ctx.shadowBlur = 20 * scale;
      ctx.shadowColor = '#ffff00';
      ctx.fillText(
        explodingLetter.letter,
        explodingLetter.x,
        explodingLetter.y + yOffset
      );
      ctx.restore();
    }
  }, [bombs, input, isKeyDown, score, lives, level, mode, message, streak, explodingLetter]);
  
  // Calculate partial match progress for visual feedback
  const getPartialMatch = useCallback((inputStr, bombMorse) => {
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
  }, []);

  // Check if input matches a bomb
  const checkInput = useCallback((currentInput) => {
    const inputStr = currentInput.join('');
    
    if (bombs.length === 0) return false;
    
    // Find the closest bomb (lowest y value = closest to ground)
    // This is the bomb the player is most likely targeting
    const closestBomb = bombs.reduce((closest, current) => {
      return current.y > closest.y ? current : closest;
    });
    
    // Update partial match progress only on the closest bomb
    setBombs(prev => prev.map(bomb => {
      if (bomb.id === closestBomb.id) {
        const bombMorse = bomb.morse.replace(/ /g, '');
        const partialMatch = getPartialMatch(inputStr, bombMorse);
        return {...bomb, partialMatch};
      }
      return {...bomb, partialMatch: 0}; // Clear partial match on other bombs
    }));
    
    // Check match against closest bomb only
    const bombMorse = closestBomb.morse.replace(/ /g, '');
    if (inputStr === bombMorse) {
      // In Learning mode, show letter explosion effect
      if (mode === MODES.LEARNING && closestBomb.letter) {
        setExplodingLetter({
          letter: closestBomb.letter,
          x: closestBomb.x + closestBomb.width / 2,
          y: closestBomb.y + closestBomb.height / 2,
          id: Date.now()
        });
        // Remove explosion after animation
        setTimeout(() => setExplodingLetter(null), 2000);
      }
      
      // Success! Remove bomb and add score
      setBombs(prev => {
        const filtered = prev.filter(b => b.id !== closestBomb.id);
        bombsCountRef.current = filtered.length;
        return filtered;
      });
      const points = Math.floor(100 * (1 + (closestBomb.y < 200 ? 0.5 : 0)));
      setScore(prev => prev + points);
      setStreak(prev => prev + 1);
      setMessage('DEFUSED! +' + points);
      setTimeout(() => setMessage(''), settings.messageDisplayTime);
      setInput([]);
      // Clear partial matches and reset timeout
      setBombs(prev => prev.map(b => ({...b, partialMatch: 0})));
      if (inputResetTimeoutRef.current) {
        clearTimeout(inputResetTimeoutRef.current);
        inputResetTimeoutRef.current = null;
      }
      return true;
    }
    
    // In call/response mode, check if input matches and reveal content
    if (mode === MODES.CALL_RESPONSE && !closestBomb.decoded) {
      if (inputStr === bombMorse) {
        // Decoded! Reveal content
        setBombs(prev => 
          prev.map(b => 
            b.id === closestBomb.id ? {...b, decoded: true, partialMatch: 0} : b
          )
        );
            setMessage('DECODED!');
        setTimeout(() => setMessage(''), settings.messageDisplayTime);
        setInput([]);
        // Clear partial matches and reset timeout
        setBombs(prev => prev.map(b => ({...b, partialMatch: 0})));
        if (inputResetTimeoutRef.current) {
          clearTimeout(inputResetTimeoutRef.current);
          inputResetTimeoutRef.current = null;
        }
        return true;
      }
    }
    
    return false;
  }, [bombs, mode, getPartialMatch]);
  
  // Handle key/mouse down
  const handleInputStart = useCallback((e) => {
    // Only handle input when game is playing
    if (gameState !== 'playing') return;
    
    // Handle keyboard events
    if (e.type === 'keydown') {
      if (e.code !== 'Space') return;
      if (e.repeat) return;
      e.preventDefault();
      e.stopPropagation();
    }
    // Handle mouse/touch events - allow through
    if (e.type === 'mousedown' || e.type === 'touchstart') {
      e.preventDefault();
      e.stopPropagation();
    }
    
    initAudio();
    const now = Date.now();
    
    // Check for double-tap if enabled
    if (settings.useDoubleTap && now - lastTapTimeRef.current < settings.doubleTapWindow) {
      // This is a double-tap - cancel the pending dit and create a dah
      if (pendingTapRef.current) {
        clearTimeout(pendingTapRef.current);
        pendingTapRef.current = null;
      }
      
      // For double-tap, the first tap already started a tone
      // We need to stop it immediately and play a dah tone
      if (settings.audioEnabled) {
        if (currentToneRef.current) {
          stopTone(currentToneRef.current, false);
          currentToneRef.current = null;
        }
        // Play a dah tone for the double-tap
        const dahDuration = settings.dahDuration / settings.speed;
        playTone(dahDuration, 500, settings.volume);
      }
      
      setInput(prev => {
        const newInput = [...prev, '-'];
        const inputStr = newInput.join('');
        setBombs(currentBombs => {
          if (currentBombs.length === 0) return currentBombs;
          const closestBomb = currentBombs.reduce((closest, current) => {
            return current.y > closest.y ? current : closest;
          });
          return currentBombs.map(bomb => {
            if (bomb.id === closestBomb.id) {
              const bombMorse = bomb.morse.replace(/ /g, '');
              const partialMatch = getPartialMatch(inputStr, bombMorse);
              return {...bomb, partialMatch};
            }
            return {...bomb, partialMatch: 0};
          });
        });
        return newInput;
      });
      
      lastTapTimeRef.current = 0; // Reset to prevent triple-tap
      return;
    }
    
    keyDownTimeRef.current = now;
    setIsKeyDown(true);
    
    // Start playing continuous tone immediately (like a real telegraph key)
    if (settings.audioEnabled) {
      // Stop any existing tone first (in case of rapid key presses)
      if (currentToneRef.current) {
        stopTone(currentToneRef.current, false);
        currentToneRef.current = null;
      }
      // Start new tone - will stop on keyUp
      const inputFrequency = 500; // Lower pitch for user input
      currentToneRef.current = startTone(inputFrequency, settings.volume);
    }
  }, [initAudio, gameState, settings, getPartialMatch]);
  
  // Handle key/mouse up
  const handleInputEnd = useCallback((e) => {
    // Only handle input when game is playing
    if (gameState !== 'playing') return;
    
    // Handle keyboard events
    if (e.type === 'keyup') {
      if (e.code !== 'Space') return;
      e.preventDefault();
      e.stopPropagation();
    }
    // Handle mouse/touch events - allow through
    if (e.type === 'mouseup' || e.type === 'touchend') {
      e.preventDefault();
      e.stopPropagation();
    }
    
    const now = Date.now();
    const duration = now - keyDownTimeRef.current;
    
    // Stop the continuous tone (like releasing a telegraph key)
    // This happens for all modes - the tone was playing during keyDown
    if (currentToneRef.current) {
      stopTone(currentToneRef.current, true);
      currentToneRef.current = null;
    }
    
    // If double-tap mode, handle single tap as dit (with delay to check for double)
    if (settings.useDoubleTap) {
      lastTapTimeRef.current = now;
      
      // Tone was already stopped above when keyUp happened
      // Delay adding the dit to allow for double-tap detection
      pendingTapRef.current = setTimeout(() => {
        setInput(prev => {
          const newInput = [...prev, '.'];
          const inputStr = newInput.join('');
          setBombs(currentBombs => {
            if (currentBombs.length === 0) return currentBombs;
            const closestBomb = currentBombs.reduce((closest, current) => {
              return current.y > closest.y ? current : closest;
            });
            return currentBombs.map(bomb => {
              if (bomb.id === closestBomb.id) {
                const bombMorse = bomb.morse.replace(/ /g, '');
                const partialMatch = getPartialMatch(inputStr, bombMorse);
                return {...bomb, partialMatch};
              }
              return {...bomb, partialMatch: 0};
            });
          });
          return newInput;
        });
        pendingTapRef.current = null;
      }, settings.doubleTapWindow);
      
      setIsKeyDown(false);
      return;
    }
    
    // Original long-press method
    // Determine dit/dah based on how long the key was held
    // Standard Morse timing: dit = 1 unit, dah = 3 units
    // Threshold should be around 1.5-2x dit duration (between dit and dah)
    // Higher tolerance = more forgiving (lower threshold, easier to get dah)
    const ditDurationScaled = settings.ditDuration / settings.speed;
    const dahDurationScaled = settings.dahDuration / settings.speed;
    // Base threshold: 2x dit (standard - halfway between dit and dah)
    // With tolerance 1.0, threshold = 200ms (strict)
    // With tolerance 1.5, threshold = 200ms / 1.5 = 133ms (more forgiving)
    // With tolerance 2.0, threshold = 200ms / 2.0 = 100ms (very forgiving)
    const baseThreshold = ditDurationScaled * 2;
    const ditDahThreshold = baseThreshold / settings.timingTolerance;
    const element = duration < ditDahThreshold ? '.' : '-';
    
    // Note: Tone was already playing during keyDown and stopped on keyUp above
    // The duration determines whether it was a dit or dah - no need to play tone again
    
    setIsKeyDown(false);
    setInput(prev => {
      const newInput = [...prev, element];
      
      // Update partial match immediately for visual feedback (only on closest bomb)
      const inputStr = newInput.join('');
      setBombs(currentBombs => {
        if (currentBombs.length === 0) return currentBombs;
        // Find closest bomb
        const closestBomb = currentBombs.reduce((closest, current) => {
          return current.y > closest.y ? current : closest;
        });
        return currentBombs.map(bomb => {
          if (bomb.id === closestBomb.id) {
            const bombMorse = bomb.morse.replace(/ /g, '');
            const partialMatch = getPartialMatch(inputStr, bombMorse);
            return {...bomb, partialMatch};
          }
          return {...bomb, partialMatch: 0}; // Clear on other bombs
        });
      });
      
      // Clear timeouts and set new ones
      if (inputTimeoutRef.current) {
        clearTimeout(inputTimeoutRef.current);
      }
      if (inputResetTimeoutRef.current) {
        clearTimeout(inputResetTimeoutRef.current);
      }
      
      // Check for match after a delay (to allow for more input)
      const charGap = settings.charGap / settings.speed;
      inputTimeoutRef.current = setTimeout(() => {
        checkInput(newInput);
      }, charGap * settings.inputCheckMultiplier);
      
      // Reset input if no match after timeout (penalty for wrong input)
      inputResetTimeoutRef.current = setTimeout(() => {
        // Check if input doesn't match any bomb (use current state)
        setBombs(currentBombs => {
          const inputStr = newInput.join('');
          if (inputStr.length === 0) return currentBombs;
          
          const hasMatch = currentBombs.some(bomb => {
            const bombMorse = bomb.morse.replace(/ /g, '');
            return bombMorse.startsWith(inputStr);
          });
          
          if (!hasMatch) {
            // Wrong input - reset with penalty message
            setInput([]);
            setMessage('RESET - Wrong sequence');
            setTimeout(() => setMessage(''), settings.messageDisplayTime);
            return currentBombs.map(b => ({...b, partialMatch: 0}));
          }
          return currentBombs;
        });
      }, settings.inputResetTimeout);
      
      return newInput;
    });
    
    lastInputTimeRef.current = Date.now();
  }, [checkInput, getPartialMatch, settings, gameState]);
  
  // Game loop
  useEffect(() => {
    if (gameState !== 'playing') return;
    
    // Start with immediate spawn for first bomb, then use interval
    lastSpawnRef.current = Date.now() - 9999; // Make first bomb spawn immediately
    
    // Adjust spawn interval and max bombs based on mode
    let spawnInterval, maxBombs;
    if (mode === MODES.LEARNING) {
      // Learning mode: slower spawns, fewer bombs
      const baseInterval = settings.learningSpawnInterval;
      const reduction = settings.spawnIntervalReduction * 1.5; // Learning mode reduces faster
      spawnInterval = Math.max(baseInterval - level * reduction, settings.minSpawnInterval);
      maxBombs = 1; // Only one bomb at a time in learning mode
    } else {
      const baseInterval = settings.normalSpawnInterval;
      spawnInterval = Math.max(baseInterval - level * settings.spawnIntervalReduction, settings.minSpawnInterval);
      maxBombs = 3;
    }
    
    const loop = () => {
      const now = Date.now();
      
      // Spawn new bombs
      if (now - lastSpawnRef.current > spawnInterval && bombsCountRef.current < maxBombs) {
        setBombs(prev => {
          if (prev.length < maxBombs) {
            const newBomb = generateBomb(mode, level, prev, streakRef.current);
            console.log('Spawning bomb:', newBomb.content, 'at y:', newBomb.y); // Debug
            // Play the morse code for the new bomb
            setTimeout(() => {
              playMorseSequence(newBomb.morse, (idx) => {
                setBombs(current => 
                  current.map(b => 
                    b.id === newBomb.id ? {...b, highlighted: idx} : b
                  )
                );
              }, settings).then(() => {
                // Mark audio as played
                setBombs(current => 
                  current.map(b => 
                    b.id === newBomb.id ? {...b, audioPlayed: true} : b
                  )
                );
              });
            }, settings.bombAudioDelay);
            bombsCountRef.current = prev.length + 1;
            lastSpawnRef.current = now;
            return [...prev, newBomb];
          }
          return prev;
        });
      }
      
      // Update bomb positions
      setBombs(prev => {
        const canvas = canvasRef.current;
        if (!canvas) return prev;
        
        const groundY = canvas.height - 40;
        let bombHit = false;
        
        const updated = prev.map(bomb => ({
          ...bomb,
          y: bomb.y + bomb.speed
        })).filter(bomb => {
          if (bomb.y + bomb.height >= groundY) {
            bombHit = true;
            return false;
          }
          return true;
        });
        
        bombsCountRef.current = updated.length;
        
        if (bombHit) {
          setLives(l => {
            const newLives = l - 1;
            if (newLives <= 0) {
              // Save high score before game over
              setHighScores(prev => {
                const newScores = [...prev, { score, level, mode, date: Date.now() }]
                  .sort((a, b) => b.score - a.score)
                  .slice(0, 10); // Keep top 10
                try {
                  localStorage.setItem('morseHeroHighScores', JSON.stringify(newScores));
                } catch (e) {
                  console.warn('Failed to save high scores:', e);
                }
                return newScores;
              });
              setGameState('gameover');
            }
            return newLives;
          });
          setStreak(0);
          setMessage('IMPACT!');
          setTimeout(() => setMessage(''), settings.messageDisplayTime);
          setInput([]);
        }
        
        return updated;
      });
      
      // Level up based on score
      setScore(s => {
        const newLevel = Math.floor(s / settings.levelUpThreshold) + 1;
        if (newLevel !== level && newLevel <= 10) {
          setLevel(newLevel);
        }
        return s;
      });
      
      draw(mode);
      gameLoopRef.current = requestAnimationFrame(loop);
    };
    
    gameLoopRef.current = requestAnimationFrame(loop);
    
    return () => {
      if (gameLoopRef.current) {
        cancelAnimationFrame(gameLoopRef.current);
      }
    };
  }, [gameState, mode, level, draw, settings]);
  
  // Handle Escape key for pause/menu
  const handleEscape = useCallback((e) => {
    if (e.code === 'Escape') {
      if (gameState === 'playing') {
        setGameState('paused');
      } else if (gameState === 'paused') {
        setGameState('playing');
      }
    }
  }, [gameState]);

  // Input handlers
  useEffect(() => {
    if (gameState !== 'playing') return;
    
    window.addEventListener('keydown', handleInputStart);
    window.addEventListener('keyup', handleInputEnd);
    
    return () => {
      window.removeEventListener('keydown', handleInputStart);
      window.removeEventListener('keyup', handleInputEnd);
    };
  }, [gameState, handleInputStart, handleInputEnd]);
  
  // Cleanup: Stop any playing tones when game stops
  useEffect(() => {
    if (gameState !== 'playing') {
      if (currentToneRef.current) {
        stopTone(currentToneRef.current, false);
        currentToneRef.current = null;
      }
    }
  }, [gameState]);

  // Escape key handler for pause/menu
  useEffect(() => {
    window.addEventListener('keydown', handleEscape);
    return () => {
      window.removeEventListener('keydown', handleEscape);
    };
  }, [handleEscape]);
  
  // Clear input timeout and pending taps on unmount
  useEffect(() => {
    return () => {
      if (inputTimeoutRef.current) {
        clearTimeout(inputTimeoutRef.current);
      }
      if (pendingTapRef.current) {
        clearTimeout(pendingTapRef.current);
      }
    };
  }, []);
  
  // Clear pending tap when game state changes
  useEffect(() => {
    if (gameState !== 'playing' && pendingTapRef.current) {
      clearTimeout(pendingTapRef.current);
      pendingTapRef.current = null;
    }
  }, [gameState]);
  
  const startGame = (selectedMode) => {
    initAudio();
    setMode(selectedMode);
    setScore(0);
    setLives(3);
    setLevel(1);
    setBombs([]);
    setInput([]);
    setStreak(0);
    setMessage('');
    bombsCountRef.current = 0;
    lastSpawnRef.current = Date.now();
    setAudioError(null);
    setGameState('playing');
  };
  
  // Settings component
  const SettingsMenu = () => {
    if (!showSettings) return null;
    
    // Handle Escape key to close settings
    useEffect(() => {
      const handleEscape = (e) => {
        if (e.code === 'Escape' && showSettings) {
          setShowSettings(false);
        }
      };
      window.addEventListener('keydown', handleEscape);
      return () => window.removeEventListener('keydown', handleEscape);
    }, [showSettings]);
    
    return (
      <div 
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.8)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
          overflow: 'auto',
          padding: '20px',
          boxSizing: 'border-box'
        }}
        onClick={(e) => {
          // Close if clicking backdrop
          if (e.target === e.currentTarget) {
            setShowSettings(false);
          }
        }}
      >
        <div style={{
          backgroundColor: '#0a0f0a',
          border: '3px solid #00ff00',
          padding: '20px',
          maxWidth: '600px',
          width: '90%',
          maxHeight: '90vh',
          overflowY: 'auto',
          boxShadow: '0 0 30px rgba(0, 255, 0, 0.3)',
          position: 'relative',
          boxSizing: 'border-box'
        }}
        onClick={(e) => e.stopPropagation()}
        >
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '20px',
            position: 'sticky',
            top: 0,
            backgroundColor: '#0a0f0a',
            paddingBottom: '10px',
            zIndex: 1
          }}>
            <div style={{...styles.title, fontSize: '28px', margin: 0}}>SETTINGS</div>
            <button
              onClick={() => setShowSettings(false)}
              style={{
                background: 'transparent',
                border: '2px solid #00ff00',
                color: '#00ff00',
                fontSize: '24px',
                width: '35px',
                height: '35px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: 0,
                lineHeight: 1,
                fontFamily: 'monospace'
              }}
              aria-label="Close settings"
            >
              ×
            </button>
          </div>
          
          <div style={{marginBottom: '20px'}}>
            <label style={{display: 'block', marginBottom: '10px', color: '#00ff00'}}>
              Speed: {settings.speed.toFixed(1)}x
            </label>
            <input
              type="range"
              min="0.5"
              max="2.0"
              step="0.1"
              value={settings.speed}
              onChange={(e) => setSettings(prev => ({...prev, speed: parseFloat(e.target.value)}))}
              style={{width: '100%'}}
            />
          </div>
          
          <div style={{marginBottom: '20px'}}>
            <label style={{display: 'block', marginBottom: '10px', color: '#00ff00'}}>
              Volume: {Math.round(settings.volume * 100)}%
            </label>
            <input
              type="range"
              min="0"
              max="1"
              step="0.1"
              value={settings.volume}
              onChange={(e) => setSettings(prev => ({...prev, volume: parseFloat(e.target.value)}))}
              style={{width: '100%'}}
            />
          </div>
          
          <div style={{marginBottom: '20px'}}>
            <label style={{display: 'block', marginBottom: '10px', color: '#00ff00'}}>
              Timing Tolerance: {settings.timingTolerance.toFixed(1)}x
            </label>
            <input
              type="range"
              min="1.0"
              max="3.0"
              step="0.1"
              value={settings.timingTolerance}
              onChange={(e) => setSettings(prev => ({...prev, timingTolerance: parseFloat(e.target.value)}))}
              style={{width: '100%'}}
            />
            <div style={{fontSize: '11px', opacity: 0.6, marginTop: '5px'}}>
              Higher = more forgiving timing
            </div>
          </div>
          
          <div style={{marginBottom: '20px'}}>
            <label style={{display: 'block', marginBottom: '10px', color: '#00ff00'}}>
              Dit Duration: {settings.ditDuration}ms
            </label>
            <input
              type="range"
              min="50"
              max="200"
              step="10"
              value={settings.ditDuration}
              onChange={(e) => setSettings(prev => ({...prev, ditDuration: parseInt(e.target.value)}))}
              style={{width: '100%'}}
            />
          </div>
          
          <div style={{marginBottom: '20px'}}>
            <label style={{display: 'block', marginBottom: '10px', color: '#00ff00'}}>
              Dah Duration: {settings.dahDuration}ms
            </label>
            <input
              type="range"
              min="150"
              max="600"
              step="10"
              value={settings.dahDuration}
              onChange={(e) => setSettings(prev => ({...prev, dahDuration: parseInt(e.target.value)}))}
              style={{width: '100%'}}
            />
          </div>
          
          <div style={{marginBottom: '20px'}}>
            <label style={{display: 'block', marginBottom: '10px', color: '#00ff00'}}>
              Element Gap: {settings.elementGap}ms
            </label>
            <input
              type="range"
              min="50"
              max="200"
              step="10"
              value={settings.elementGap}
              onChange={(e) => setSettings(prev => ({...prev, elementGap: parseInt(e.target.value)}))}
              style={{width: '100%'}}
            />
            <div style={{fontSize: '11px', opacity: 0.6, marginTop: '5px'}}>
              Gap between dits/dahs
            </div>
          </div>
          
          <div style={{marginBottom: '20px'}}>
            <label style={{display: 'block', marginBottom: '10px', color: '#00ff00'}}>
              Character Gap: {settings.charGap}ms
            </label>
            <input
              type="range"
              min="150"
              max="600"
              step="10"
              value={settings.charGap}
              onChange={(e) => setSettings(prev => ({...prev, charGap: parseInt(e.target.value)}))}
              style={{width: '100%'}}
            />
            <div style={{fontSize: '11px', opacity: 0.6, marginTop: '5px'}}>
              Gap between characters (affects auto-check timing)
            </div>
          </div>
          
          <div style={{marginBottom: '20px'}}>
            <label style={{display: 'flex', alignItems: 'center', color: '#00ff00', cursor: 'pointer'}}>
              <input
                type="checkbox"
                checked={settings.useDoubleTap}
                onChange={(e) => setSettings(prev => ({...prev, useDoubleTap: e.target.checked}))}
                style={{marginRight: '10px', width: '20px', height: '20px'}}
              />
              Use Double-Tap for Dash
            </label>
            <div style={{fontSize: '11px', opacity: 0.6, marginTop: '5px', marginLeft: '30px'}}>
              Single tap = dit, double tap = dah (instead of long press)
            </div>
          </div>
          
          {settings.useDoubleTap && (
            <div style={{marginBottom: '20px'}}>
              <label style={{display: 'block', marginBottom: '10px', color: '#00ff00'}}>
                Double-Tap Window: {settings.doubleTapWindow}ms
              </label>
              <input
                type="range"
                min="100"
                max="400"
                step="25"
                value={settings.doubleTapWindow}
                onChange={(e) => setSettings(prev => ({...prev, doubleTapWindow: parseInt(e.target.value)}))}
                style={{width: '100%'}}
              />
              <div style={{fontSize: '11px', opacity: 0.6, marginTop: '5px'}}>
                Max time between taps to count as double-tap
              </div>
            </div>
          )}
          
          <div style={{marginBottom: '20px'}}>
            <label style={{display: 'block', marginBottom: '10px', color: '#00ff00'}}>
              Word Gap: {settings.wordGap}ms
            </label>
            <input
              type="range"
              min="300"
              max="1400"
              step="50"
              value={settings.wordGap}
              onChange={(e) => setSettings(prev => ({...prev, wordGap: parseInt(e.target.value)}))}
              style={{width: '100%'}}
            />
            <div style={{fontSize: '11px', opacity: 0.6, marginTop: '5px'}}>
              Gap between words in morse sequences
            </div>
          </div>
          
          <div style={{marginBottom: '20px'}}>
            <label style={{display: 'block', marginBottom: '10px', color: '#00ff00'}}>
              Message Display Time: {settings.messageDisplayTime}ms
            </label>
            <input
              type="range"
              min="500"
              max="3000"
              step="100"
              value={settings.messageDisplayTime}
              onChange={(e) => setSettings(prev => ({...prev, messageDisplayTime: parseInt(e.target.value)}))}
              style={{width: '100%'}}
            />
            <div style={{fontSize: '11px', opacity: 0.6, marginTop: '5px'}}>
              How long messages like "DEFUSED!" are shown
            </div>
          </div>
          
          <div style={{marginBottom: '20px'}}>
            <label style={{display: 'block', marginBottom: '10px', color: '#00ff00'}}>
              Bomb Audio Delay: {settings.bombAudioDelay}ms
            </label>
            <input
              type="range"
              min="0"
              max="1000"
              step="50"
              value={settings.bombAudioDelay}
              onChange={(e) => setSettings(prev => ({...prev, bombAudioDelay: parseInt(e.target.value)}))}
              style={{width: '100%'}}
            />
            <div style={{fontSize: '11px', opacity: 0.6, marginTop: '5px'}}>
              Delay before bomb morse code plays after spawning
            </div>
          </div>
          
          <div style={{marginBottom: '20px'}}>
            <label style={{display: 'block', marginBottom: '10px', color: '#00ff00'}}>
              Input Check Multiplier: {settings.inputCheckMultiplier.toFixed(1)}x
            </label>
            <input
              type="range"
              min="1.0"
              max="5.0"
              step="0.1"
              value={settings.inputCheckMultiplier}
              onChange={(e) => setSettings(prev => ({...prev, inputCheckMultiplier: parseFloat(e.target.value)}))}
              style={{width: '100%'}}
            />
            <div style={{fontSize: '11px', opacity: 0.6, marginTop: '5px'}}>
              How long to wait before checking if input matches (multiplier of character gap)
            </div>
          </div>
          
          <div style={{marginBottom: '20px'}}>
            <label style={{display: 'block', marginBottom: '10px', color: '#00ff00'}}>
              Learning Mode Spawn Interval: {settings.learningSpawnInterval}ms
            </label>
            <input
              type="range"
              min="2000"
              max="10000"
              step="250"
              value={settings.learningSpawnInterval}
              onChange={(e) => setSettings(prev => ({...prev, learningSpawnInterval: parseInt(e.target.value)}))}
              style={{width: '100%'}}
            />
            <div style={{fontSize: '11px', opacity: 0.6, marginTop: '5px'}}>
              Base time between bomb spawns in Learning mode
            </div>
          </div>
          
          <div style={{marginBottom: '20px'}}>
            <label style={{display: 'block', marginBottom: '10px', color: '#00ff00'}}>
              Normal Mode Spawn Interval: {settings.normalSpawnInterval}ms
            </label>
            <input
              type="range"
              min="1000"
              max="6000"
              step="250"
              value={settings.normalSpawnInterval}
              onChange={(e) => setSettings(prev => ({...prev, normalSpawnInterval: parseInt(e.target.value)}))}
              style={{width: '100%'}}
            />
            <div style={{fontSize: '11px', opacity: 0.6, marginTop: '5px'}}>
              Base time between bomb spawns in other modes
            </div>
          </div>
          
          <div style={{marginBottom: '20px'}}>
            <label style={{display: 'block', marginBottom: '10px', color: '#00ff00'}}>
              Spawn Interval Reduction: {settings.spawnIntervalReduction}ms
            </label>
            <input
              type="range"
              min="50"
              max="500"
              step="25"
              value={settings.spawnIntervalReduction}
              onChange={(e) => setSettings(prev => ({...prev, spawnIntervalReduction: parseInt(e.target.value)}))}
              style={{width: '100%'}}
            />
            <div style={{fontSize: '11px', opacity: 0.6, marginTop: '5px'}}>
              How much spawn interval decreases per level
            </div>
          </div>
          
          <div style={{marginBottom: '20px'}}>
            <label style={{display: 'block', marginBottom: '10px', color: '#00ff00'}}>
              Minimum Spawn Interval: {settings.minSpawnInterval}ms
            </label>
            <input
              type="range"
              min="500"
              max="3000"
              step="100"
              value={settings.minSpawnInterval}
              onChange={(e) => setSettings(prev => ({...prev, minSpawnInterval: parseInt(e.target.value)}))}
              style={{width: '100%'}}
            />
            <div style={{fontSize: '11px', opacity: 0.6, marginTop: '5px'}}>
              Fastest possible spawn interval (hard limit)
            </div>
          </div>
          
          <div style={{marginBottom: '20px'}}>
            <label style={{display: 'block', marginBottom: '10px', color: '#00ff00'}}>
              Level Up Threshold: {settings.levelUpThreshold} points
            </label>
            <input
              type="range"
              min="250"
              max="2000"
              step="50"
              value={settings.levelUpThreshold}
              onChange={(e) => setSettings(prev => ({...prev, levelUpThreshold: parseInt(e.target.value)}))}
              style={{width: '100%'}}
            />
            <div style={{fontSize: '11px', opacity: 0.6, marginTop: '5px'}}>
              Points needed per level (500 = level 2 at 500pts, level 3 at 1000pts, etc.)
            </div>
          </div>
          
          <div style={{marginBottom: '20px'}}>
            <label style={{display: 'block', marginBottom: '10px', color: '#00ff00'}}>
              Input Reset Timeout: {settings.inputResetTimeout}ms
            </label>
            <input
              type="range"
              min="200"
              max="2000"
              step="50"
              value={settings.inputResetTimeout}
              onChange={(e) => setSettings(prev => ({...prev, inputResetTimeout: parseInt(e.target.value)}))}
              style={{width: '100%'}}
            />
            <div style={{fontSize: '11px', opacity: 0.6, marginTop: '5px'}}>
              Time before wrong input is automatically reset (penalty)
            </div>
          </div>
          
          <div style={{marginBottom: '20px'}}>
            <label style={{display: 'flex', alignItems: 'center', color: '#00ff00', cursor: 'pointer'}}>
              <input
                type="checkbox"
                checked={settings.audioEnabled}
                onChange={(e) => setSettings(prev => ({...prev, audioEnabled: e.target.checked}))}
                style={{marginRight: '10px', width: '20px', height: '20px'}}
              />
              Enable Audio
            </label>
          </div>
          
          <div style={{marginTop: '20px', fontSize: '12px', opacity: 0.6, textAlign: 'center'}}>
            Press ESC to close
          </div>
          <button
            style={{...styles.button, width: '100%', marginTop: '10px'}}
            onClick={() => setShowSettings(false)}
            aria-label="Close settings"
          >
            Close Settings
          </button>
        </div>
      </div>
    );
  };
  
  const styles = {
    container: {
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: '100vh',
      backgroundColor: '#0a0f0a',
      fontFamily: '"Courier New", monospace',
      color: '#00ff00',
      padding: '20px',
      boxSizing: 'border-box',
      position: 'relative',
      width: '100%',
      maxWidth: '100vw',
      overflow: 'hidden'
    },
    title: {
      fontSize: '48px',
      fontWeight: 'bold',
      textShadow: '0 0 20px #00ff00, 0 0 40px #00ff00',
      marginBottom: '10px',
      letterSpacing: '4px'
    },
    subtitle: {
      fontSize: '14px',
      opacity: 0.7,
      marginBottom: '40px',
      letterSpacing: '2px'
    },
    menu: {
      display: 'flex',
      flexDirection: 'column',
      gap: '15px',
      alignItems: 'center'
    },
    button: {
      backgroundColor: 'transparent',
      border: '2px solid #00ff00',
      color: '#00ff00',
      padding: '15px 40px',
      fontSize: '18px',
      fontFamily: '"Courier New", monospace',
      cursor: 'pointer',
      transition: 'all 0.2s ease',
      minWidth: '250px',
      textTransform: 'uppercase',
      letterSpacing: '2px'
    },
    buttonHover: {
      backgroundColor: '#00ff00',
      color: '#0a0f0a',
      boxShadow: '0 0 20px #00ff00'
    },
    canvas: {
      border: '3px solid #00ff00',
      boxShadow: '0 0 30px rgba(0, 255, 0, 0.3), inset 0 0 60px rgba(0, 255, 0, 0.1)',
      borderRadius: '4px'
    },
    instructions: {
      marginTop: '20px',
      fontSize: '12px',
      opacity: 0.6,
      textAlign: 'center',
      maxWidth: '400px',
      lineHeight: '1.6'
    },
    gameOver: {
      textAlign: 'center'
    },
    finalScore: {
      fontSize: '24px',
      marginBottom: '30px'
    },
    modeDesc: {
      fontSize: '11px',
      opacity: 0.5,
      marginTop: '-10px',
      marginBottom: '10px'
    }
  };
  
  const [hoveredButton, setHoveredButton] = useState(null);
  
  if (gameState === 'menu') {
    return (
      <div style={styles.container}>
        <div style={styles.title}>MORSE HERO</div>
        <div style={styles.subtitle}>RADIO DEFENDER</div>
        <div style={styles.menu}>
          <button
            style={{...styles.button, ...(hoveredButton === 'learning' ? styles.buttonHover : {})}}
            onMouseEnter={() => setHoveredButton('learning')}
            onMouseLeave={() => setHoveredButton(null)}
            onClick={() => startGame(MODES.LEARNING)}
            aria-label="Start Learning Mode"
          >
            Learning Mode
          </button>
          <div style={styles.modeDesc}>Repeat the dots and dashes shown</div>
          
          <button
            style={{...styles.button, ...(hoveredButton === 'normal' ? styles.buttonHover : {})}}
            onMouseEnter={() => setHoveredButton('normal')}
            onMouseLeave={() => setHoveredButton(null)}
            onClick={() => startGame(MODES.NORMAL)}
            aria-label="Start Normal Mode"
          >
            Normal Mode
          </button>
          <div style={styles.modeDesc}>Translate letters to morse code</div>
          
          <button
            style={{...styles.button, ...(hoveredButton === 'advanced' ? styles.buttonHover : {})}}
            onMouseEnter={() => setHoveredButton('advanced')}
            onMouseLeave={() => setHoveredButton(null)}
            onClick={() => startGame(MODES.ADVANCED)}
            aria-label="Start Advanced Mode"
          >
            Advanced Mode
          </button>
          <div style={styles.modeDesc}>Words and prosigns</div>
          
          <button
            style={{...styles.button, ...(hoveredButton === 'call_response' ? styles.buttonHover : {})}}
            onMouseEnter={() => setHoveredButton('call_response')}
            onMouseLeave={() => setHoveredButton(null)}
            onClick={() => startGame(MODES.CALL_RESPONSE)}
            aria-label="Start Call/Response Mode"
          >
            Call/Response Mode
          </button>
          <div style={styles.modeDesc}>Decode audio only, then transmit back</div>
        </div>
        <div style={styles.instructions}>
          Hold SPACEBAR or CLICK to transmit<br/>
          Short press = DIT (.) | Long press = DAH (-)<br/>
          Match the morse code to defuse the bomb!
        </div>
          <div style={{display: 'flex', gap: '10px', marginTop: '20px'}}>
            <button
              style={{...styles.button, minWidth: '150px', fontSize: '14px', padding: '10px 20px'}}
              onClick={() => setShowSettings(true)}
              aria-label="Open settings"
            >
              Settings
            </button>
            {highScores.length > 0 && (
            <button
              style={{...styles.button, minWidth: '150px', fontSize: '14px', padding: '10px 20px'}}
              onClick={() => {
                const topScores = highScores.slice(0, 5);
                alert('TOP SCORES:\n' + topScores.map((hs, idx) => 
                  `${idx + 1}. ${hs.score} - Level ${hs.level} (${hs.mode})`
                ).join('\n'));
              }}
              aria-label="View high scores"
            >
              High Scores
            </button>
            )}
          </div>
          <SettingsMenu />
      </div>
    );
  }
  
  if (gameState === 'gameover') {
    const isNewHighScore = highScores.length > 0 && score >= highScores[0]?.score;
    const topScores = highScores.slice(0, 5);
    
    return (
      <div style={styles.container}>
        <div style={styles.gameOver}>
          <div style={{...styles.title, color: '#ff3300', textShadow: '0 0 20px #ff3300'}}>
            GAME OVER
          </div>
          <div style={styles.finalScore}>
            FINAL SCORE: {score}<br/>
            LEVEL REACHED: {level}<br/>
            MODE: {mode.toUpperCase()}
            {isNewHighScore && (
              <div style={{color: '#ffff00', marginTop: '10px', fontSize: '18px'}}>
                🏆 NEW HIGH SCORE! 🏆
              </div>
            )}
          </div>
          
          {topScores.length > 0 && (
            <div style={{marginBottom: '20px', fontSize: '14px', opacity: 0.8}}>
              <div style={{marginBottom: '10px', textDecoration: 'underline'}}>TOP SCORES:</div>
              {topScores.map((hs, idx) => (
                <div key={idx} style={{
                  color: hs.score === score ? '#ffff00' : '#00ff00',
                  marginBottom: '5px'
                }}>
                  {idx + 1}. {hs.score} - Level {hs.level} ({hs.mode})
                </div>
              ))}
            </div>
          )}
          
          <button
            style={{...styles.button, ...(hoveredButton === 'restart' ? styles.buttonHover : {})}}
            onMouseEnter={() => setHoveredButton('restart')}
            onMouseLeave={() => setHoveredButton(null)}
            onClick={() => setGameState('menu')}
          >
            Return to Menu
          </button>
        </div>
      </div>
    );
  }
  
  if (gameState === 'paused') {
    return (
      <div style={styles.container}>
        <div style={styles.gameOver}>
          <div style={{...styles.title, fontSize: '36px'}}>
            PAUSED
          </div>
          <div style={styles.finalScore}>
            SCORE: {score}<br/>
            LEVEL: {level}<br/>
            LIVES: {lives}
          </div>
          <button
            style={{...styles.button, ...(hoveredButton === 'resume' ? styles.buttonHover : {})}}
            onMouseEnter={() => setHoveredButton('resume')}
            onMouseLeave={() => setHoveredButton(null)}
            onClick={() => setGameState('playing')}
            aria-label="Resume game"
          >
            Resume
          </button>
          <button
            style={{...styles.button, ...(hoveredButton === 'menu' ? styles.buttonHover : {})}}
            onMouseEnter={() => setHoveredButton('menu')}
            onMouseLeave={() => setHoveredButton(null)}
            onClick={() => setGameState('menu')}
            aria-label="Return to main menu"
          >
            Return to Menu
          </button>
          <div style={{...styles.instructions, marginTop: '20px'}}>
            Press ESC to resume
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <canvas
        ref={canvasRef}
        width={400}
        height={500}
        style={styles.canvas}
        onMouseDown={handleInputStart}
        onMouseUp={handleInputEnd}
        onTouchStart={handleInputStart}
        onTouchEnd={handleInputEnd}
      />
      <div style={styles.instructions}>
        SPACEBAR or CLICK to transmit | Short = DIT (.) | Long = DAH (-) | ESC to pause
      </div>
      <button
        style={{...styles.button, marginTop: '10px', minWidth: '200px', fontSize: '14px', padding: '10px 20px'}}
        onClick={() => setShowSettings(true)}
      >
        Settings
      </button>
      <SettingsMenu />
    </div>
  );
}
