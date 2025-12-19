import React from 'react';
import Button from './Button.jsx';
import { containerStyle, titleStyle, finalScoreStyle, colors } from '../styles/theme.js';

const GameOverScreen = ({ 
  score, 
  level, 
  mode, 
  isNewHighScore,
  topScores,
  onReturnToMenu 
}) => {
  return (
    <div style={containerStyle}>
      <div style={{ textAlign: 'center' }}>
        <div style={{ 
          ...titleStyle, 
          color: colors.danger, 
          textShadow: `0 0 20px ${colors.danger}` 
        }}>
          GAME OVER
        </div>
        
        <div style={finalScoreStyle}>
          FINAL SCORE: {score}<br/>
          LEVEL REACHED: {level}<br/>
          MODE: {mode.toUpperCase()}
          {isNewHighScore && (
            <div style={{ color: colors.warning, marginTop: '10px', fontSize: '18px' }}>
              🏆 NEW HIGH SCORE! 🏆
            </div>
          )}
        </div>
        
        {topScores.length > 0 && (
          <div style={{ marginBottom: '20px', fontSize: '14px', opacity: 0.8 }}>
            <div style={{ marginBottom: '10px', textDecoration: 'underline' }}>TOP SCORES:</div>
            {topScores.map((hs, idx) => (
              <div key={idx} style={{
                color: hs.score === score ? colors.warning : colors.primary,
                marginBottom: '5px'
              }}>
                {idx + 1}. {hs.score} - Level {hs.level} ({hs.mode})
              </div>
            ))}
          </div>
        )}
        
        <Button onClick={onReturnToMenu}>
          Return to Menu
        </Button>
      </div>
    </div>
  );
};

export default GameOverScreen;
