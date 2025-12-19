import React, { useEffect, useCallback } from 'react';
import { GameState } from './constants/gameStates.js';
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
    mode,
    score,
    lives,
    level,
    streak,
    isPlaying,
    isPaused,
    isGameOver,
    isMenu,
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
  } = useGameStateMachine();
  
  const { settings, updateSetting } = useSettings();
  const { highScores, addScore: addHighScore, isNewHighScore, getTopScores } = useHighScores();
  
  const [showSettings, setShowSettings] = React.useState(false);
  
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
  
  // Handle Escape key for pause/menu
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.code === 'Escape') {
        if (showSettings) {
          setShowSettings(false);
        } else if (isPlaying || isPaused) {
          togglePause();
        }
      }
    };
    
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isPlaying, isPaused, showSettings, togglePause]);
  
  // Render based on game state
  if (isMenu) {
    return (
      <>
        <MainMenu
          onStartGame={handleStartGame}
          onOpenSettings={() => setShowSettings(true)}
          onShowHighScores={handleShowHighScores}
          hasHighScores={highScores.length > 0}
        />
        {showSettings && (
          <SettingsMenu
            settings={settings}
            onUpdateSetting={updateSetting}
            onClose={() => setShowSettings(false)}
          />
        )}
      </>
    );
  }
  
  if (isPaused) {
    return (
      <PauseScreen
        score={score}
        level={level}
        lives={lives}
        onResume={resumeGame}
        onReturnToMenu={returnToMenu}
      />
    );
  }
  
  if (isGameOver) {
    return (
      <GameOverScreen
        score={score}
        level={level}
        mode={mode}
        isNewHighScore={isNewHighScore(score)}
        topScores={getTopScores(5)}
        onReturnToMenu={returnToMenu}
      />
    );
  }
  
  if (isPlaying) {
    return (
      <GameCanvas
        mode={mode}
        score={score}
        lives={lives}
        level={level}
        streak={streak}
        settings={settings}
        onUpdateSetting={updateSetting}
        onAddScore={handleAddScore}
        onLoseLife={loseLife}
        onIncrementStreak={incrementStreak}
        onResetStreak={resetStreak}
        onGameOver={handleGameOver}
      />
    );
  }
  
  // Fallback (should never happen)
  return <MainMenu onStartGame={handleStartGame} />;
};

export default App;
