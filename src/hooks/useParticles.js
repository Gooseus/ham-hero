import { useState, useCallback } from 'react';

/**
 * Hook to manage particle effects (smoke, explosions, debris)
 */
export const useParticles = () => {
  const [particles, setParticles] = useState([]);
  
  /**
   * Spawn smoke particles (for defuse effect)
   */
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
  
  /**
   * Spawn explosion particles (for impact effect)
   */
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
  
  /**
   * Update all particles (call each frame)
   */
  const updateParticles = useCallback(() => {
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
  }, []);
  
  /**
   * Clear all particles
   */
  const clearParticles = useCallback(() => {
    setParticles([]);
  }, []);
  
  return {
    particles,
    spawnSmoke,
    spawnExplosion,
    updateParticles,
    clearParticles
  };
};

export default useParticles;
