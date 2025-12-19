import React, { useState } from 'react';
import { buttonStyle, buttonHoverStyle } from '../styles/theme.js';

const Button = ({ 
  children, 
  onClick, 
  style = {}, 
  hoverStyle = {},
  ariaLabel,
  ...props 
}) => {
  const [isHovered, setIsHovered] = useState(false);
  
  const combinedStyle = {
    ...buttonStyle,
    ...style,
    ...(isHovered ? { ...buttonHoverStyle, ...hoverStyle } : {})
  };
  
  return (
    <button
      style={combinedStyle}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onClick={onClick}
      aria-label={ariaLabel || (typeof children === 'string' ? children : undefined)}
      {...props}
    >
      {children}
    </button>
  );
};

export default Button;
