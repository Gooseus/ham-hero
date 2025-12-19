import { useReducer, useCallback } from 'react';
import { GameState, GameMode, canTransition } from '../constants/gameStates.js';

// Action types
const Actions = {
  START_GAME: 'START_GAME',
  PAUSE_GAME: 'PAUSE_GAME',
  RESUME_GAME: 'RESUME_GAME',
  END_GAME: 'END_GAME',
  RETURN_TO_MENU: 'RETURN_TO_MENU',
  UPDATE_SCORE: 'UPDATE_SCORE',
  LOSE_LIFE: 'LOSE_LIFE',
  UPDATE_LEVEL: 'UPDATE_LEVEL',
  UPDATE_STREAK: 'UPDATE_STREAK',
  RESET_STREAK: 'RESET_STREAK'
};

// Initial game state
const initialState = {
  gameState: GameState.MENU,
  mode: GameMode.LEARNING,
  score: 0,
  lives: 3,
  level: 1,
  streak: 0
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
        mode: action.payload.mode
      };
    }
    
    case Actions.PAUSE_GAME: {
      if (!canTransition(state.gameState, GameState.PAUSED)) {
        return state;
      }
      return {
        ...state,
        gameState: GameState.PAUSED
      };
    }
    
    case Actions.RESUME_GAME: {
      if (!canTransition(state.gameState, GameState.PLAYING)) {
        return state;
      }
      return {
        ...state,
        gameState: GameState.PLAYING
      };
    }
    
    case Actions.END_GAME: {
      if (!canTransition(state.gameState, GameState.GAME_OVER)) {
        return state;
      }
      return {
        ...state,
        gameState: GameState.GAME_OVER
      };
    }
    
    case Actions.RETURN_TO_MENU: {
      if (!canTransition(state.gameState, GameState.MENU)) {
        return state;
      }
      return {
        ...state,
        gameState: GameState.MENU
      };
    }
    
    case Actions.UPDATE_SCORE: {
      const newScore = state.score + action.payload.points;
      // Calculate level based on score
      const newLevel = Math.floor(newScore / action.payload.levelUpThreshold) + 1;
      return {
        ...state,
        score: newScore,
        level: Math.min(newLevel, 10) // Cap at level 10
      };
    }
    
    case Actions.LOSE_LIFE: {
      const newLives = state.lives - 1;
      return {
        ...state,
        lives: newLives
      };
    }
    
    case Actions.UPDATE_LEVEL: {
      return {
        ...state,
        level: action.payload.level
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
    
    default:
      return state;
  }
};

// Custom hook for game state machine
export const useGameStateMachine = () => {
  const [state, dispatch] = useReducer(gameReducer, initialState);
  
  // Action creators
  const startGame = useCallback((mode) => {
    dispatch({ type: Actions.START_GAME, payload: { mode } });
  }, []);
  
  const pauseGame = useCallback(() => {
    dispatch({ type: Actions.PAUSE_GAME });
  }, []);
  
  const resumeGame = useCallback(() => {
    dispatch({ type: Actions.RESUME_GAME });
  }, []);
  
  const endGame = useCallback(() => {
    dispatch({ type: Actions.END_GAME });
  }, []);
  
  const returnToMenu = useCallback(() => {
    dispatch({ type: Actions.RETURN_TO_MENU });
  }, []);
  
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
  
  // Toggle pause (for escape key)
  const togglePause = useCallback(() => {
    if (state.gameState === GameState.PLAYING) {
      pauseGame();
    } else if (state.gameState === GameState.PAUSED) {
      resumeGame();
    }
  }, [state.gameState, pauseGame, resumeGame]);
  
  return {
    // State
    gameState: state.gameState,
    mode: state.mode,
    score: state.score,
    lives: state.lives,
    level: state.level,
    streak: state.streak,
    
    // State checks
    isPlaying: state.gameState === GameState.PLAYING,
    isPaused: state.gameState === GameState.PAUSED,
    isGameOver: state.gameState === GameState.GAME_OVER,
    isMenu: state.gameState === GameState.MENU,
    
    // Actions
    startGame,
    pauseGame,
    resumeGame,
    endGame,
    returnToMenu,
    addScore,
    loseLife,
    incrementStreak,
    resetStreak,
    togglePause
  };
};

export default useGameStateMachine;
