import React from 'react';
import Button from './Button.jsx';
import { titleStyle, finalScoreStyle, instructionsStyle, colors } from '../styles/theme.js';

const PauseScreen = ({ 
  score, 
  level, 
  lives, 
  onResume, 
  onReturnToMenu,
  onOpenSettings 
}) => {
  // Overlay style - appears on top of the game
  const overlayStyle = {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.85)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 900,
    fontFamily: '"Courier New", monospace',
    color: colors.primary
  };
  
  const containerStyle = {
    textAlign: 'center',
    padding: '40px',
    backgroundColor: colors.background,
    border: `3px solid ${colors.primary}`,
    boxShadow: `0 0 30px rgba(0, 255, 0, 0.3)`,
    maxWidth: '400px',
    width: '90%'
  };
  
  return (
    <div style={overlayStyle}>
      <div style={containerStyle}>
        <div style={{ ...titleStyle, fontSize: '36px', marginBottom: '20px' }}>
          PAUSED
        </div>
        
        <div style={{ ...finalScoreStyle, marginBottom: '30px' }}>
          SCORE: {score}<br/>
          LEVEL: {level}<br/>
          LIVES: {'♥'.repeat(lives)}{'♡'.repeat(Math.max(0, 3-lives))}
        </div>
        
        <div style={{ display: 'flex', flexDirection: 'column', gap: '15px', alignItems: 'center' }}>
          <Button onClick={onResume}>
            Resume
          </Button>
          {onOpenSettings && (
            <Button onClick={onOpenSettings}>
              Settings
            </Button>
          )}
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
