// Shared theme colors and styles
export const colors = {
  primary: '#00ff00',        // Bright green
  primaryDark: '#004400',    // Dark green
  background: '#0a0f0a',     // Near black with green tint
  backgroundLight: '#001a00', // Slightly lighter background
  danger: '#ff3300',         // Red/orange for danger
  dangerDark: '#1a0500',     // Dark red
  warning: '#ffff00',        // Yellow for highlights
  highlight: '#00ffff'       // Cyan for partial match
};

// Common container style
export const containerStyle = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  minHeight: '100vh',
  backgroundColor: colors.background,
  fontFamily: '"Courier New", monospace',
  color: colors.primary,
  padding: '20px',
  boxSizing: 'border-box',
  position: 'relative',
  width: '100%',
  maxWidth: '100vw',
  overflow: 'hidden'
};

// Title style
export const titleStyle = {
  fontSize: '48px',
  fontWeight: 'bold',
  textShadow: `0 0 20px ${colors.primary}, 0 0 40px ${colors.primary}`,
  marginBottom: '10px',
  letterSpacing: '4px'
};

// Subtitle style
export const subtitleStyle = {
  fontSize: '14px',
  opacity: 0.7,
  marginBottom: '40px',
  letterSpacing: '2px'
};

// Button styles
export const buttonStyle = {
  backgroundColor: 'transparent',
  border: `2px solid ${colors.primary}`,
  color: colors.primary,
  padding: '15px 40px',
  fontSize: '18px',
  fontFamily: '"Courier New", monospace',
  cursor: 'pointer',
  transition: 'all 0.2s ease',
  minWidth: '250px',
  textTransform: 'uppercase',
  letterSpacing: '2px'
};

export const buttonHoverStyle = {
  backgroundColor: colors.primary,
  color: colors.background,
  boxShadow: `0 0 20px ${colors.primary}`
};

// Canvas style
export const canvasStyle = {
  border: `3px solid ${colors.primary}`,
  boxShadow: `0 0 30px rgba(0, 255, 0, 0.3), inset 0 0 60px rgba(0, 255, 0, 0.1)`,
  borderRadius: '4px'
};

// Instructions style
export const instructionsStyle = {
  marginTop: '20px',
  fontSize: '12px',
  opacity: 0.6,
  textAlign: 'center',
  maxWidth: '400px',
  lineHeight: '1.6'
};

// Mode description style
export const modeDescStyle = {
  fontSize: '11px',
  opacity: 0.5,
  marginTop: '-10px',
  marginBottom: '10px'
};

// Menu container style
export const menuStyle = {
  display: 'flex',
  flexDirection: 'column',
  gap: '15px',
  alignItems: 'center'
};

// Final score style
export const finalScoreStyle = {
  fontSize: '24px',
  marginBottom: '30px'
};
