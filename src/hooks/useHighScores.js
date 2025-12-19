import { useState, useCallback } from 'react';

const STORAGE_KEY = 'morseHeroHighScores';
const MAX_SCORES = 10;

const loadHighScores = () => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      return JSON.parse(saved);
    }
  } catch (e) {
    console.warn('Failed to load high scores:', e);
  }
  return [];
};

export const useHighScores = () => {
  const [highScores, setHighScores] = useState(loadHighScores);
  
  // Add a new score
  const addScore = useCallback((score, level, mode) => {
    setHighScores(prev => {
      const newScores = [...prev, { score, level, mode, date: Date.now() }]
        .sort((a, b) => b.score - a.score)
        .slice(0, MAX_SCORES);
      
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(newScores));
      } catch (e) {
        console.warn('Failed to save high scores:', e);
      }
      
      return newScores;
    });
  }, []);
  
  // Check if a score would be a new high score
  const isNewHighScore = useCallback((score) => {
    if (highScores.length === 0) return score > 0;
    return score >= highScores[0]?.score;
  }, [highScores]);
  
  // Get top N scores
  const getTopScores = useCallback((n = 5) => {
    return highScores.slice(0, n);
  }, [highScores]);
  
  // Clear all high scores
  const clearScores = useCallback(() => {
    setHighScores([]);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (e) {
      console.warn('Failed to clear high scores:', e);
    }
  }, []);
  
  return {
    highScores,
    addScore,
    isNewHighScore,
    getTopScores,
    clearScores
  };
};

export default useHighScores;
