import { useReducer, useCallback } from 'react';
import { GameState, GameMode, OverlayState, canTransition, LEARNING_SEQUENCE } from '../constants/gameStates.js';

// Action types
const Actions = {
  START_GAME: 'START_GAME',
  END_GAME: 'END_GAME',
  RETURN_TO_MENU: 'RETURN_TO_MENU',
  UPDATE_SCORE: 'UPDATE_SCORE',
  LOSE_LIFE: 'LOSE_LIFE',
  UPDATE_STREAK: 'UPDATE_STREAK',
  RESET_STREAK: 'RESET_STREAK',
  // Overlay actions
  OPEN_OVERLAY: 'OPEN_OVERLAY',
  CLOSE_OVERLAY: 'CLOSE_OVERLAY',
  // Learning mode tracking
  ADVANCE_LEARNING: 'ADVANCE_LEARNING',
  // Bomb history
  ADD_BOMB_HISTORY: 'ADD_BOMB_HISTORY'
};

// Initial game state
const initialState = {
  gameState: GameState.MENU,
  overlay: OverlayState.NONE,
  mode: GameMode.LEARNING,
  score: 0,
  lives: 3,
  level: 1,
  streak: 0,
  // Learning mode progression
  learningIndex: 0,           // Current position in LEARNING_SEQUENCE
  learningCompleted: false,   // Has completed initial sequence
  unlockedCharacters: [],     // Characters unlocked for random selection
  // Bomb history for ticker
  bombHistory: []             // { letter, morse, defused: boolean, timestamp }
};

// State machine reducer
const gameReducer = (state, action) => {
  switch (action.type) {
    case Actions.START_GAME: {
      if (!canTransition(state.gameState, GameState.PLAYING)) {
        console.warn(`Invalid transition from ${state.gameState} to PLAYING`);
        return state;
      }
      return {
        ...initialState,
        gameState: GameState.PLAYING,
        overlay: OverlayState.NONE,
        mode: action.payload.mode,
        // Start with first 2 characters unlocked for learning mode
        unlockedCharacters: action.payload.mode === GameMode.LEARNING 
          ? LEARNING_SEQUENCE.slice(0, 2) 
          : []
      };
    }
    
    case Actions.END_GAME: {
      if (!canTransition(state.gameState, GameState.GAME_OVER)) {
        return state;
      }
      return {
        ...state,
        gameState: GameState.GAME_OVER,
        overlay: OverlayState.NONE
      };
    }
    
    case Actions.RETURN_TO_MENU: {
      if (!canTransition(state.gameState, GameState.MENU)) {
        return state;
      }
      return {
        ...state,
        gameState: GameState.MENU,
        overlay: OverlayState.NONE
      };
    }
    
    case Actions.OPEN_OVERLAY: {
      return {
        ...state,
        overlay: action.payload.overlay
      };
    }
    
    case Actions.CLOSE_OVERLAY: {
      return {
        ...state,
        overlay: OverlayState.NONE
      };
    }
    
    case Actions.UPDATE_SCORE: {
      const newScore = state.score + action.payload.points;
      const newLevel = Math.floor(newScore / action.payload.levelUpThreshold) + 1;
      return {
        ...state,
        score: newScore,
        level: Math.min(newLevel, 10)
      };
    }
    
    case Actions.LOSE_LIFE: {
      return {
        ...state,
        lives: state.lives - 1
      };
    }
    
    case Actions.UPDATE_STREAK: {
      return {
        ...state,
        streak: state.streak + 1
      };
    }
    
    case Actions.RESET_STREAK: {
      return {
        ...state,
        streak: 0
      };
    }
    
    case Actions.ADVANCE_LEARNING: {
      const nextIndex = state.learningIndex + 1;
      const isCompleted = nextIndex >= LEARNING_SEQUENCE.length;
      
      // Unlock next character(s) based on progress
      let newUnlocked = [...state.unlockedCharacters];
      if (nextIndex < LEARNING_SEQUENCE.length) {
        const nextChar = LEARNING_SEQUENCE[nextIndex];
        if (!newUnlocked.includes(nextChar)) {
          newUnlocked.push(nextChar);
        }
      }
      
      return {
        ...state,
        learningIndex: isCompleted ? state.learningIndex : nextIndex,
        learningCompleted: isCompleted || state.learningCompleted,
        unlockedCharacters: newUnlocked
      };
    }
    
    case Actions.ADD_BOMB_HISTORY: {
      const newHistory = [
        ...state.bombHistory,
        {
          letter: action.payload.letter,
          morse: action.payload.morse,
          defused: action.payload.defused,
          timestamp: Date.now()
        }
      ].slice(-20); // Keep last 20 entries
      
      return {
        ...state,
        bombHistory: newHistory
      };
    }
    
    default:
      return state;
  }
};

