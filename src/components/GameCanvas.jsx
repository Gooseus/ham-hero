import React, { useRef, useState, useEffect, useCallback } from 'react';
import { GameMode } from '../constants/gameStates.js';
import { createBomb, getSpawnSettings, getPartialMatch } from '../utils/bomb.js';
import { playMorseSequence } from '../utils/audio.js';
import {
  drawScanlines,
  drawRadioTower,
  drawBuildings,
  drawGround,
  drawParticles,
  drawBombs,
  drawHUD,
  drawExplodingLetter
} from '../utils/canvasDrawing.js';
import { useAudio } from '../hooks/useAudio.js';
import { useParticles } from '../hooks/useParticles.js';
import { useBuildings } from '../hooks/useBuildings.js';
import Button from './Button.jsx';
import BombTicker from './BombTicker.jsx';
import { containerStyle, canvasStyle, instructionsStyle, buttonStyle, colors } from '../styles/theme.js';
import { DIT_SYMBOL, DAH_SYMBOL } from '../constants/morse.js';

const CANVAS_WIDTH = 400;
const CANVAS_HEIGHT = 550;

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
  
  // Game state
  const [bombs, setBombs] = useState([]);
  const [input, setInput] = useState([]);
  const [isKeyDown, setIsKeyDown] = useState(false);
  const [message, setMessage] = useState('');
  const [explodingLetter, setExplodingLetter] = useState(null);
  const [nextBomb, setNextBomb] = useState(null); // Pre-generated next bomb for ticker preview
  
  // Custom hooks for particles and buildings
  const { particles, spawnSmoke, spawnExplosion, updateParticles } = useParticles();
  const { buildings, damageBuilding, groundY } = useBuildings(CANVAS_WIDTH, CANVAS_HEIGHT);
  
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
    
    // Draw scene layers
    drawScanlines(ctx, width, height);
    drawRadioTower(ctx, width, groundY, isKeyDown);
    drawBuildings(ctx, buildings, groundY);
    drawGround(ctx, width, groundY);
    drawParticles(ctx, particles);
    drawBombs(ctx, bombs, mode);
    drawHUD(ctx, { width, height, score, lives, level, mode, input, isKeyDown, streak, message });
    drawExplodingLetter(ctx, explodingLetter);
  }, [bombs, input, isKeyDown, score, lives, level, mode, message, streak, explodingLetter, particles, buildings, groundY]);
  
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
            // Use pre-generated nextBomb if available, otherwise create new one
            const newBomb = nextBomb || createBomb(mode, level, prev, learningState);
            
            // Generate the next bomb preview for the ticker
            // For learning mode, simulate the next learning state (after this bomb is defused)
            const nextLearningState = {
              ...learningState,
              learningIndex: learningState.learningIndex + 1
            };
            const upcomingBomb = createBomb(mode, level, [...prev, newBomb], nextLearningState);
            setNextBomb(upcomingBomb);
            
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
      updateParticles();
      
      draw();
      gameLoopRef.current = requestAnimationFrame(loop);
    };
    
    gameLoopRef.current = requestAnimationFrame(loop);
    
    return () => {
      if (gameLoopRef.current) {
        cancelAnimationFrame(gameLoopRef.current);
      }
    };
  }, [isPaused, mode, level, settings, learningIndex, learningCompleted, unlockedCharacters, draw, onLoseLife, onResetStreak, onAddBombHistory, spawnExplosion, damageBuilding, updateParticles, groundY]);
  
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
        width={CANVAS_WIDTH}
        height={CANVAS_HEIGHT}
        style={canvasStyle}
        onMouseDown={handleInputStart}
        onMouseUp={handleInputEnd}
        onTouchStart={handleInputStart}
        onTouchEnd={handleInputEnd}
      />
      
      {/* Bomb ticker timeline */}
      <div style={{ width: `${CANVAS_WIDTH}px`, marginTop: '0' }}>
        <BombTicker 
          bombHistory={bombHistory}
          currentBomb={currentBomb}
          nextBomb={nextBomb}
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
