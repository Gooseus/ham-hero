import React, { useRef, useState, useEffect, useCallback } from 'react';
import { GameMode } from '../constants/gameStates.js';
import { createBomb, getSpawnSettings, getPartialMatch } from '../utils/bomb.js';
import { playMorseSequence } from '../utils/audio.js';
import { useAudio } from '../hooks/useAudio.js';
import Button from './Button.jsx';
import BombTicker from './BombTicker.jsx';
import { containerStyle, canvasStyle, instructionsStyle, buttonStyle, colors } from '../styles/theme.js';
import { toDisplayMorse, DIT_SYMBOL, DAH_SYMBOL } from '../constants/morse.js';

const GameCanvas = ({
  mode,
  score,
  lives,
  level,
  streak,
  settings,
  learningIndex,
  learningCompleted,
  unlockedCharacters,
  bombHistory,
  onAddScore,
  onLoseLife,
  onIncrementStreak,
  onResetStreak,
  onGameOver,
  onOpenSettings,
  onAdvanceLearning,
  onAddBombHistory,
  isPaused
}) => {
  const canvasRef = useRef(null);
  const gameLoopRef = useRef(null);
  const keyDownTimeRef = useRef(0);
  const inputTimeoutRef = useRef(null);
  const inputResetTimeoutRef = useRef(null);
  const lastSpawnRef = useRef(Date.now() - 9999);
  const bombsCountRef = useRef(0);
  const lastTapTimeRef = useRef(0);
  const pendingTapRef = useRef(null);
  const streakRef = useRef(streak);
  
  const [bombs, setBombs] = useState([]);
  const [input, setInput] = useState([]);
  const [isKeyDown, setIsKeyDown] = useState(false);
  const [message, setMessage] = useState('');
  const [explodingLetter, setExplodingLetter] = useState(null);
  const [particles, setParticles] = useState([]);
  const [buildings, setBuildings] = useState([]);
  
  // Initialize buildings on mount
  useEffect(() => {
    const canvasWidth = 400;
    const groundY = 450 - 40;
    const newBuildings = [];
    
    for (let x = 0; x < canvasWidth; x += 35) {
      const buildingWidth = 25 + Math.random() * 10;
      const buildingHeight = 40 + Math.random() * 60;
      newBuildings.push({
        id: x,
        x: x,
        width: buildingWidth,
        height: buildingHeight,
        y: groundY - buildingHeight,
        damage: 0, // 0 = intact, 1 = damaged, 2 = destroyed
        fires: [], // Active fire positions
        color: `hsl(${200 + Math.random() * 40}, 20%, ${15 + Math.random() * 10}%)`,
        windowRows: Math.floor(buildingHeight / 15),
        windowCols: Math.floor(buildingWidth / 8),
      });
    }
    setBuildings(newBuildings);
  }, []);
  
  // Spawn smoke particles (for defuse)
  const spawnSmoke = useCallback((x, y, count = 15) => {
    const newParticles = [];
    for (let i = 0; i < count; i++) {
      newParticles.push({
        id: Date.now() + Math.random(),
        type: 'smoke',
        x: x + (Math.random() - 0.5) * 30,
        y: y,
        vx: (Math.random() - 0.5) * 1,
        vy: -1 - Math.random() * 2,
        size: 10 + Math.random() * 15,
        alpha: 0.6 + Math.random() * 0.3,
        life: 1,
        decay: 0.008 + Math.random() * 0.005,
        color: `hsl(120, 50%, ${60 + Math.random() * 20}%)` // Green smoke for defuse
      });
    }
    setParticles(prev => [...prev, ...newParticles]);
  }, []);
  
  // Spawn explosion particles (for impact)
  const spawnExplosion = useCallback((x, y, count = 40) => {
    const newParticles = [];
    
    // Main explosion burst
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.3;
      const speed = 2 + Math.random() * 4;
      newParticles.push({
        id: Date.now() + Math.random(),
        type: 'explosion',
        x: x,
        y: y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 2,
        size: 5 + Math.random() * 10,
        alpha: 1,
        life: 1,
        decay: 0.02 + Math.random() * 0.01,
        color: `hsl(${20 + Math.random() * 30}, 100%, ${50 + Math.random() * 30}%)` // Orange/red
      });
    }
    
    // Debris particles
    for (let i = 0; i < 20; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1 + Math.random() * 3;
      newParticles.push({
        id: Date.now() + Math.random(),
        type: 'debris',
        x: x + (Math.random() - 0.5) * 20,
        y: y,
        vx: Math.cos(angle) * speed,
        vy: -2 - Math.random() * 4,
        size: 2 + Math.random() * 4,
        alpha: 1,
        life: 1,
        decay: 0.015,
        gravity: 0.15,
        color: '#333'
      });
    }
    
    // Shockwave ring
    newParticles.push({
      id: Date.now() + Math.random(),
      type: 'shockwave',
      x: x,
      y: y,
      size: 10,
      maxSize: 80,
      alpha: 0.8,
      life: 1,
      decay: 0.04
    });
    
    setParticles(prev => [...prev, ...newParticles]);
  }, []);
  
  // Damage a building near impact point
  const damageBuilding = useCallback((impactX) => {
    setBuildings(prev => {
      // Find closest building to impact
      let closest = null;
      let closestDist = Infinity;
      
      prev.forEach(b => {
        const dist = Math.abs((b.x + b.width / 2) - impactX);
        if (dist < closestDist && b.damage < 2) {
          closestDist = dist;
          closest = b;
        }
      });
      
      if (!closest) return prev;
      
      return prev.map(b => {
        if (b.id === closest.id) {
          const newDamage = Math.min(b.damage + 1, 2);
          // Add fires when damaged
          const newFires = newDamage > 0 ? [
            ...b.fires,
            { x: Math.random() * b.width, y: Math.random() * b.height * 0.5, size: 8 + Math.random() * 8 }
          ] : b.fires;
          return { ...b, damage: newDamage, fires: newFires };
        }
        return b;
      });
    });
  }, []);
  
  const { initAudio, startInputTone, stopInputTone, playDahTone, cleanup: cleanupAudio } = useAudio(settings);
  
  // Keep streak ref in sync
  useEffect(() => {
    streakRef.current = streak;
  }, [streak]);
  
  // Cleanup on unmount
  useEffect(() => {
    return () => {
      cleanupAudio();
      if (inputTimeoutRef.current) clearTimeout(inputTimeoutRef.current);
      if (pendingTapRef.current) clearTimeout(pendingTapRef.current);
      if (inputResetTimeoutRef.current) clearTimeout(inputResetTimeoutRef.current);
      if (gameLoopRef.current) cancelAnimationFrame(gameLoopRef.current);
    };
  }, [cleanupAudio]);
  
  // Draw the game canvas
  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    const width = canvas.width;
    const height = canvas.height;
    
    // Clear with dark background
    ctx.fillStyle = colors.background;
    ctx.fillRect(0, 0, width, height);
    
    // Draw scanlines for CRT effect
    ctx.strokeStyle = 'rgba(0, 255, 0, 0.03)';
    for (let i = 0; i < height; i += 3) {
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(width, i);
      ctx.stroke();
    }
    
    // Draw buildings (destructible city)
    const groundY = height - 40;
    buildings.forEach(building => {
      const { x, width: bw, height: bh, y: by, damage, fires, color, windowRows, windowCols } = building;
      
      if (damage >= 2) {
        // Destroyed - draw rubble
        ctx.fillStyle = '#1a1a1a';
        ctx.beginPath();
        ctx.moveTo(x, groundY);
        for (let rx = 0; rx < bw; rx += 5) {
          const rubbleHeight = 5 + Math.random() * 10;
          ctx.lineTo(x + rx, groundY - rubbleHeight);
        }
        ctx.lineTo(x + bw, groundY);
        ctx.closePath();
        ctx.fill();
      } else {
        // Draw building
        const buildingColor = damage === 1 ? '#1a1a1a' : color;
        ctx.fillStyle = buildingColor;
        ctx.fillRect(x, by, bw, bh);
        
        // Building outline
        ctx.strokeStyle = damage === 1 ? '#333' : '#2a3a2a';
        ctx.lineWidth = 1;
        ctx.strokeRect(x, by, bw, bh);
        
        // Windows
        const windowSize = 4;
        const windowSpacingX = bw / (windowCols + 1);
        const windowSpacingY = bh / (windowRows + 1);
        
        for (let row = 1; row <= windowRows; row++) {
          for (let col = 1; col <= windowCols; col++) {
            const wx = x + col * windowSpacingX - windowSize / 2;
            const wy = by + row * windowSpacingY - windowSize / 2;
            
            // Some windows lit, some dark
            const isLit = damage === 0 && Math.sin(wx * 0.5 + wy * 0.3) > 0;
            ctx.fillStyle = isLit ? 'rgba(255, 255, 150, 0.6)' : 'rgba(0, 0, 0, 0.5)';
            ctx.fillRect(wx, wy, windowSize, windowSize);
          }
        }
        
        // Damage cracks
        if (damage === 1) {
          ctx.strokeStyle = '#444';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(x + bw * 0.3, by);
          ctx.lineTo(x + bw * 0.4, by + bh * 0.4);
          ctx.lineTo(x + bw * 0.2, by + bh);
          ctx.stroke();
        }
      }
      
      // Draw fires
      fires.forEach((fire, fi) => {
        const fireTime = Date.now() * 0.005 + fi;
        const flicker = Math.sin(fireTime * 3) * 0.3 + 0.7;
        const fireX = x + fire.x;
        const fireY = by + fire.y;
        
        // Fire glow
        const fireGradient = ctx.createRadialGradient(fireX, fireY, 0, fireX, fireY, fire.size * 2);
        fireGradient.addColorStop(0, `rgba(255, 150, 50, ${0.4 * flicker})`);
        fireGradient.addColorStop(1, 'rgba(255, 50, 0, 0)');
        ctx.fillStyle = fireGradient;
        ctx.beginPath();
        ctx.arc(fireX, fireY, fire.size * 2, 0, Math.PI * 2);
        ctx.fill();
        
        // Fire core
        ctx.fillStyle = `rgba(255, ${200 + Math.sin(fireTime * 5) * 55}, 50, ${flicker})`;
        ctx.beginPath();
        ctx.arc(fireX, fireY - Math.sin(fireTime * 2) * 3, fire.size * flicker, 0, Math.PI * 2);
        ctx.fill();
      });
    });
    
    // Draw ground line
    ctx.strokeStyle = colors.primary;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, groundY);
    ctx.lineTo(width, groundY);
    ctx.stroke();
    
    // Draw particles
    particles.forEach(p => {
      if (p.type === 'smoke') {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = p.color.replace(')', `, ${p.alpha * p.life})`).replace('hsl', 'hsla');
        ctx.fill();
      } else if (p.type === 'explosion') {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
        ctx.fillStyle = p.color.replace(')', `, ${p.alpha * p.life})`).replace('hsl', 'hsla');
        ctx.fill();
      } else if (p.type === 'debris') {
        ctx.fillStyle = `rgba(50, 50, 50, ${p.life})`;
        ctx.fillRect(p.x - p.size/2, p.y - p.size/2, p.size, p.size);
      } else if (p.type === 'shockwave') {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(255, 200, 100, ${p.alpha * p.life})`;
        ctx.lineWidth = 3;
        ctx.stroke();
      }
    });
    
    // Helper function to draw a bomb shape (centered at origin for easy rotation)
    const drawBombShape = (ctx, radius, rotation = 0) => {
      ctx.save();
      ctx.rotate(rotation);
      
      // Main bomb body (sphere)
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.fillStyle = colors.dangerDark;
      ctx.fill();
      ctx.strokeStyle = colors.danger;
      ctx.lineWidth = 2;
      ctx.stroke();
      
      // Highlight/shine on bomb (3D effect)
      ctx.beginPath();
      ctx.arc(-radius * 0.3, -radius * 0.3, radius * 0.2, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
      ctx.fill();
      
      // Fuse cap (cylinder at top)
      const capWidth = radius * 0.4;
      const capHeight = radius * 0.25;
      ctx.fillStyle = '#4a4a4a';
      ctx.strokeStyle = '#666';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.rect(-capWidth / 2, -radius - capHeight, capWidth, capHeight);
      ctx.fill();
      ctx.stroke();
      
      // Fuse rope (curvy line)
      ctx.beginPath();
      ctx.moveTo(0, -radius - capHeight);
      ctx.quadraticCurveTo(radius * 0.3, -radius - capHeight - 10, radius * 0.15, -radius - capHeight - 20);
      ctx.quadraticCurveTo(-radius * 0.1, -radius - capHeight - 28, radius * 0.1, -radius - capHeight - 35);
      ctx.strokeStyle = '#8B4513';
      ctx.lineWidth = 3;
      ctx.stroke();
      
      // Fuse spark/flame (animated based on time)
      const sparkTime = Date.now() * 0.01;
      const sparkSize = 4 + Math.sin(sparkTime) * 2;
      const sparkX = radius * 0.1 + Math.sin(sparkTime * 2) * 2;
      const sparkY = -radius - capHeight - 35;
      
      // Outer glow
      const sparkGradient = ctx.createRadialGradient(sparkX, sparkY, 0, sparkX, sparkY, sparkSize * 3);
      sparkGradient.addColorStop(0, 'rgba(255, 200, 50, 0.8)');
      sparkGradient.addColorStop(0.5, 'rgba(255, 100, 0, 0.4)');
      sparkGradient.addColorStop(1, 'rgba(255, 0, 0, 0)');
      ctx.beginPath();
      ctx.arc(sparkX, sparkY, sparkSize * 3, 0, Math.PI * 2);
      ctx.fillStyle = sparkGradient;
      ctx.fill();
      
      // Inner bright spark
      ctx.beginPath();
      ctx.arc(sparkX, sparkY, sparkSize, 0, Math.PI * 2);
      ctx.fillStyle = '#fff';
      ctx.fill();
      
      ctx.restore();
    };
    
    // Draw bombs
    bombs.forEach(bomb => {
      const centerX = bomb.x + bomb.width / 2;
      const centerY = bomb.y + bomb.height / 2;
      const radius = Math.min(bomb.width, bomb.height) / 2;
      const rotation = bomb.rotation || 0;
      
      // Bomb glow (drawn before transform)
      const gradient = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, radius * 1.5);
      gradient.addColorStop(0, 'rgba(255, 100, 0, 0.3)');
      gradient.addColorStop(1, 'rgba(255, 0, 0, 0)');
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(centerX, centerY, radius * 1.5, 0, Math.PI * 2);
      ctx.fill();
      
      // Draw bomb shape (translate to center for rotation)
      ctx.save();
      ctx.translate(centerX, centerY);
      drawBombShape(ctx, radius, rotation);
      ctx.restore();
      
      // Draw morse code on top of bomb (not rotated for readability)
      if (bomb.decoded || mode !== GameMode.CALL_RESPONSE) {
        const elements = toDisplayMorse(bomb.morse.replace(/ /g, '')).split('');
        const fontSize = 38;
        const spacing = 24;
        const totalWidth = elements.length * spacing;
        const startX = centerX - totalWidth / 2 + spacing / 2;
        
        ctx.font = `bold ${fontSize}px "Courier New", monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        
        elements.forEach((el, i) => {
          const isPartialMatch = bomb.partialMatch !== undefined && i < bomb.partialMatch;
          const isCurrentHighlight = i === bomb.currentElement;
          
          // Determine color based on state
          if (isPartialMatch) {
            ctx.fillStyle = colors.highlight;
          } else if (isCurrentHighlight) {
            ctx.fillStyle = colors.warning;
            ctx.shadowBlur = 15;
            ctx.shadowColor = colors.warning;
          } else {
            ctx.fillStyle = colors.primary;
            ctx.shadowBlur = 0;
          }
          
          ctx.fillText(el, startX + i * spacing, centerY);
          ctx.shadowBlur = 0;
        });
      } else {
        // Call/response mode - show "LISTEN" when not decoded
        ctx.fillStyle = colors.warning;
        ctx.font = 'bold 14px "Courier New", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('LISTEN...', centerX, centerY);
      }
    });
    
    // Draw input buffer
    ctx.fillStyle = colors.primary;
    ctx.font = '24px "Courier New", monospace';
    ctx.textAlign = 'left';
    const inputDisplay = toDisplayMorse(input.join(' ')) + (isKeyDown ? '_' : '');
    ctx.fillText('TX: ' + inputDisplay, 20, 30);
    
    // Draw key indicator
    if (isKeyDown) {
      ctx.fillStyle = colors.warning;
      ctx.beginPath();
      ctx.arc(width - 30, 30, 10, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.strokeStyle = colors.primary;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(width - 30, 30, 10, 0, Math.PI * 2);
      ctx.stroke();
    }
    
    // Draw HUD
    ctx.fillStyle = colors.primary;
    ctx.font = '16px "Courier New", monospace';
    ctx.textAlign = 'right';
    ctx.fillText(`SCORE: ${score}`, width - 20, height - 15);
    ctx.textAlign = 'left';
    ctx.fillText(`LIVES: ${'♥'.repeat(lives)}${'♡'.repeat(Math.max(0, 3-lives))}`, 20, height - 15);
    ctx.textAlign = 'center';
    ctx.fillText(`LEVEL ${level} - ${mode.toUpperCase()}`, width/2, height - 15);
    
    // Draw streak
    if (streak >= 3) {
      ctx.fillStyle = colors.warning;
      ctx.fillText(`🔥 ${streak} STREAK!`, width/2, 30);
    }
    
    // Draw message
    if (message) {
      ctx.fillStyle = message.includes('DEFUSED') ? colors.primary : colors.danger;
      ctx.font = 'bold 24px "Courier New", monospace';
      ctx.fillText(message, width/2, height/2);
    }
    
    // Draw exploding letter (Learning mode)
    if (explodingLetter) {
      const elapsed = Date.now() - explodingLetter.id;
      const progress = Math.min(elapsed / 2000, 1);
      const scale = 1 + progress * 2;
      const alpha = 1 - progress;
      const yOffset = -progress * 100;
      
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = colors.warning;
      ctx.font = `bold ${48 * scale}px "Courier New", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.shadowBlur = 20 * scale;
      ctx.shadowColor = colors.warning;
      ctx.fillText(explodingLetter.letter, explodingLetter.x, explodingLetter.y + yOffset);
      ctx.restore();
    }
  }, [bombs, input, isKeyDown, score, lives, level, mode, message, streak, explodingLetter, particles, buildings]);
  
  // Check if input matches a bomb
  const checkInput = useCallback((currentInput) => {
    const inputStr = currentInput.join('');
    if (bombs.length === 0) return false;
    
    // Find closest bomb (highest y = closest to ground)
    const closestBomb = bombs.reduce((closest, current) => 
      current.y > closest.y ? current : closest
    );
    
    // Update partial match on closest bomb
    setBombs(prev => prev.map(bomb => {
      if (bomb.id === closestBomb.id) {
        const bombMorse = bomb.morse.replace(/ /g, '');
        const partialMatch = getPartialMatch(inputStr, bombMorse);
        return { ...bomb, partialMatch };
      }
      return { ...bomb, partialMatch: 0 };
    }));
    
    const bombMorse = closestBomb.morse.replace(/ /g, '');
    
    if (inputStr === bombMorse) {
      // Success! Show letter explosion in Learning mode
      if (mode === GameMode.LEARNING && closestBomb.letter) {
        setExplodingLetter({
          letter: closestBomb.letter,
          x: closestBomb.x + closestBomb.width / 2,
          y: closestBomb.y + closestBomb.height / 2,
          id: Date.now()
        });
        setTimeout(() => setExplodingLetter(null), 2000);
        
        // Advance learning progression
        onAdvanceLearning();
      }
      
      // Add to bomb history
      onAddBombHistory(closestBomb.letter || closestBomb.content, closestBomb.morse, true);
      
      // Spawn smoke effect at bomb location
      spawnSmoke(
        closestBomb.x + closestBomb.width / 2,
        closestBomb.y + closestBomb.height / 2,
        20
      );
      
      // Remove bomb and add score
      setBombs(prev => {
        const filtered = prev.filter(b => b.id !== closestBomb.id);
        bombsCountRef.current = filtered.length;
        return filtered;
      });
      
      const points = Math.floor(100 * (1 + (closestBomb.y < 200 ? 0.5 : 0)));
      onAddScore(points);
      onIncrementStreak();
      
      setMessage('DEFUSED! +' + points);
      setTimeout(() => setMessage(''), settings.messageDisplayTime);
      setInput([]);
      
      setBombs(prev => prev.map(b => ({ ...b, partialMatch: 0 })));
      if (inputResetTimeoutRef.current) {
        clearTimeout(inputResetTimeoutRef.current);
        inputResetTimeoutRef.current = null;
      }
      return true;
    }
    
    // Call/response mode: decode content
    if (mode === GameMode.CALL_RESPONSE && !closestBomb.decoded) {
      if (inputStr === bombMorse) {
        setBombs(prev => 
          prev.map(b => 
            b.id === closestBomb.id ? { ...b, decoded: true, partialMatch: 0 } : b
          )
        );
        setMessage('DECODED!');
        setTimeout(() => setMessage(''), settings.messageDisplayTime);
        setInput([]);
        setBombs(prev => prev.map(b => ({ ...b, partialMatch: 0 })));
        if (inputResetTimeoutRef.current) {
          clearTimeout(inputResetTimeoutRef.current);
          inputResetTimeoutRef.current = null;
        }
        return true;
      }
    }
    
    return false;
  }, [bombs, mode, settings.messageDisplayTime, onAddScore, onIncrementStreak, onAdvanceLearning, onAddBombHistory, spawnSmoke]);
  
  // Handle input start (key down / mouse down)
  const handleInputStart = useCallback((e) => {
    // Don't process input when paused
    if (isPaused) return;
    
    if (e.type === 'keydown') {
      if (e.code !== 'Space') return;
      if (e.repeat) return;
      e.preventDefault();
      e.stopPropagation();
    }
    if (e.type === 'mousedown' || e.type === 'touchstart') {
      e.preventDefault();
      e.stopPropagation();
    }
    
    initAudio();
    const now = Date.now();
    
    // Check for double-tap if enabled
    if (settings.useDoubleTap && now - lastTapTimeRef.current < settings.doubleTapWindow) {
      if (pendingTapRef.current) {
        clearTimeout(pendingTapRef.current);
        pendingTapRef.current = null;
      }
      
      stopInputTone(false);
      playDahTone();
      
      setInput(prev => {
        const newInput = [...prev, '-'];
        const inputStr = newInput.join('');
        setBombs(currentBombs => {
          if (currentBombs.length === 0) return currentBombs;
          const closestBomb = currentBombs.reduce((c, b) => b.y > c.y ? b : c);
          return currentBombs.map(bomb => {
            if (bomb.id === closestBomb.id) {
              const bombMorse = bomb.morse.replace(/ /g, '');
              return { ...bomb, partialMatch: getPartialMatch(inputStr, bombMorse) };
            }
            return { ...bomb, partialMatch: 0 };
          });
        });
        return newInput;
      });
      
      lastTapTimeRef.current = 0;
      return;
    }
    
    keyDownTimeRef.current = now;
    setIsKeyDown(true);
    startInputTone();
  }, [isPaused, initAudio, settings.useDoubleTap, settings.doubleTapWindow, startInputTone, stopInputTone, playDahTone]);
  
  // Handle input end (key up / mouse up)
  const handleInputEnd = useCallback((e) => {
    // Don't process input when paused
    if (isPaused) return;
    
    if (e.type === 'keyup') {
      if (e.code !== 'Space') return;
      e.preventDefault();
      e.stopPropagation();
    }
    if (e.type === 'mouseup' || e.type === 'touchend') {
      e.preventDefault();
      e.stopPropagation();
    }
    
    const now = Date.now();
    const duration = now - keyDownTimeRef.current;
    
    stopInputTone(true);
    
    // Double-tap mode
    if (settings.useDoubleTap) {
      lastTapTimeRef.current = now;
      
      pendingTapRef.current = setTimeout(() => {
        setInput(prev => {
          const newInput = [...prev, '.'];
          const inputStr = newInput.join('');
          setBombs(currentBombs => {
            if (currentBombs.length === 0) return currentBombs;
            const closestBomb = currentBombs.reduce((c, b) => b.y > c.y ? b : c);
            return currentBombs.map(bomb => {
              if (bomb.id === closestBomb.id) {
                const bombMorse = bomb.morse.replace(/ /g, '');
                return { ...bomb, partialMatch: getPartialMatch(inputStr, bombMorse) };
              }
              return { ...bomb, partialMatch: 0 };
            });
          });
          return newInput;
        });
        pendingTapRef.current = null;
      }, settings.doubleTapWindow);
      
      setIsKeyDown(false);
      return;
    }
    
    // Long-press mode: determine dit/dah by duration
    const ditDurationScaled = settings.ditDuration / settings.speed;
    const baseThreshold = ditDurationScaled * 2;
    const ditDahThreshold = baseThreshold / settings.timingTolerance;
    const element = duration < ditDahThreshold ? '.' : '-';
    
    setIsKeyDown(false);
    setInput(prev => {
      const newInput = [...prev, element];
      const inputStr = newInput.join('');
      
      // Update partial match
      setBombs(currentBombs => {
        if (currentBombs.length === 0) return currentBombs;
        const closestBomb = currentBombs.reduce((c, b) => b.y > c.y ? b : c);
        return currentBombs.map(bomb => {
          if (bomb.id === closestBomb.id) {
            const bombMorse = bomb.morse.replace(/ /g, '');
            return { ...bomb, partialMatch: getPartialMatch(inputStr, bombMorse) };
          }
          return { ...bomb, partialMatch: 0 };
        });
      });
      
      // Clear existing timeouts
      if (inputTimeoutRef.current) clearTimeout(inputTimeoutRef.current);
      if (inputResetTimeoutRef.current) clearTimeout(inputResetTimeoutRef.current);
      
      // Check for match after delay
      const charGap = settings.charGap / settings.speed;
      inputTimeoutRef.current = setTimeout(() => {
        checkInput(newInput);
      }, charGap * settings.inputCheckMultiplier);
      
      // Reset on wrong input after timeout
      inputResetTimeoutRef.current = setTimeout(() => {
        setBombs(currentBombs => {
          const inputStr = newInput.join('');
          if (inputStr.length === 0) return currentBombs;
          
          const hasMatch = currentBombs.some(bomb => {
            const bombMorse = bomb.morse.replace(/ /g, '');
            return bombMorse.startsWith(inputStr);
          });
          
          if (!hasMatch) {
            setInput([]);
            setMessage('RESET - Wrong sequence');
            setTimeout(() => setMessage(''), settings.messageDisplayTime);
            return currentBombs.map(b => ({ ...b, partialMatch: 0 }));
          }
          return currentBombs;
        });
      }, settings.inputResetTimeout);
      
      return newInput;
    });
  }, [isPaused, checkInput, settings, stopInputTone]);
  
  // Input event listeners
  useEffect(() => {
    window.addEventListener('keydown', handleInputStart);
    window.addEventListener('keyup', handleInputEnd);
    
    return () => {
      window.removeEventListener('keydown', handleInputStart);
      window.removeEventListener('keyup', handleInputEnd);
    };
  }, [handleInputStart, handleInputEnd]);
  
  // Game loop
  useEffect(() => {
    // Don't run game loop when paused
    if (isPaused) {
      // Still draw so the canvas stays visible
      draw();
      return;
    }
    
    const { spawnInterval, maxBombs } = getSpawnSettings(mode, level, settings);
    
    const learningState = {
      learningIndex,
      learningCompleted,
      unlockedCharacters
    };
    
    const loop = () => {
      const now = Date.now();
      
      // Spawn new bombs
      if (now - lastSpawnRef.current > spawnInterval && bombsCountRef.current < maxBombs) {
        setBombs(prev => {
          if (prev.length < maxBombs) {
            const newBomb = createBomb(mode, level, prev, learningState);
            
            // Play morse code for new bomb with element highlighting
            setTimeout(() => {
              const morseElements = newBomb.morse.replace(/ /g, '').split('');
              let elementIndex = 0;
              
              playMorseSequence(newBomb.morse, (idx) => {
                // Update currentElement for highlighting
                setBombs(current => 
                  current.map(b => 
                    b.id === newBomb.id ? { ...b, currentElement: elementIndex++ } : b
                  )
                );
              }, settings).then(() => {
                // Clear highlight when done
                setBombs(current => 
                  current.map(b => 
                    b.id === newBomb.id ? { ...b, audioPlayed: true, currentElement: -1 } : b
                  )
                );
              });
            }, settings.bombAudioDelay);
            
            bombsCountRef.current = prev.length + 1;
            lastSpawnRef.current = now;
            return [...prev, newBomb];
          }
          return prev;
        });
      }
      
      // Update bomb positions
      setBombs(prev => {
        const canvas = canvasRef.current;
        if (!canvas) return prev;
        
        const groundY = canvas.height - 40;
        let hitBomb = null;
        
        const updated = prev.map(bomb => ({
          ...bomb,
          y: bomb.y + bomb.speed,
          rotation: (bomb.rotation || 0) + (bomb.rotationSpeed || 0)
        })).filter(bomb => {
          if (bomb.y + bomb.height >= groundY) {
            hitBomb = bomb;
            return false;
          }
          return true;
        });
        
        bombsCountRef.current = updated.length;
        
        if (hitBomb) {
          // Spawn explosion at impact point
          const impactX = hitBomb.x + hitBomb.width / 2;
          const impactY = groundY;
          spawnExplosion(impactX, impactY, 50);
          
          // Damage nearby building
          damageBuilding(impactX);
          
          // Add to bomb history as missed
          onAddBombHistory(hitBomb.letter || hitBomb.content, hitBomb.morse, false);
          
          onLoseLife();
          onResetStreak();
          setMessage('IMPACT!');
          setTimeout(() => setMessage(''), settings.messageDisplayTime);
          setInput([]);
        }
        
        return updated;
      });
      
      // Update particles
      setParticles(prev => {
        return prev
          .map(p => {
            if (p.type === 'smoke') {
              return {
                ...p,
                x: p.x + p.vx,
                y: p.y + p.vy,
                size: p.size + 0.3,
                life: p.life - p.decay
              };
            } else if (p.type === 'explosion') {
              return {
                ...p,
                x: p.x + p.vx,
                y: p.y + p.vy,
                vx: p.vx * 0.95,
                vy: p.vy * 0.95,
                life: p.life - p.decay
              };
            } else if (p.type === 'debris') {
              return {
                ...p,
                x: p.x + p.vx,
                y: p.y + p.vy,
                vy: p.vy + (p.gravity || 0.1),
                life: p.life - p.decay
              };
            } else if (p.type === 'shockwave') {
              return {
                ...p,
                size: Math.min(p.size + 4, p.maxSize),
                life: p.life - p.decay
              };
            }
            return p;
          })
          .filter(p => p.life > 0);
      });
      
      draw();
      gameLoopRef.current = requestAnimationFrame(loop);
    };
    
    gameLoopRef.current = requestAnimationFrame(loop);
    
    return () => {
      if (gameLoopRef.current) {
        cancelAnimationFrame(gameLoopRef.current);
      }
    };
  }, [isPaused, mode, level, settings, learningIndex, learningCompleted, unlockedCharacters, draw, onLoseLife, onResetStreak, onAddBombHistory, spawnExplosion, damageBuilding]);
  
  // Check for game over
  useEffect(() => {
    if (lives <= 0) {
      onGameOver();
    }
  }, [lives, onGameOver]);
  
  // Get current bomb for ticker
  const currentBomb = bombs.length > 0 
    ? bombs.reduce((closest, current) => current.y > closest.y ? current : closest)
    : null;
  
  return (
    <div style={{
      ...containerStyle,
      justifyContent: 'flex-start',
      paddingTop: '20px'
    }}>
      <canvas
        ref={canvasRef}
        width={400}
        height={450}
        style={canvasStyle}
        onMouseDown={handleInputStart}
        onMouseUp={handleInputEnd}
        onTouchStart={handleInputStart}
        onTouchEnd={handleInputEnd}
      />
      
      {/* Bomb ticker timeline */}
      <div style={{ width: '400px', marginTop: '0' }}>
        <BombTicker 
          bombHistory={bombHistory}
          currentBomb={currentBomb}
          upcomingQueue={bombs.filter(b => b !== currentBomb)}
        />
      </div>
      
      <div style={instructionsStyle}>
        SPACEBAR or CLICK to transmit | Short = DIT ({DIT_SYMBOL}) | Long = DAH ({DAH_SYMBOL}) | ESC to pause
      </div>
      <Button
        style={{ ...buttonStyle, marginTop: '10px', minWidth: '200px', fontSize: '14px', padding: '10px 20px' }}
        onClick={onOpenSettings}
      >
        Settings
      </Button>
    </div>
  );
};

export default GameCanvas;