// Custom hook for game state machine
export const useGameStateMachine = () => {
  const [state, dispatch] = useReducer(gameReducer, initialState);
  
  // Game state actions
  const startGame = useCallback((mode) => {
    dispatch({ type: Actions.START_GAME, payload: { mode } });
  }, []);
  
  const endGame = useCallback(() => {
    dispatch({ type: Actions.END_GAME });
  }, []);
  
  const returnToMenu = useCallback(() => {
    dispatch({ type: Actions.RETURN_TO_MENU });
  }, []);
  
  // Overlay actions
  const openSettings = useCallback(() => {
    dispatch({ type: Actions.OPEN_OVERLAY, payload: { overlay: OverlayState.SETTINGS } });
  }, []);
  
  const openPause = useCallback(() => {
    if (state.gameState === GameState.PLAYING) {
      dispatch({ type: Actions.OPEN_OVERLAY, payload: { overlay: OverlayState.PAUSED } });
    }
  }, [state.gameState]);
  
  const closeOverlay = useCallback(() => {
    dispatch({ type: Actions.CLOSE_OVERLAY });
  }, []);
  
  const togglePause = useCallback(() => {
    if (state.overlay === OverlayState.PAUSED) {
      dispatch({ type: Actions.CLOSE_OVERLAY });
    } else if (state.overlay === OverlayState.SETTINGS) {
      dispatch({ type: Actions.CLOSE_OVERLAY });
    } else if (state.gameState === GameState.PLAYING) {
      dispatch({ type: Actions.OPEN_OVERLAY, payload: { overlay: OverlayState.PAUSED } });
    }
  }, [state.gameState, state.overlay]);
  
  // Score/game actions
  const addScore = useCallback((points, levelUpThreshold) => {
    dispatch({ type: Actions.UPDATE_SCORE, payload: { points, levelUpThreshold } });
  }, []);
  
  const loseLife = useCallback(() => {
    dispatch({ type: Actions.LOSE_LIFE });
  }, []);
  
  const incrementStreak = useCallback(() => {
    dispatch({ type: Actions.UPDATE_STREAK });
  }, []);
  
  const resetStreak = useCallback(() => {
    dispatch({ type: Actions.RESET_STREAK });
  }, []);
  
  // Learning mode actions
  const advanceLearning = useCallback(() => {
    dispatch({ type: Actions.ADVANCE_LEARNING });
  }, []);
  
  // Bomb history
  const addBombHistory = useCallback((letter, morse, defused) => {
    dispatch({ type: Actions.ADD_BOMB_HISTORY, payload: { letter, morse, defused } });
  }, []);
  
  return {
    // State
    gameState: state.gameState,
    overlay: state.overlay,
    mode: state.mode,
    score: state.score,
    lives: state.lives,
    level: state.level,
    streak: state.streak,
    learningIndex: state.learningIndex,
    learningCompleted: state.learningCompleted,
    unlockedCharacters: state.unlockedCharacters,
    bombHistory: state.bombHistory,
    
    // State checks
    isPlaying: state.gameState === GameState.PLAYING,
    isGameOver: state.gameState === GameState.GAME_OVER,
    isMenu: state.gameState === GameState.MENU,
    isPaused: state.overlay === OverlayState.PAUSED,
    isSettingsOpen: state.overlay === OverlayState.SETTINGS,
    hasOverlay: state.overlay !== OverlayState.NONE,
    
    // Actions
    startGame,
    endGame,
    returnToMenu,
    openSettings,
    openPause,
    closeOverlay,
    togglePause,
    addScore,
    loseLife,
    incrementStreak,
    resetStreak,
    advanceLearning,
    addBombHistory
  };
};

export default useGameStateMachine;
