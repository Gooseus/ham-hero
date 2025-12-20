import React from 'react';
import { colors } from '../styles/theme.js';
import { toDisplayMorse } from '../constants/morse.js';

const BombTicker = ({ bombHistory, currentBomb, nextBomb }) => {
  const tickerStyle = {
    display: 'flex',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    borderTop: `2px solid ${colors.primary}`,
    minHeight: '60px',
    width: '100%',
    boxSizing: 'border-box'
  };
  
  // Left section (scrollable) - History flows left to right (oldest → newest)
  const leftSectionStyle = {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '10px 15px',
    overflowX: 'auto',
    flex: 1,
    justifyContent: 'flex-end' // Push items to the right (near ACTIVE)
  };
  
  // Right section (fixed) - ACTIVE and NEXT always visible
  const rightSectionStyle = {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '10px 15px',
    flexShrink: 0
  };
  
  const itemStyle = {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    padding: '4px 8px',
    borderRadius: '4px',
    minWidth: '50px',
    fontSize: '11px',
    fontFamily: '"Courier New", monospace',
    flexShrink: 0
  };
  
  const letterStyle = {
    fontSize: '16px',
    fontWeight: 'bold',
    marginBottom: '2px'
  };
  
  const morseStyle = {
    fontSize: '12px',
    opacity: 0.8,
    letterSpacing: '2px'
  };
  
  const dividerStyle = {
    width: '2px',
    height: '40px',
    backgroundColor: colors.primary,
    opacity: 0.5,
    flexShrink: 0
  };
  
  // Show last 4 history items (oldest to newest, left to right)
  const recentHistory = bombHistory.slice(-4);
  
  return (
    <div style={tickerStyle}>
      {/* Left section: History (scrollable, oldest → newest, left to right) */}
      <div style={leftSectionStyle}>
        {recentHistory.map((item, idx) => (
          <div
            key={`history-${idx}`}
            style={{
              ...itemStyle,
              backgroundColor: item.defused 
                ? 'rgba(0, 255, 0, 0.15)' 
                : 'rgba(255, 0, 0, 0.15)',
              border: `1px solid ${item.defused ? colors.primary : colors.danger}`,
              opacity: 0.5 + (idx * 0.12) // Older items more faded
            }}
          >
            <span style={{
              ...letterStyle,
              color: item.defused ? colors.primary : colors.danger
            }}>
              {item.letter}
            </span>
            <span style={{
              ...morseStyle,
              color: item.defused ? colors.primary : colors.danger
            }}>
              {toDisplayMorse(item.morse)}
            </span>
            <span style={{
              fontSize: '8px',
              marginTop: '2px',
              color: item.defused ? colors.primary : colors.danger
            }}>
              {item.defused ? '✓' : '✗'}
            </span>
          </div>
        ))}
      </div>
      
      {/* Divider between history and current */}
      {recentHistory.length > 0 && (currentBomb || nextBomb) && (
        <div style={dividerStyle} />
      )}
      
      {/* Right section: ACTIVE and NEXT (always visible) */}
      <div style={rightSectionStyle}>
        {/* Current bomb (highlighted) */}
        {currentBomb && (
          <div
            style={{
              ...itemStyle,
              backgroundColor: 'rgba(255, 255, 0, 0.2)',
              border: `2px solid ${colors.warning}`,
              transform: 'scale(1.1)',
              boxShadow: `0 0 10px ${colors.warning}`
            }}
          >
            <span style={{
              ...letterStyle,
              color: colors.warning
            }}>
              {currentBomb.letter || '?'}
            </span>
            <span style={{
              ...morseStyle,
              color: colors.warning
            }}>
              {toDisplayMorse(currentBomb.morse)}
            </span>
            <span style={{
              fontSize: '8px',
              marginTop: '2px',
              color: colors.warning
            }}>
              ACTIVE
            </span>
          </div>
        )}
        
        {/* Next bomb (pre-generated preview) */}
        {nextBomb && (
          <div
            style={{
              ...itemStyle,
              backgroundColor: 'rgba(0, 255, 255, 0.15)',
              border: `2px solid ${colors.highlight}`,
              opacity: 0.8
            }}
          >
            <span style={{
              ...letterStyle,
              color: colors.highlight
            }}>
              {nextBomb.letter || '?'}
            </span>
            <span style={{
              ...morseStyle,
              color: colors.highlight
            }}>
              {toDisplayMorse(nextBomb.morse || '')}
            </span>
            <span style={{
              fontSize: '8px',
              marginTop: '2px',
              color: colors.highlight
            }}>
              NEXT
            </span>
          </div>
        )}
        
        {/* Empty state when no bombs */}
        {!currentBomb && !nextBomb && recentHistory.length === 0 && (
          <div style={{
            ...itemStyle,
            color: colors.primary,
            opacity: 0.5
          }}>
            <span>Waiting...</span>
          </div>
        )}
      </div>
    </div>
  );
};

export default BombTicker;
