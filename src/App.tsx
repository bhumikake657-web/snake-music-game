/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, Pause, SkipForward, SkipBack, Volume2, Trophy, Music, Gamepad2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// --- Constants ---
const GRID_SIZE = 20;
const INITIAL_SNAKE = [{ x: 10, y: 10 }, { x: 10, y: 11 }, { x: 10, y: 12 }];
const INITIAL_DIRECTION = { x: 0, y: -1 };
const BASE_SPEED = 70; // Even faster base speed
const SPEED_INCREMENT = 3; // Faster acceleration

const DUMMY_TRACKS = [
  {
    id: 1,
    title: "Neon Nights",
    artist: "SynthWave AI",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3",
    cover: "https://picsum.photos/seed/neon1/200/200"
  },
  {
    id: 2,
    title: "Cyber Pulse",
    artist: "Digital Dreams",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3",
    cover: "https://picsum.photos/seed/neon2/200/200"
  },
  {
    id: 3,
    title: "Retro Future",
    artist: "Vapor Echo",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3",
    cover: "https://picsum.photos/seed/neon3/200/200"
  }
];

// --- Components ---

export default function App() {
  // Game State
  const [snake, setSnake] = useState(INITIAL_SNAKE);
  const [food, setFood] = useState({ x: 5, y: 5 });
  const [direction, setDirection] = useState(INITIAL_DIRECTION);
  const [isGameOver, setIsGameOver] = useState(false);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [isPaused, setIsPaused] = useState(true);
  
  // Music State
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);

  // --- Music Logic ---
  const currentTrack = DUMMY_TRACKS[currentTrackIndex];

  const togglePlay = () => {
    if (isPlaying) {
      audioRef.current?.pause();
    } else {
      audioRef.current?.play();
    }
    setIsPlaying(!isPlaying);
  };

  const skipTrack = (dir: 'next' | 'prev') => {
    let nextIndex = dir === 'next' ? currentTrackIndex + 1 : currentTrackIndex - 1;
    if (nextIndex >= DUMMY_TRACKS.length) nextIndex = 0;
    if (nextIndex < 0) nextIndex = DUMMY_TRACKS.length - 1;
    setCurrentTrackIndex(nextIndex);
    setIsPlaying(true);
  };

  useEffect(() => {
    if (isPlaying) {
      audioRef.current?.play();
    }
  }, [currentTrackIndex, isPlaying]);

  // --- Snake Game Logic ---
  const generateFood = useCallback(() => {
    let newFood;
    while (true) {
      newFood = {
        x: Math.floor(Math.random() * GRID_SIZE),
        y: Math.floor(Math.random() * GRID_SIZE)
      };
      // Check if food is on snake
      const onSnake = snake.some(segment => segment.x === newFood.x && segment.y === newFood.y);
      if (!onSnake) break;
    }
    setFood(newFood);
  }, [snake]);

  const resetGame = () => {
    setSnake(INITIAL_SNAKE);
    setDirection(INITIAL_DIRECTION);
    setScore(0);
    setIsGameOver(false);
    setIsPaused(false);
    generateFood();
  };

  const moveSnake = useCallback(() => {
    if (isPaused || isGameOver) return;

    setSnake(prevSnake => {
      const head = prevSnake[0];
      const newHead = {
        x: (head.x + direction.x + GRID_SIZE) % GRID_SIZE,
        y: (head.y + direction.y + GRID_SIZE) % GRID_SIZE
      };

      // Check collision with self
      if (prevSnake.some(segment => segment.x === newHead.x && segment.y === newHead.y)) {
        setIsGameOver(true);
        if (score > highScore) setHighScore(score);
        return prevSnake;
      }

      const newSnake = [newHead, ...prevSnake];

      // Check food collision
      if (newHead.x === food.x && newHead.y === food.y) {
        setScore(s => s + 10);
        generateFood();
      } else {
        newSnake.pop();
      }

      return newSnake;
    });
  }, [direction, food, isGameOver, isPaused, score, highScore, generateFood]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      switch (e.key) {
        case 'ArrowUp': if (direction.y === 0) setDirection({ x: 0, y: -1 }); break;
        case 'ArrowDown': if (direction.y === 0) setDirection({ x: 0, y: 1 }); break;
        case 'ArrowLeft': if (direction.x === 0) setDirection({ x: -1, y: 0 }); break;
        case 'ArrowRight': if (direction.x === 0) setDirection({ x: 1, y: 0 }); break;
        case ' ': setIsPaused(p => !p); break;
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [direction]);

  useEffect(() => {
    const speed = Math.max(50, BASE_SPEED - (Math.floor(score / 50) * SPEED_INCREMENT));
    const interval = setInterval(moveSnake, speed);
    return () => clearInterval(interval);
  }, [moveSnake, score]);

  // Draw Game
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const cellSize = canvas.width / GRID_SIZE;

    // Clear with very low opacity for a long, persistent glowing trail
    ctx.fillStyle = 'rgba(10, 10, 10, 0.1)'; 
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Grid lines (subtle)
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.03)';
    ctx.lineWidth = 0.5;
    for (let i = 0; i <= GRID_SIZE; i++) {
      ctx.beginPath();
      ctx.moveTo(i * cellSize, 0);
      ctx.lineTo(i * cellSize, canvas.height);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i * cellSize);
      ctx.lineTo(canvas.width, i * cellSize);
      ctx.stroke();
    }

    // Food
    ctx.fillStyle = '#ff00ff';
    ctx.shadowBlur = 20;
    ctx.shadowColor = '#ff00ff';
    ctx.beginPath();
    ctx.arc(food.x * cellSize + cellSize / 2, food.y * cellSize + cellSize / 2, cellSize / 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    // Snake
    snake.forEach((segment, index) => {
      const gradient = ctx.createRadialGradient(
        segment.x * cellSize + cellSize / 2,
        segment.y * cellSize + cellSize / 2,
        0,
        segment.x * cellSize + cellSize / 2,
        segment.y * cellSize + cellSize / 2,
        cellSize / 2
      );
      
      if (index === 0) {
        gradient.addColorStop(0, '#00f3ff');
        gradient.addColorStop(1, '#00a3aa');
        ctx.shadowBlur = 35; // More intense head glow
        ctx.shadowColor = '#00f3ff';
      } else {
        const opacity = Math.max(0.3, 1 - (index / snake.length));
        gradient.addColorStop(0, `rgba(0, 243, 255, ${opacity})`);
        gradient.addColorStop(1, `rgba(0, 163, 170, ${opacity})`);
        ctx.shadowBlur = 20 * opacity; // Stronger body glow
        ctx.shadowColor = '#00f3ff';
      }
      
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.roundRect(segment.x * cellSize + 1, segment.y * cellSize + 1, cellSize - 2, cellSize - 2, 4);
      ctx.fill();
      ctx.shadowBlur = 0;
    });
  }, [snake, food]);

  return (
    <div className="min-h-screen bg-black flex flex-col items-center justify-center p-4 font-sans selection:bg-neon-magenta selection:text-white">
      {/* Background Glow */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-neon-cyan/10 blur-[120px] rounded-full" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-neon-magenta/10 blur-[120px] rounded-full" />
      </div>

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="z-10 w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-8 crt-flicker"
      >
        {/* Header / Stats */}
        <div className="lg:col-span-12 flex flex-col md:flex-row items-center justify-between mb-4 gap-4 bg-white/5 p-6 rounded-2xl border border-white/10 backdrop-blur-xl neon-glow-cyan-lg">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-neon-cyan/20 rounded-xl border border-neon-cyan/50 shadow-[0_0_15px_rgba(0,243,255,0.3)]">
              <Gamepad2 className="text-neon-cyan w-10 h-10 neon-glow-cyan animate-neon-pulse" />
            </div>
            <div>
              <h1 
                className="text-4xl md:text-6xl font-black tracking-tighter neon-text-cyan italic uppercase font-digital glitch"
                data-text="Neon Rhythm Snake"
              >
                Neon Rhythm Snake
              </h1>
              <div className="h-1 w-full bg-gradient-to-r from-neon-cyan via-neon-magenta to-transparent rounded-full mt-1" />
            </div>
          </div>
          
          <div className="flex gap-10">
            <div className="flex flex-col items-end">
              <span className="text-xs uppercase tracking-[0.4em] text-white/40 font-bold font-digital">Score</span>
              <span className="text-5xl font-digital text-neon-magenta neon-text-magenta tracking-widest">
                {score.toString().padStart(4, '0')}
              </span>
            </div>
            <div className="flex flex-col items-end">
              <span className="text-xs uppercase tracking-[0.4em] text-white/40 font-bold font-digital">High Score</span>
              <span className="text-5xl font-digital text-neon-cyan neon-text-cyan tracking-widest">
                {highScore.toString().padStart(4, '0')}
              </span>
            </div>
          </div>
        </div>

        {/* Game Window */}
        <div className="lg:col-span-8 relative group">
          <div className="absolute -inset-2 bg-gradient-to-r from-neon-cyan via-neon-purple to-neon-magenta rounded-2xl blur-xl opacity-20 group-hover:opacity-40 transition duration-1000 animate-pulse"></div>
          <div className="relative bg-black rounded-2xl overflow-hidden border-2 border-white/10 shadow-[0_0_50px_rgba(0,0,0,0.5)] scanlines">
            <canvas 
              ref={canvasRef}
              width={600}
              height={600}
              className="w-full aspect-square block"
            />
            
            <AnimatePresence>
              {(isPaused || isGameOver) && (
                <motion.div 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 bg-black/80 backdrop-blur-sm flex flex-col items-center justify-center p-8 text-center"
                >
                  {isGameOver ? (
                    <>
                      <Trophy className="w-20 h-20 text-neon-magenta mb-6 animate-bounce neon-glow-magenta" />
                      <h2 
                        className="text-6xl font-black text-white mb-4 uppercase italic tracking-tighter font-digital glitch"
                        data-text="Game Over"
                      >
                        Game Over
                      </h2>
                      <p className="text-white/60 mb-8 font-digital text-xl tracking-widest">Final Score: {score}</p>
                      <button 
                        onClick={resetGame}
                        className="px-10 py-4 bg-neon-cyan text-black font-black rounded-full hover:scale-105 transition-transform active:scale-95 neon-glow-cyan font-digital tracking-widest"
                      >
                        RESTART SYSTEM
                      </button>
                    </>
                  ) : (
                    <>
                      <h2 
                        className="text-6xl font-black text-white mb-8 uppercase italic tracking-tighter animate-pulse font-digital glitch"
                        data-text="Paused"
                      >
                        Paused
                      </h2>
                      <button 
                        onClick={() => setIsPaused(false)}
                        className="px-10 py-4 bg-neon-magenta text-white font-black rounded-full hover:scale-105 transition-transform active:scale-95 neon-glow-magenta font-digital tracking-widest"
                      >
                        RESUME GAME
                      </button>
                      <p className="mt-8 text-white/40 text-sm uppercase tracking-[0.4em] font-digital">Press Space to Resume</p>
                    </>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          
          <div className="mt-4 flex justify-between items-center text-[10px] text-white/30 uppercase tracking-[0.2em] font-bold">
            <span>Use Arrow Keys to Move</span>
            <span>Space to Pause</span>
          </div>
        </div>

        {/* Music Player Sidebar */}
        <div className="lg:col-span-4 flex flex-col gap-6">
          <div className="bg-white/5 border border-white/10 rounded-2xl p-6 backdrop-blur-xl relative overflow-hidden group neon-glow-magenta-lg neon-card">
            <div className="absolute top-0 right-0 p-4 opacity-40">
              <Music className="w-12 h-12 text-neon-magenta neon-glow-magenta animate-neon-pulse" />
            </div>
            
            <div className="relative z-10">
              <div className="aspect-square w-full rounded-xl overflow-hidden mb-6 neon-border-magenta relative group-hover:scale-[1.05] transition-transform duration-500 shadow-[0_0_30px_rgba(255,0,255,0.2)]">
                <img 
                  src={currentTrack.cover} 
                  alt={currentTrack.title} 
                  className={`w-full h-full object-cover transition-transform duration-[10s] linear infinite ${isPlaying ? 'scale-110' : 'scale-100'}`}
                  referrerPolicy="no-referrer"
                />
                {isPlaying && (
                  <div className="absolute bottom-4 right-4 flex gap-1.5 items-end h-10">
                    {[1,2,3,4,5].map(i => (
                      <motion.div 
                        key={i}
                        animate={{ height: [10, 30, 15, 35, 10] }}
                        transition={{ repeat: Infinity, duration: 0.4 + i * 0.12 }}
                        className="w-1.5 bg-neon-magenta rounded-full shadow-[0_0_12px_#ff00ff]"
                      />
                    ))}
                  </div>
                )}
              </div>

              <div className="mb-6">
                <h3 className="text-2xl font-black text-white truncate font-digital tracking-tight">{currentTrack.title}</h3>
                <p className="text-neon-magenta text-sm font-digital uppercase tracking-widest opacity-80">{currentTrack.artist}</p>
              </div>

              <div className="flex items-center justify-between gap-4">
                <button 
                  onClick={() => skipTrack('prev')}
                  className="p-4 text-white/40 hover:text-neon-cyan transition-all hover:scale-110"
                >
                  <SkipBack fill="currentColor" className="neon-glow-cyan w-6 h-6" />
                </button>
                
                <button 
                  onClick={togglePlay}
                  className="w-20 h-20 bg-white text-black rounded-full flex items-center justify-center hover:scale-110 transition-transform active:scale-95 shadow-[0_0_40px_rgba(255,255,255,0.4)]"
                >
                  {isPlaying ? <Pause fill="black" size={40} /> : <Play fill="black" size={40} className="ml-1" />}
                </button>

                <button 
                  onClick={() => skipTrack('next')}
                  className="p-4 text-white/40 hover:text-neon-magenta transition-all hover:scale-110"
                >
                  <SkipForward fill="currentColor" className="neon-glow-magenta w-6 h-6" />
                </button>
              </div>

              <div className="mt-8 pt-6 border-t border-white/10">
                <div className="flex items-center gap-4 text-white/40">
                  <Volume2 size={20} className="text-neon-cyan neon-glow-cyan" />
                  <div className="flex-1 h-2 bg-white/5 rounded-full overflow-hidden border border-white/10">
                    <div className="h-full bg-gradient-to-r from-neon-cyan to-neon-purple w-2/3 shadow-[0_0_15px_#00f3ff]" />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Playlist Preview */}
          <div className="bg-white/5 border border-white/10 rounded-2xl p-6 flex-1 backdrop-blur-xl neon-card">
            <h4 className="text-xs uppercase tracking-[0.4em] text-white/40 mb-6 font-black font-digital px-2">System Playlist</h4>
            <div className="space-y-3">
              {DUMMY_TRACKS.map((track, idx) => (
                <button 
                  key={track.id}
                  onClick={() => {
                    setCurrentTrackIndex(idx);
                    setIsPlaying(true);
                  }}
                  className={`w-full flex items-center gap-4 p-3 rounded-xl transition-all ${idx === currentTrackIndex ? 'bg-neon-cyan/20 border border-neon-cyan/40 shadow-[0_0_15px_rgba(0,243,255,0.1)]' : 'hover:bg-white/5 border border-transparent'}`}
                >
                  <div className="relative">
                    <img src={track.cover} className="w-12 h-12 rounded-lg object-cover" referrerPolicy="no-referrer" />
                    {idx === currentTrackIndex && isPlaying && (
                      <div className="absolute inset-0 bg-neon-cyan/20 animate-pulse rounded-lg" />
                    )}
                  </div>
                  <div className="text-left flex-1 min-w-0">
                    <p className={`text-sm font-black truncate font-digital ${idx === currentTrackIndex ? 'text-neon-cyan' : 'text-white'}`}>{track.title}</p>
                    <p className="text-[10px] text-white/40 truncate uppercase tracking-widest font-bold">{track.artist}</p>
                  </div>
                  {idx === currentTrackIndex && isPlaying && (
                    <div className="w-2.5 h-2.5 rounded-full bg-neon-cyan animate-neon-pulse shadow-[0_0_10px_#00f3ff]" />
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>
      </motion.div>

      {/* Audio Element */}
      <audio 
        ref={audioRef}
        src={currentTrack.url}
        onEnded={() => skipTrack('next')}
      />

      {/* Footer Branding */}
      <footer className="mt-12 text-white/20 text-[10px] uppercase tracking-[0.3em] font-black italic">
        Powered by Neon Rhythm Engine v1.0
      </footer>
    </div>
  );
}
