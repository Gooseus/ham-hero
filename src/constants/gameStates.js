// Game state machine states
export const GameState = {
  MENU: 'menu',
  PLAYING: 'playing',
  GAME_OVER: 'gameover'
};

// Overlay states (can be shown on top of any game state)
export const OverlayState = {
  NONE: null,
  SETTINGS: 'settings',
  PAUSED: 'paused'
};

// Game modes
export const GameMode = {
  LEARNING: 'learning',       // Repeat morse patterns shown
  NORMAL: 'normal',           // Translate letters to morse
  ADVANCED: 'advanced',       // Words and prosigns
  CALL_RESPONSE: 'call_response' // Decode audio, then transmit
};

// Learning mode progression sequence
// Ordered from easiest (shortest/most common) to hardest
// Focuses on alphabet and numbers only - prosigns are for advanced modes
export const LEARNING_SEQUENCE = [
  // Phase 1: Single-element letters (easiest)
  'E', 'T',
  // Phase 2: Two-element letters
  'I', 'A', 'N', 'M',
  // Phase 3: Three-element letters
  'S', 'U', 'R', 'W', 'D', 'K', 'G', 'O',
  // Phase 4: Four-element letters
  'H', 'V', 'F', 'L', 'P', 'J', 'B', 'X', 'C', 'Y', 'Z', 'Q',
  // Phase 5: Numbers (5 elements each)
  '1', '2', '3', '4', '5', '6', '7', '8', '9', '0'
];

// Valid state transitions
export const STATE_TRANSITIONS = {
  [GameState.MENU]: [GameState.PLAYING],
  [GameState.PLAYING]: [GameState.GAME_OVER, GameState.MENU],
  [GameState.GAME_OVER]: [GameState.MENU]
};

// Check if a transition is valid
export const canTransition = (from, to) => {
  return STATE_TRANSITIONS[from]?.includes(to) ?? false;
};
