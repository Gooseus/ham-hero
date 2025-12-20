import { useState, useEffect, useCallback } from 'react';

/**
 * Hook to manage destructible city buildings
 */
export const useBuildings = (canvasWidth = 400, canvasHeight = 450) => {
  const [buildings, setBuildings] = useState([]);
  
  const groundY = canvasHeight - 40;
  
  // Initialize buildings on mount
  useEffect(() => {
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
  }, [canvasWidth, groundY]);
  
  /**
   * Damage a building near the impact point
   */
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
          // Add multiple fires when damaged (more fires = more damage)
          const fireCount = newDamage === 1 ? 3 : 5;
          const newFires = [];
          for (let i = 0; i < fireCount; i++) {
            newFires.push({
              x: Math.random() * b.width,
              y: Math.random() * b.height * 0.6,
              size: 6 + Math.random() * 10,
              intensity: 0.7 + Math.random() * 0.3,
              speed: 0.5 + Math.random() * 0.5
            });
          }
          return { 
            ...b, 
            damage: newDamage, 
            fires: [...b.fires, ...newFires],
            smokeOffset: Math.random() * 100 // For varied smoke animation
          };
        }
        return b;
      });
    });
  }, []);
  
  /**
   * Reset all buildings to initial state
   */
  const resetBuildings = useCallback(() => {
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
        damage: 0,
        fires: [],
        color: `hsl(${200 + Math.random() * 40}, 20%, ${15 + Math.random() * 10}%)`,
        windowRows: Math.floor(buildingHeight / 15),
        windowCols: Math.floor(buildingWidth / 8),
      });
    }
    setBuildings(newBuildings);
  }, [canvasWidth, groundY]);
  
  /**
   * Get total damage level (for game state)
   */
  const getTotalDamage = useCallback(() => {
    return buildings.reduce((total, b) => total + b.damage, 0);
  }, [buildings]);
  
  return {
    buildings,
    damageBuilding,
    resetBuildings,
    getTotalDamage,
    groundY
  };
};

export default useBuildings;
