// Game state machine states
export const GameState = {
  MENU: 'menu',
  PLAYING: 'playing',
  PAUSED: 'paused',
  GAME_OVER: 'gameover'
};

// Game modes
export const GameMode = {
  LEARNING: 'learning',       // Repeat morse patterns shown
  NORMAL: 'normal',           // Translate letters to morse
  ADVANCED: 'advanced',       // Words and prosigns
  CALL_RESPONSE: 'call_response' // Decode audio, then transmit
};

// Valid state transitions
export const STATE_TRANSITIONS = {
  [GameState.MENU]: [GameState.PLAYING],
  [GameState.PLAYING]: [GameState.PAUSED, GameState.GAME_OVER],
  [GameState.PAUSED]: [GameState.PLAYING, GameState.MENU],
  [GameState.GAME_OVER]: [GameState.MENU]
};

// Check if a transition is valid
export const canTransition = (from, to) => {
  return STATE_TRANSITIONS[from]?.includes(to) ?? false;
};
