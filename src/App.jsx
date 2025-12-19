import React, { useEffect, useCallback } from 'react';
import { GameState, OverlayState } from './constants/gameStates.js';
import { useGameStateMachine } from './hooks/useGameStateMachine.js';
import { useSettings } from './hooks/useSettings.js';
import { useHighScores } from './hooks/useHighScores.js';
import { initAudioContext } from './utils/audio.js';
import {
  MainMenu,
  GameCanvas,
  PauseScreen,
  GameOverScreen,
  SettingsMenu
} from './components/index.js';

const App = () => {
  const {
    gameState,
    overlay,
    mode,
    score,
    lives,
    level,
    streak,
    learningIndex,
    learningCompleted,
    unlockedCharacters,
    bombHistory,
    isPlaying,
    isGameOver,
    isMenu,
    isPaused,
    isSettingsOpen,
    hasOverlay,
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
  } = useGameStateMachine();
  
  const { settings, updateSetting } = useSettings();
  const { highScores, addScore: addHighScore, isNewHighScore, getTopScores } = useHighScores();
  
  // Handle starting a new game
  const handleStartGame = useCallback((selectedMode) => {
    initAudioContext();
    startGame(selectedMode);
  }, [startGame]);
  
  // Handle score updates
  const handleAddScore = useCallback((points) => {
    addScore(points, settings.levelUpThreshold);
  }, [addScore, settings.levelUpThreshold]);
  
  // Handle game over
  const handleGameOver = useCallback(() => {
    addHighScore(score, level, mode);
    endGame();
  }, [addHighScore, score, level, mode, endGame]);
  
  // Handle showing high scores
  const handleShowHighScores = useCallback(() => {
    const topScores = getTopScores(5);
    alert('TOP SCORES:\n' + topScores.map((hs, idx) => 
      `${idx + 1}. ${hs.score} - Level ${hs.level} (${hs.mode})`
    ).join('\n'));
  }, [getTopScores]);
  
  // Global keyboard handler for Escape
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.code === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        
        if (hasOverlay) {
          // Close any open overlay
          closeOverlay();
        } else if (isPlaying) {
          // Pause the game
          openPause();
        }
      }
    };
    
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isPlaying, hasOverlay, closeOverlay, openPause]);
  
  // Render the settings overlay (can appear on top of any state)
  const renderSettingsOverlay = () => {
    if (!isSettingsOpen) return null;
    
    return (
      <SettingsMenu
        settings={settings}
        onUpdateSetting={updateSetting}
        onClose={closeOverlay}
      />
    );
  };
  
  // Render the pause overlay
  const renderPauseOverlay = () => {
    if (!isPaused) return null;
    
    return (
      <PauseScreen
        score={score}
        level={level}
        lives={lives}
        onResume={closeOverlay}
        onReturnToMenu={returnToMenu}
        onOpenSettings={openSettings}
      />
    );
  };
  
  // Render based on game state
  if (isMenu) {
    return (
      <>
        <MainMenu
          onStartGame={handleStartGame}
          onOpenSettings={openSettings}
          onShowHighScores={handleShowHighScores}
          hasHighScores={highScores.length > 0}
        />
        {renderSettingsOverlay()}
      </>
    );
  }
  
  if (isGameOver) {
    return (
      <>
        <GameOverScreen
          score={score}
          level={level}
          mode={mode}
          isNewHighScore={isNewHighScore(score)}
          topScores={getTopScores(5)}
          onReturnToMenu={returnToMenu}
        />
        {renderSettingsOverlay()}
      </>
    );
  }
  
  if (isPlaying) {
    return (
      <>
        <GameCanvas
          mode={mode}
          score={score}
          lives={lives}
          level={level}
          streak={streak}
          settings={settings}
          learningIndex={learningIndex}
          learningCompleted={learningCompleted}
          unlockedCharacters={unlockedCharacters}
          bombHistory={bombHistory}
          onAddScore={handleAddScore}
          onLoseLife={loseLife}
          onIncrementStreak={incrementStreak}
          onResetStreak={resetStreak}
          onGameOver={handleGameOver}
          onOpenSettings={openSettings}
          onAdvanceLearning={advanceLearning}
          onAddBombHistory={addBombHistory}
          isPaused={isPaused}
        />
        {renderPauseOverlay()}
        {renderSettingsOverlay()}
      </>
    );
  }
  
  // Fallback (should never happen)
  return <MainMenu onStartGame={handleStartGame} onOpenSettings={openSettings} />;
};

export default App;
