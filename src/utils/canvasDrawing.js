// Pure canvas drawing functions - no state, just rendering
import { colors } from '../styles/theme.js';
import { toDisplayMorse } from '../constants/morse.js';
import { GameMode } from '../constants/gameStates.js';

/**
 * Draw CRT scanline effect
 */
export const drawScanlines = (ctx, width, height) => {
  ctx.strokeStyle = 'rgba(0, 255, 0, 0.03)';
  for (let i = 0; i < height; i += 3) {
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(width, i);
    ctx.stroke();
  }
};

// Track transmission state for radio wave animation
let lastTransmitTime = 0;
let waveSpawnTimes = [];

/**
 * Draw a radio tower in the center behind buildings
 */
export const drawRadioTower = (ctx, width, groundY, isTransmitting = false) => {
  const centerX = width / 2;
  const towerHeight = 250;
  const baseWidth = 60;
  const topWidth = 10;
  const towerTop = groundY - towerHeight;
  
  // Tower color scheme
  const towerColor = '#2a3a2a';
  const towerHighlight = '#3a4a3a';
  const warningLightColor = '#ff3030';
  const transmitLightColor = '#00ff88';
  
  ctx.save();
  
  const now = Date.now();
  
  // Spawn new waves when transmission starts or continues
  if (isTransmitting) {
    // Spawn a wave immediately on first press, then every 150ms while held
    if (now - lastTransmitTime > 150) {
      waveSpawnTimes.push(now);
      lastTransmitTime = now;
    }
  }
  
  // Clean up old waves (older than 600ms)
  waveSpawnTimes = waveSpawnTimes.filter(t => now - t < 600);
  
  // Antenna dimensions - taller mast with transmission light at top
  const mainMastHeight = 25;
  const transmitPoleHeight = 20; // Extra height for transmission light
  const mainMastTop = towerTop - mainMastHeight;
  const transmitLightY = mainMastTop - transmitPoleHeight;
  
  // Draw radio waves (draw first so they appear behind tower)
  // Waves persist briefly after key release so DITs are visible
  if (waveSpawnTimes.length > 0) {
    const maxRadius = 100;
    const waveDuration = 500;
    
    waveSpawnTimes.forEach(spawnTime => {
      const age = now - spawnTime;
      const progress = Math.min(age / waveDuration, 1);
      const radius = 8 + progress * maxRadius; // Start at radius 8 so it's visible immediately
      const alpha = (1 - progress) * 0.7;
      
      if (alpha > 0.05) {
        ctx.strokeStyle = `rgba(0, 255, 136, ${alpha})`;
        ctx.lineWidth = Math.max(1, 2.5 - progress * 2);
        ctx.beginPath();
        ctx.arc(centerX, transmitLightY, radius, Math.PI * 1.1, Math.PI * 1.9, true);
        ctx.stroke();
      }
    });
  }
  
  // Draw main tower structure (tapered lattice)
  ctx.strokeStyle = towerColor;
  ctx.lineWidth = 2;
  
  // Left and right edges (tapered)
  const leftBase = centerX - baseWidth / 2;
  const rightBase = centerX + baseWidth / 2;
  const leftTop = centerX - topWidth / 2;
  const rightTop = centerX + topWidth / 2;
  
  // Main vertical edges
  ctx.beginPath();
  ctx.moveTo(leftBase, groundY);
  ctx.lineTo(leftTop, towerTop);
  ctx.stroke();
  
  ctx.beginPath();
  ctx.moveTo(rightBase, groundY);
  ctx.lineTo(rightTop, towerTop);
  ctx.stroke();
  
  // Cross bracing (X pattern lattice)
  const segments = 8;
  for (let i = 0; i < segments; i++) {
    const t1 = i / segments;
    const t2 = (i + 1) / segments;
    
    // Interpolate width at each level
    const left1 = leftBase + (leftTop - leftBase) * t1;
    const right1 = rightBase + (rightTop - rightBase) * t1;
    const left2 = leftBase + (leftTop - leftBase) * t2;
    const right2 = rightBase + (rightTop - rightBase) * t2;
    
    const y1 = groundY - towerHeight * t1;
    const y2 = groundY - towerHeight * t2;
    
    // Horizontal bar at each level
    ctx.beginPath();
    ctx.moveTo(left1, y1);
    ctx.lineTo(right1, y1);
    ctx.stroke();
    
    // X bracing
    ctx.strokeStyle = towerHighlight;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(left1, y1);
    ctx.lineTo(right2, y2);
    ctx.stroke();
    
    ctx.beginPath();
    ctx.moveTo(right1, y1);
    ctx.lineTo(left2, y2);
    ctx.stroke();
    
    ctx.strokeStyle = towerColor;
    ctx.lineWidth = 2;
  }
  
  // Top horizontal bar
  ctx.beginPath();
  ctx.moveTo(leftTop, towerTop);
  ctx.lineTo(rightTop, towerTop);
  ctx.stroke();
  
  // Main antenna mast (shorter, holds warning light)
  ctx.strokeStyle = towerColor;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(centerX, towerTop);
  ctx.lineTo(centerX, mainMastTop);
  ctx.stroke();
  
  // Small cross-arms on main mast
  ctx.lineWidth = 2;
  const armY = towerTop - mainMastHeight * 0.4;
  ctx.beginPath();
  ctx.moveTo(centerX - 8, armY);
  ctx.lineTo(centerX + 8, armY);
  ctx.stroke();
  
  // Transmission pole (thinner, extends higher)
  ctx.strokeStyle = isTransmitting ? '#4a5a4a' : towerColor;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(centerX, mainMastTop);
  ctx.lineTo(centerX, transmitLightY);
  ctx.stroke();
  
  // Small cross-arms near transmission light
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(centerX - 5, transmitLightY + 6);
  ctx.lineTo(centerX + 5, transmitLightY + 6);
  ctx.stroke();
  
  // Blinking red warning light (aviation light - on main mast top)
  const time = now * 0.003;
  const warningLightOn = Math.sin(time) > 0.3;
  const warningLightY = mainMastTop;
  
  if (warningLightOn) {
    // Glow effect for warning light
    const glowGradient = ctx.createRadialGradient(
      centerX, warningLightY, 0,
      centerX, warningLightY, 12
    );
    glowGradient.addColorStop(0, 'rgba(255, 50, 50, 0.6)');
    glowGradient.addColorStop(0.5, 'rgba(255, 0, 0, 0.2)');
    glowGradient.addColorStop(1, 'rgba(255, 0, 0, 0)');
    ctx.fillStyle = glowGradient;
    ctx.beginPath();
    ctx.arc(centerX, warningLightY, 12, 0, Math.PI * 2);
    ctx.fill();
  }
  
  // Warning light bulb
  ctx.fillStyle = warningLightOn ? warningLightColor : '#661010';
  ctx.beginPath();
  ctx.arc(centerX, warningLightY, 3, 0, Math.PI * 2);
  ctx.fill();
  
  // Transmission light at very top (green, only when transmitting)
  if (isTransmitting) {
    // Strong glow effect for transmission
    const txGlow = ctx.createRadialGradient(
      centerX, transmitLightY, 0,
      centerX, transmitLightY, 25
    );
    txGlow.addColorStop(0, 'rgba(0, 255, 136, 0.9)');
    txGlow.addColorStop(0.3, 'rgba(0, 255, 100, 0.5)');
    txGlow.addColorStop(0.6, 'rgba(0, 200, 80, 0.2)');
    txGlow.addColorStop(1, 'rgba(0, 150, 50, 0)');
    ctx.fillStyle = txGlow;
    ctx.beginPath();
    ctx.arc(centerX, transmitLightY, 25, 0, Math.PI * 2);
    ctx.fill();
    
    // Transmission light bulb (bright)
    ctx.fillStyle = transmitLightColor;
    ctx.shadowBlur = 10;
    ctx.shadowColor = transmitLightColor;
    ctx.beginPath();
    ctx.arc(centerX, transmitLightY, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  } else {
    // Transmission light off (dim)
    ctx.fillStyle = '#103322';
    ctx.beginPath();
    ctx.arc(centerX, transmitLightY, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  
  ctx.restore();
};

/**
 * Draw a single building
 */
const drawBuilding = (ctx, building, groundY) => {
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
  
  // Draw smoke rising from building
  if (fires.length > 0) {
    const smokeTime = Date.now() * 0.001 + (building.smokeOffset || 0);
    const smokeCount = Math.min(fires.length * 2, 8);
    
    for (let i = 0; i < smokeCount; i++) {
      const smokePhase = (smokeTime * 0.5 + i * 0.7) % 3;
      const smokeY = by - smokePhase * 30;
      const smokeX = x + bw * 0.3 + Math.sin(smokeTime + i) * 10 + (i % 3) * bw * 0.2;
      const smokeSize = 8 + smokePhase * 5;
      const smokeAlpha = Math.max(0, 0.3 - smokePhase * 0.1);
      
      ctx.beginPath();
      ctx.arc(smokeX, smokeY, smokeSize, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(80, 80, 80, ${smokeAlpha})`;
      ctx.fill();
    }
  }
  
  // Draw fires with enhanced effects
  fires.forEach((fire, fi) => {
    const intensity = fire.intensity || 1;
    const speed = fire.speed || 1;
    const fireTime = Date.now() * 0.005 * speed + fi * 1.7;
    const flicker = Math.sin(fireTime * 3) * 0.3 + 0.7;
    const fireX = x + fire.x;
    const fireY = by + fire.y;
    
    // Outer fire glow (large, dim)
    const outerGlow = ctx.createRadialGradient(fireX, fireY - 5, 0, fireX, fireY - 5, fire.size * 3);
    outerGlow.addColorStop(0, `rgba(255, 100, 0, ${0.2 * flicker * intensity})`);
    outerGlow.addColorStop(0.5, `rgba(255, 50, 0, ${0.1 * flicker * intensity})`);
    outerGlow.addColorStop(1, 'rgba(255, 0, 0, 0)');
    ctx.fillStyle = outerGlow;
    ctx.beginPath();
    ctx.arc(fireX, fireY - 5, fire.size * 3, 0, Math.PI * 2);
    ctx.fill();
    
    // Main fire body
    const fireGradient = ctx.createRadialGradient(fireX, fireY, 0, fireX, fireY - 8, fire.size * 1.5);
    fireGradient.addColorStop(0, `rgba(255, 255, 200, ${0.9 * intensity})`);
    fireGradient.addColorStop(0.3, `rgba(255, 200, 50, ${0.8 * flicker * intensity})`);
    fireGradient.addColorStop(0.6, `rgba(255, 100, 0, ${0.6 * flicker * intensity})`);
    fireGradient.addColorStop(1, 'rgba(255, 50, 0, 0)');
    ctx.fillStyle = fireGradient;
    ctx.beginPath();
    ctx.arc(fireX, fireY - Math.sin(fireTime * 2) * 4, fire.size * 1.5 * flicker, 0, Math.PI * 2);
    ctx.fill();
    
    // Fire core (bright white/yellow center)
    ctx.fillStyle = `rgba(255, 255, ${150 + Math.sin(fireTime * 7) * 50}, ${flicker * intensity})`;
    ctx.beginPath();
    ctx.arc(fireX, fireY - Math.sin(fireTime * 2) * 2, fire.size * 0.4 * flicker, 0, Math.PI * 2);
    ctx.fill();
    
    // Sparks/embers rising
    for (let s = 0; s < 3; s++) {
      const sparkPhase = (fireTime * 2 + s * 1.3) % 2;
      const sparkY = fireY - sparkPhase * 25;
      const sparkX = fireX + Math.sin(fireTime * 3 + s * 2) * 8;
      const sparkAlpha = Math.max(0, 1 - sparkPhase);
      const sparkSize = 1 + Math.random();
      
      ctx.fillStyle = `rgba(255, ${150 + Math.random() * 100}, 0, ${sparkAlpha * intensity})`;
      ctx.beginPath();
      ctx.arc(sparkX, sparkY, sparkSize, 0, Math.PI * 2);
      ctx.fill();
    }
  });
};

/**
 * Draw all buildings
 */
export const drawBuildings = (ctx, buildings, groundY) => {
  buildings.forEach(building => drawBuilding(ctx, building, groundY));
};

/**
 * Draw ground line
 */
export const drawGround = (ctx, width, groundY) => {
  ctx.strokeStyle = colors.primary;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, groundY);
  ctx.lineTo(width, groundY);
  ctx.stroke();
};

/**
 * Draw a single particle
 */
export const drawParticle = (ctx, p) => {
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
};

/**
 * Draw all particles
 */
export const drawParticles = (ctx, particles) => {
  particles.forEach(p => drawParticle(ctx, p));
};

/**
 * Draw bomb shape (centered at origin for easy rotation)
 */
export const drawBombShape = (ctx, radius, rotation = 0) => {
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

/**
 * Draw a single bomb with morse code
 */
export const drawBomb = (ctx, bomb, mode) => {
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
    const fontSize = 28;
    const spacing = 18;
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
};

/**
 * Draw all bombs
 */
export const drawBombs = (ctx, bombs, mode) => {
  bombs.forEach(bomb => drawBomb(ctx, bomb, mode));
};

/**
 * Draw HUD (score, lives, level, input)
 */
export const drawHUD = (ctx, { width, height, score, lives, level, mode, input, isKeyDown, streak, message }) => {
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
};

/**
 * Draw exploding letter animation (Learning mode)
 */
export const drawExplodingLetter = (ctx, explodingLetter) => {
  if (!explodingLetter) return;
  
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
};
