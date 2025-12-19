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
