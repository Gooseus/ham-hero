// Display symbols for morse code (change these to customize appearance)
// Using bullet (•) instead of period (.) for better vertical centering with dash
export const DIT_SYMBOL = '•';  // alternatives: '·' (middle dot), '●' (black circle), '.' (period)
export const DAH_SYMBOL = '−';  // alternatives: '-' (hyphen), '—' (em dash), '–' (en dash)

// Internal representation (don't change these - used for logic)
export const DIT_INTERNAL = '.';
export const DAH_INTERNAL = '-';

// Convert internal morse representation to display symbols
export const toDisplayMorse = (morseStr) => {
  return morseStr
    .replace(/\./g, DIT_SYMBOL)
    .replace(/-/g, DAH_SYMBOL);
};

// Convert display morse back to internal representation (for comparisons)
export const toInternalMorse = (displayStr) => {
  const ditRegex = new RegExp(DIT_SYMBOL.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g');
  const dahRegex = new RegExp(DAH_SYMBOL.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g');
  return displayStr
    .replace(ditRegex, DIT_INTERNAL)
    .replace(dahRegex, DAH_INTERNAL);
};

// Morse code dictionary - verified against ITU-R M.1677-1 standard
export const MORSE_CODE = {
  // Letters (A-Z)
  'A': '.-',
  'B': '-...',
  'C': '-.-.',
  'D': '-..',
  'E': '.',
  'F': '..-.',
  'G': '--.',
  'H': '....',
  'I': '..',
  'J': '.---',
  'K': '-.-',
  'L': '.-..',
  'M': '--',
  'N': '-.',
  'O': '---',
  'P': '.--.',
  'Q': '--.-',
  'R': '.-.',
  'S': '...',
  'T': '-',
  'U': '..-',
  'V': '...-',
  'W': '.--',
  'X': '-..-',
  'Y': '-.--',
  'Z': '--..',
  
  // Numbers (0-9)
  '0': '-----',
  '1': '.----',
  '2': '..---',
  '3': '...--',
  '4': '....-',
  '5': '.....',
  '6': '-....',
  '7': '--...',
  '8': '---..',
  '9': '----.',
  
  // Special prosigns (sent as one unit without inter-character spacing)
  'SOS': '...---...'
};

// Common prosigns and Q-codes for advanced mode
export const PROSIGNS = ['SOS', 'CQ', 'QTH', 'QSL', 'RST', 'DE', 'AR', 'SK'];

// Reverse lookup: morse code to letter
export const getLetterFromMorse = (morseStr) => {
  for (const [letter, code] of Object.entries(MORSE_CODE)) {
    if (code === morseStr) {
      return letter;
    }
  }
  return null;
};

// Get morse code for a word (with spaces between characters)
export const getMorseForWord = (word) => {
  if (word === 'SOS') {
    return MORSE_CODE.SOS;
  }
  return word.split('').map(c => MORSE_CODE[c]).join(' ');
};
