import React from 'react';
import { colors } from '../styles/theme.js';
import { toDisplayMorse } from '../constants/morse.js';

const BombTicker = ({ bombHistory, currentBomb, upcomingQueue = [] }) => {
  const tickerStyle = {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '10px 15px',
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    borderTop: `2px solid ${colors.primary}`,
    overflowX: 'auto',
    minHeight: '60px',
    width: '100%',
    boxSizing: 'border-box'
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
  
  // Show last 5 history items
  const recentHistory = bombHistory.slice(-5);
  
  return (
    <div style={tickerStyle}>
      {/* Past bombs */}
      {recentHistory.map((item, idx) => (
        <div
          key={`history-${idx}`}
          style={{
            ...itemStyle,
            backgroundColor: item.defused 
              ? 'rgba(0, 255, 0, 0.15)' 
              : 'rgba(255, 0, 0, 0.15)',
            border: `1px solid ${item.defused ? colors.primary : colors.danger}`,
            opacity: 0.7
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
      
      {/* Divider between past and current */}
      {recentHistory.length > 0 && (currentBomb || upcomingQueue.length > 0) && (
        <div style={dividerStyle} />
      )}
      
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
      
      {/* Divider between current and upcoming */}
      {currentBomb && upcomingQueue.length > 0 && (
        <div style={dividerStyle} />
      )}
      
      {/* Upcoming queue (dimmed) */}
      {upcomingQueue.slice(0, 3).map((item, idx) => (
        <div
          key={`upcoming-${idx}`}
          style={{
            ...itemStyle,
            backgroundColor: 'rgba(0, 255, 255, 0.1)',
            border: `1px dashed ${colors.highlight}`,
            opacity: 0.5 - (idx * 0.1)
          }}
        >
          <span style={{
            ...letterStyle,
            color: colors.highlight
          }}>
            {item.letter || '?'}
          </span>
          <span style={{
            ...morseStyle,
            color: colors.highlight
          }}>
            {toDisplayMorse(item.morse)}
          </span>
          <span style={{
            fontSize: '8px',
            marginTop: '2px',
            color: colors.highlight
          }}>
            NEXT
          </span>
        </div>
      ))}
      
      {/* Empty state */}
      {recentHistory.length === 0 && !currentBomb && upcomingQueue.length === 0 && (
        <div style={{
          ...itemStyle,
          color: colors.primary,
          opacity: 0.5,
          width: '100%',
          textAlign: 'center'
        }}>
          <span>Waiting for bombs...</span>
        </div>
      )}
    </div>
  );
};

export default BombTicker;
