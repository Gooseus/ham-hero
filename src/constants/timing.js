// Timing constants (in ms) based on standard Morse code timing
// Reference: ITU-R M.1677-1 specifies timing ratios

// Base unit timing
export const BASE_DIT_DURATION = 100; // 1 unit

// Derived timings (based on standard ratios)
export const BASE_DAH_DURATION = BASE_DIT_DURATION * 3;  // 3 units
export const BASE_ELEMENT_GAP = BASE_DIT_DURATION;       // 1 unit (between dits/dahs within a character)
export const BASE_CHAR_GAP = BASE_DIT_DURATION * 3;      // 3 units (between characters)
export const BASE_WORD_GAP = BASE_DIT_DURATION * 7;      // 7 units (between words)

// Threshold for distinguishing dit from dah (halfway point)
export const BASE_DIT_DAH_THRESHOLD = BASE_DIT_DURATION * 2;
