import React from 'react';
import Button from './Button.jsx';
import { titleStyle, buttonStyle, colors } from '../styles/theme.js';

const SettingsMenu = ({ settings, onUpdateSetting, onClose }) => {
  const sliderStyle = { width: '100%' };
  const labelStyle = { display: 'block', marginBottom: '10px', color: colors.primary };
  const hintStyle = { fontSize: '11px', opacity: 0.6, marginTop: '5px' };
  const sectionStyle = { marginBottom: '20px' };
  
  // Handle close with proper event stopping
  const handleClose = (e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    onClose();
  };
  
  return (
    <div 
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.9)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1100, // Higher than pause screen
        overflow: 'auto',
        padding: '20px',
        boxSizing: 'border-box'
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          handleClose(e);
        }
      }}
    >
      <div 
        style={{
          backgroundColor: colors.background,
          border: `3px solid ${colors.primary}`,
          padding: '20px',
          maxWidth: '600px',
          width: '90%',
          maxHeight: '90vh',
          overflowY: 'auto',
          boxShadow: `0 0 30px rgba(0, 255, 0, 0.3)`,
          position: 'relative',
          boxSizing: 'border-box'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '20px',
          position: 'sticky',
          top: 0,
          backgroundColor: colors.background,
          paddingBottom: '10px',
          zIndex: 1
        }}>
          <div style={{ ...titleStyle, fontSize: '28px', margin: 0 }}>SETTINGS</div>
          <button
            onClick={handleClose}
            onMouseDown={(e) => e.stopPropagation()}
            style={{
              background: 'transparent',
              border: `2px solid ${colors.primary}`,
              color: colors.primary,
              fontSize: '24px',
              width: '40px',
              height: '40px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 0,
              lineHeight: 1,
              fontFamily: 'monospace',
              transition: 'all 0.2s ease'
            }}
            onMouseEnter={(e) => {
              e.target.style.backgroundColor = colors.primary;
              e.target.style.color = colors.background;
            }}
            onMouseLeave={(e) => {
              e.target.style.backgroundColor = 'transparent';
              e.target.style.color = colors.primary;
            }}
            aria-label="Close settings"
            type="button"
          >
            ×
          </button>
        </div>
        
        {/* Speed */}
        <div style={sectionStyle}>
          <label style={labelStyle}>
            Speed: {settings.speed.toFixed(1)}x
          </label>
          <input
            type="range"
            min="0.5"
            max="2.0"
            step="0.1"
            value={settings.speed}
            onChange={(e) => onUpdateSetting('speed', parseFloat(e.target.value))}
            style={sliderStyle}
          />
        </div>
        
        {/* Volume */}
        <div style={sectionStyle}>
          <label style={labelStyle}>
            Volume: {Math.round(settings.volume * 100)}%
          </label>
          <input
            type="range"
            min="0"
            max="1"
            step="0.1"
            value={settings.volume}
            onChange={(e) => onUpdateSetting('volume', parseFloat(e.target.value))}
            style={sliderStyle}
          />
        </div>
        
        {/* Timing Tolerance */}
        <div style={sectionStyle}>
          <label style={labelStyle}>
            Timing Tolerance: {settings.timingTolerance.toFixed(1)}x
          </label>
          <input
            type="range"
            min="1.0"
            max="3.0"
            step="0.1"
            value={settings.timingTolerance}
            onChange={(e) => onUpdateSetting('timingTolerance', parseFloat(e.target.value))}
            style={sliderStyle}
          />
          <div style={hintStyle}>Higher = more forgiving timing</div>
        </div>
        
        {/* Dit Duration */}
        <div style={sectionStyle}>
          <label style={labelStyle}>
            Dit Duration: {settings.ditDuration}ms
          </label>
          <input
            type="range"
            min="50"
            max="200"
            step="10"
            value={settings.ditDuration}
            onChange={(e) => onUpdateSetting('ditDuration', parseInt(e.target.value))}
            style={sliderStyle}
          />
        </div>
        
        {/* Dah Duration */}
        <div style={sectionStyle}>
          <label style={labelStyle}>
            Dah Duration: {settings.dahDuration}ms
          </label>
          <input
            type="range"
            min="150"
            max="600"
            step="10"
            value={settings.dahDuration}
            onChange={(e) => onUpdateSetting('dahDuration', parseInt(e.target.value))}
            style={sliderStyle}
          />
        </div>
        
        {/* Element Gap */}
        <div style={sectionStyle}>
          <label style={labelStyle}>
            Element Gap: {settings.elementGap}ms
          </label>
          <input
            type="range"
            min="50"
            max="200"
            step="10"
            value={settings.elementGap}
            onChange={(e) => onUpdateSetting('elementGap', parseInt(e.target.value))}
            style={sliderStyle}
          />
          <div style={hintStyle}>Gap between dits/dahs</div>
        </div>
        
        {/* Character Gap */}
        <div style={sectionStyle}>
          <label style={labelStyle}>
            Character Gap: {settings.charGap}ms
          </label>
          <input
            type="range"
            min="150"
            max="600"
            step="10"
            value={settings.charGap}
            onChange={(e) => onUpdateSetting('charGap', parseInt(e.target.value))}
            style={sliderStyle}
          />
          <div style={hintStyle}>Gap between characters (affects auto-check timing)</div>
        </div>
        
        {/* Double-Tap Mode */}
        <div style={sectionStyle}>
          <label style={{ display: 'flex', alignItems: 'center', color: colors.primary, cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={settings.useDoubleTap}
              onChange={(e) => onUpdateSetting('useDoubleTap', e.target.checked)}
              style={{ marginRight: '10px', width: '20px', height: '20px' }}
            />
            Use Double-Tap for Dash
          </label>
          <div style={{ ...hintStyle, marginLeft: '30px' }}>
            Single tap = dit, double tap = dah (instead of long press)
          </div>
        </div>
        
        {settings.useDoubleTap && (
          <div style={sectionStyle}>
            <label style={labelStyle}>
              Double-Tap Window: {settings.doubleTapWindow}ms
            </label>
            <input
              type="range"
              min="100"
              max="400"
              step="25"
              value={settings.doubleTapWindow}
              onChange={(e) => onUpdateSetting('doubleTapWindow', parseInt(e.target.value))}
              style={sliderStyle}
            />
            <div style={hintStyle}>Max time between taps to count as double-tap</div>
          </div>
        )}
        
        {/* Word Gap */}
        <div style={sectionStyle}>
          <label style={labelStyle}>
            Word Gap: {settings.wordGap}ms
          </label>
          <input
            type="range"
            min="300"
            max="1400"
            step="50"
            value={settings.wordGap}
            onChange={(e) => onUpdateSetting('wordGap', parseInt(e.target.value))}
            style={sliderStyle}
          />
          <div style={hintStyle}>Gap between words in morse sequences</div>
        </div>
        
        {/* Message Display Time */}
        <div style={sectionStyle}>
          <label style={labelStyle}>
            Message Display Time: {settings.messageDisplayTime}ms
          </label>
          <input
            type="range"
            min="500"
            max="3000"
            step="100"
            value={settings.messageDisplayTime}
            onChange={(e) => onUpdateSetting('messageDisplayTime', parseInt(e.target.value))}
            style={sliderStyle}
          />
          <div style={hintStyle}>How long messages like "DEFUSED!" are shown</div>
        </div>
        
        {/* Bomb Audio Delay */}
        <div style={sectionStyle}>
          <label style={labelStyle}>
            Bomb Audio Delay: {settings.bombAudioDelay}ms
          </label>
          <input
            type="range"
            min="0"
            max="1000"
            step="50"
            value={settings.bombAudioDelay}
            onChange={(e) => onUpdateSetting('bombAudioDelay', parseInt(e.target.value))}
            style={sliderStyle}
          />
          <div style={hintStyle}>Delay before bomb morse code plays after spawning</div>
        </div>
        
        {/* Input Check Multiplier */}
        <div style={sectionStyle}>
          <label style={labelStyle}>
            Input Check Multiplier: {settings.inputCheckMultiplier.toFixed(1)}x
          </label>
          <input
            type="range"
            min="1.0"
            max="5.0"
            step="0.1"
            value={settings.inputCheckMultiplier}
            onChange={(e) => onUpdateSetting('inputCheckMultiplier', parseFloat(e.target.value))}
            style={sliderStyle}
          />
          <div style={hintStyle}>How long to wait before checking if input matches</div>
        </div>
        
        {/* Learning Mode Spawn Interval */}
        <div style={sectionStyle}>
          <label style={labelStyle}>
            Learning Mode Spawn Interval: {settings.learningSpawnInterval}ms
          </label>
          <input
            type="range"
            min="2000"
            max="10000"
            step="250"
            value={settings.learningSpawnInterval}
            onChange={(e) => onUpdateSetting('learningSpawnInterval', parseInt(e.target.value))}
            style={sliderStyle}
          />
          <div style={hintStyle}>Base time between bomb spawns in Learning mode</div>
        </div>
        
        {/* Normal Mode Spawn Interval */}
        <div style={sectionStyle}>
          <label style={labelStyle}>
            Normal Mode Spawn Interval: {settings.normalSpawnInterval}ms
          </label>
          <input
            type="range"
            min="1000"
            max="6000"
            step="250"
            value={settings.normalSpawnInterval}
            onChange={(e) => onUpdateSetting('normalSpawnInterval', parseInt(e.target.value))}
            style={sliderStyle}
          />
          <div style={hintStyle}>Base time between bomb spawns in other modes</div>
        </div>
        
        {/* Spawn Interval Reduction */}
        <div style={sectionStyle}>
          <label style={labelStyle}>
            Spawn Interval Reduction: {settings.spawnIntervalReduction}ms
          </label>
          <input
            type="range"
            min="50"
            max="500"
            step="25"
            value={settings.spawnIntervalReduction}
            onChange={(e) => onUpdateSetting('spawnIntervalReduction', parseInt(e.target.value))}
            style={sliderStyle}
          />
          <div style={hintStyle}>How much spawn interval decreases per level</div>
        </div>
        
        {/* Min Spawn Interval */}
        <div style={sectionStyle}>
          <label style={labelStyle}>
            Minimum Spawn Interval: {settings.minSpawnInterval}ms
          </label>
          <input
            type="range"
            min="500"
            max="3000"
            step="100"
            value={settings.minSpawnInterval}
            onChange={(e) => onUpdateSetting('minSpawnInterval', parseInt(e.target.value))}
            style={sliderStyle}
          />
          <div style={hintStyle}>Fastest possible spawn interval (hard limit)</div>
        </div>
        
        {/* Level Up Threshold */}
        <div style={sectionStyle}>
          <label style={labelStyle}>
            Level Up Threshold: {settings.levelUpThreshold} points
          </label>
          <input
            type="range"
            min="250"
            max="2000"
            step="50"
            value={settings.levelUpThreshold}
            onChange={(e) => onUpdateSetting('levelUpThreshold', parseInt(e.target.value))}
            style={sliderStyle}
          />
          <div style={hintStyle}>Points needed per level</div>
        </div>
        
        {/* Input Reset Timeout */}
        <div style={sectionStyle}>
          <label style={labelStyle}>
            Input Reset Timeout: {settings.inputResetTimeout}ms
          </label>
          <input
            type="range"
            min="200"
            max="2000"
            step="50"
            value={settings.inputResetTimeout}
            onChange={(e) => onUpdateSetting('inputResetTimeout', parseInt(e.target.value))}
            style={sliderStyle}
          />
          <div style={hintStyle}>Time before wrong input is automatically reset</div>
        </div>
        
        {/* Audio Enabled */}
        <div style={sectionStyle}>
          <label style={{ display: 'flex', alignItems: 'center', color: colors.primary, cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={settings.audioEnabled}
              onChange={(e) => onUpdateSetting('audioEnabled', e.target.checked)}
              style={{ marginRight: '10px', width: '20px', height: '20px' }}
            />
            Enable Audio
          </label>
        </div>
        
        {/* Footer */}
        <div style={{ marginTop: '20px', fontSize: '12px', opacity: 0.6, textAlign: 'center' }}>
          Press ESC to close
        </div>
        <Button
          style={{ ...buttonStyle, width: '100%', marginTop: '10px' }}
          onClick={handleClose}
        >
          Close Settings
        </Button>
      </div>
    </div>
  );
};

export default SettingsMenu;
