import React from 'react';
import { GameMode } from '../constants/gameStates.js';
import Button from './Button.jsx';
import {
  containerStyle,
  titleStyle,
  subtitleStyle,
  menuStyle,
  modeDescStyle,
  instructionsStyle,
  buttonStyle
} from '../styles/theme.js';
import { DIT_SYMBOL, DAH_SYMBOL } from '../constants/morse.js';

const MainMenu = ({ 
  onStartGame, 
  onOpenSettings, 
  onShowHighScores,
  hasHighScores 
}) => {
  return (
    <div style={containerStyle}>
      <div style={titleStyle}>MORSE HERO</div>
      <div style={subtitleStyle}>RADIO DEFENDER</div>
      
      <div style={menuStyle}>
        <Button onClick={() => onStartGame(GameMode.LEARNING)}>
          Learning Mode
        </Button>
        <div style={modeDescStyle}>Repeat the dots and dashes shown</div>
        
        <Button onClick={() => onStartGame(GameMode.NORMAL)}>
          Normal Mode
        </Button>
        <div style={modeDescStyle}>Translate letters to morse code</div>
        
        <Button onClick={() => onStartGame(GameMode.ADVANCED)}>
          Advanced Mode
        </Button>
        <div style={modeDescStyle}>Words and prosigns</div>
        
        <Button onClick={() => onStartGame(GameMode.CALL_RESPONSE)}>
          Call/Response Mode
        </Button>
        <div style={modeDescStyle}>Decode audio only, then transmit back</div>
      </div>
      
      <div style={instructionsStyle}>
        Hold SPACEBAR or CLICK to transmit<br/>
        Short press = DIT ({DIT_SYMBOL}) | Long press = DAH ({DAH_SYMBOL})<br/>
        Match the morse code to defuse the bomb!
      </div>
      
      <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
        <Button
          style={{ ...buttonStyle, minWidth: '150px', fontSize: '14px', padding: '10px 20px' }}
          onClick={onOpenSettings}
        >
          Settings
        </Button>
        {hasHighScores && (
          <Button
            style={{ ...buttonStyle, minWidth: '150px', fontSize: '14px', padding: '10px 20px' }}
            onClick={onShowHighScores}
          >
            High Scores
          </Button>
        )}
      </div>
    </div>
  );
};

export default MainMenu;
