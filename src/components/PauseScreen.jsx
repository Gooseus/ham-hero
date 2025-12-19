import React from 'react';
import Button from './Button.jsx';
import { containerStyle, titleStyle, finalScoreStyle, instructionsStyle } from '../styles/theme.js';

const PauseScreen = ({ 
  score, 
  level, 
  lives, 
  onResume, 
  onReturnToMenu 
}) => {
  return (
    <div style={containerStyle}>
      <div style={{ textAlign: 'center' }}>
        <div style={{ ...titleStyle, fontSize: '36px' }}>
          PAUSED
        </div>
        
        <div style={finalScoreStyle}>
          SCORE: {score}<br/>
          LEVEL: {level}<br/>
          LIVES: {lives}
        </div>
        
        <div style={{ display: 'flex', flexDirection: 'column', gap: '15px', alignItems: 'center' }}>
          <Button onClick={onResume}>
            Resume
          </Button>
          <Button onClick={onReturnToMenu}>
            Return to Menu
          </Button>
        </div>
        
        <div style={{ ...instructionsStyle, marginTop: '20px' }}>
          Press ESC to resume
        </div>
      </div>
    </div>
  );
};

export default PauseScreen;
