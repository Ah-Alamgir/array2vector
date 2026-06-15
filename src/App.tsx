import React, { useState } from 'react';
import { motion } from 'motion/react';
import { INITIAL_WALLS_DATA, NEON_COLORS, WallArea, GraphConfig, Point } from './types';
import GlowFilter from './components/GlowFilter';
import CoordinateGraph from './components/CoordinateGraph';
import SidebarControls from './components/SidebarControls';
import { 
  Compass, 
  Layers, 
  RotateCcw, 
  Sparkles, 
  Activity, 
  HelpCircle, 
  Github, 
  Share2, 
  TrendingUp,
  Sliders,
  Maximize2
} from 'lucide-react';

// Help format coordinate data on load
const formatInitialData = (): WallArea[] => {
  return INITIAL_WALLS_DATA.map((shape, idx) => ({
    id: `wall-${idx}-${Date.now()}`,
    name: `Zone ${idx + 1}`,
    vertices: shape.map(coords => ({ x: coords[0], y: coords[1] })),
    color: NEON_COLORS[idx % NEON_COLORS.length]
  }));
};

export default function App() {
  // Main states
  const [walls, setWalls] = useState<WallArea[]>(formatInitialData);
  const [activeWallId, setActiveWallId] = useState<string | null>(walls[0]?.id || null);
  
  // Custom HUD adjustments
  const [config, setConfig] = useState<GraphConfig>({
    gridRange: 10,
    showGrid: true,
    showLabels: true,
    glowIntensity: 3,
    colorPalette: 'neon-cyber',
    snapToGrid: true,
    snapResolution: 0.5,
  });

  // Action: update point position on drag or input change
  const handleUpdateVertex = (wallId: string, index: number, point: Point) => {
    setWalls(prev => prev.map(w => {
      if (w.id !== wallId) return w;
      const updatedVertices = [...w.vertices];
      updatedVertices[index] = point;
      return { ...w, vertices: updatedVertices };
    }));
  };

  // Action: remove a point from a shape
  const handleDeleteVertex = (wallId: string, index: number) => {
    setWalls(prev => prev.map(w => {
      if (w.id !== wallId) return w;
      if (w.vertices.length <= 3) return w; // keep valid area
      return {
        ...w,
        vertices: w.vertices.filter((_, idx) => idx !== index)
      };
    }));
  };

  // Action: reset all settings and coordinates
  const handleResetAll = () => {
    setWalls(formatInitialData());
    setActiveWallId(walls[0]?.id || null);
    setConfig({
      gridRange: 10,
      showGrid: true,
      showLabels: true,
      glowIntensity: 3,
      colorPalette: 'neon-cyber',
      snapToGrid: true,
      snapResolution: 0.5,
    });
  };

  // Quick Area math aggregates
  const calculateAggregateArea = (): number => {
    let grandArea = 0;
    walls.forEach(w => {
      if (w.vertices.length < 3) return;
      let sum = 0;
      for (let i = 0; i < w.vertices.length; i++) {
        const cur = w.vertices[i];
        const next = w.vertices[(i + 1) % w.vertices.length];
        sum += cur.x * next.y - next.x * cur.y;
      }
      grandArea += Math.abs(sum * 0.5);
    });
    return Math.round(grandArea * 10) / 10;
  };

  const totalVertices = walls.reduce((acc, curr) => acc + curr.vertices.length, 0);

  return (
    <div className="min-h-screen bg-[#030306] bg-radial-gradient text-zinc-100 font-sans flex flex-col selection:bg-cyan-500 selection:text-black">
      {/* Glow definitions globally registered */}
      <GlowFilter glowIntensity={config.glowIntensity} />

      {/* Futuristic Neon Top Bar */}
      <header className="border-b border-zinc-900/60 bg-[#05050a]/90 backdrop-blur-md sticky top-0 z-30 px-6 py-4">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          
          {/* Logo Brand Tag */}
          <div className="flex items-center gap-3">
            <div className="relative">
              <div className="absolute -inset-1 bg-gradient-to-r from-cyan-500 to-fuchsia-500 rounded-lg blur opacity-30 animate-pulse" />
              <div className="relative bg-[#09090f] border border-zinc-800 rounded-lg p-2 flex items-center justify-center">
                <Compass className="w-5 h-5 text-cyan-400 animate-spin" style={{ animationDuration: '15s' }} />
              </div>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-display text-lg font-bold tracking-wider text-zinc-100 uppercase sm:text-xl">
                  ARRAY2<span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-fuchsia-500">VECTOR</span>
                </h1>
                <span className="h-4 w-px bg-zinc-800" />
                <span className="text-[10px] font-mono tracking-widest text-[#00f0ff] uppercase bg-cyan-950/40 px-2 py-0.5 rounded border border-cyan-900/40 neon-glow-cyan">
                  v2.0
                </span>
              </div>
              <p className="text-[10px] sm:text-xs text-zinc-450 font-mono tracking-wide mt-0.5 leading-none">
                Ultimate Array to Vector Visualization & Neon Grid Engine
              </p>
            </div>
          </div>

          {/* Quick HUD Analytics Widgets */}
          <div className="flex items-center flex-wrap gap-2.5 sm:gap-4 justify-center">
            {/* Total Wall Zones */}
            <div className="flex items-center gap-2 bg-[#08080d] border border-zinc-900 px-3 py-1.5 rounded-lg">
              <Layers className="w-3.5 h-3.5 text-fuchsia-400" />
              <div className="text-left leading-none">
                <span className="block text-[8px] text-zinc-550 font-mono font-bold uppercase">TOTAL ZONES</span>
                <span className="text-xs font-mono font-bold text-zinc-200">{walls.length}</span>
              </div>
            </div>

            {/* Total Vertices */}
            <div className="flex items-center gap-2 bg-[#08080d] border border-zinc-900 px-3 py-1.5 rounded-lg">
              <Activity className="w-3.5 h-3.5 text-cyan-400" />
              <div className="text-left leading-none">
                <span className="block text-[8px] text-zinc-550 font-mono font-bold uppercase">VERTICES</span>
                <span className="text-xs font-mono font-bold text-zinc-200">{totalVertices} Nodes</span>
              </div>
            </div>

            {/* Total Area Volume */}
            <div className="flex items-center gap-2 bg-[#08080d] border border-zinc-900 px-3 py-1.5 rounded-lg">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <div className="text-left leading-none">
                <span className="block text-[8px] text-zinc-550 font-mono font-bold uppercase">GRAND COVERAGE</span>
                <span className="text-xs font-mono font-bold text-zinc-200">{calculateAggregateArea()} u²</span>
              </div>
            </div>

            {/* Reset / Reload Button */}
            <button
              onClick={handleResetAll}
              className="p-2 bg-zinc-900/50 hover:bg-zinc-850 text-zinc-450 hover:text-white rounded-lg border border-zinc-800 hover:border-zinc-750 transition-all cursor-pointer flex items-center justify-center gap-1.5 text-xs font-mono"
              title="Reset configuration metrics"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden md:inline">RESET</span>
            </button>
          </div>

        </div>
      </header>

      {/* Main interactive cockpit dashboard */}
      <main className="flex-grow max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 flex flex-col gap-6">
        
        {/* Intro/About banner summarizing capability with gorgeous glow */}
        <div className="relative rounded-2xl bg-gradient-to-r from-[#0a0f1d] to-[#040407] p-5 sm:p-6 border border-zinc-900 overflow-hidden shadow-xl" style={{ boxShadow: '0 10px 30px rgba(0, 0, 0, 0.4)' }}>
          <div className="absolute top-0 right-0 w-80 h-80 bg-cyan-500/5 rounded-full filter blur-3xl pointer-events-none" />
          <div className="absolute bottom-0 left-20 w-80 h-80 bg-fuchsia-500/5 rounded-full filter blur-3xl pointer-events-none" />
          
          <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="max-w-2xl">
              <h2 className="font-display font-medium text-zinc-200 text-sm sm:text-base tracking-wide flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-ping" />
                ARRAY TO VECTOR VISUALIZATION PLATFORM (ARRAY2VECTOR)
              </h2>
              <p className="text-xs text-zinc-400 font-mono mt-1 leading-relaxed">
                Welcome to array2vector, the premier high-performance engine for real-time array to vector visualization. Convert raw nested coordinate arrays into beautiful interactive vector graphics instantly. Perfect for shaping 2D polygonal areas, floorplans, maps, and geometric grids. Run code edits below to modify any point value!
              </p>
            </div>
            
            <div className="flex gap-2 shrink-0 font-mono mt-2 md:mt-0">
              <span className="text-[10px] text-zinc-500 border border-zinc-800/80 px-2.5 py-1 rounded bg-black/40">
                • SNAP: {config.snapToGrid ? `ACTIVE (${config.snapResolution}u)` : 'DISABLED'}
              </span>
              <span className="text-[10px] text-zinc-500 border border-zinc-800/80 px-2.5 py-1 rounded bg-black/40">
                • SCOPE: ±{config.gridRange}
              </span>
            </div>
          </div>
        </div>

        {/* Binary split Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch flex-grow">
          
          {/* Visualizer Frame Box (9 cols out of 12 on large desktops) */}
          <div className="lg:col-span-7 xl:col-span-8 flex flex-col">
            <div className="flex-grow bg-[#05050a]/40 border border-zinc-900/80 rounded-2xl p-4 sm:p-5 flex flex-col h-full relative">
              
              {/* Grid outline corners to reinforce the retro vibe */}
              <div className="absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-cyan-500/40 rounded-tl" />
              <div className="absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 border-cyan-400/40 rounded-tr" />
              <div className="absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 border-fuchsia-400/40 rounded-bl" />
              <div className="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-fuchsia-500/40 rounded-br" />

              {/* Header inside plot */}
              <div className="flex items-center justify-between pb-3 border-b border-zinc-900/60 mb-4 px-1">
                <div className="flex items-center gap-2">
                  <div className="w-1.5 h-1.5 rounded-full bg-cyan-400 select-none animate-pulse" />
                  <span className="font-display font-medium text-[11px] text-zinc-400 tracking-wider uppercase">
                    ARRAY TO VECTOR GRAPH VISUALIZER
                  </span>
                </div>
                <div className="flex items-center gap-2 text-[10px] font-mono text-zinc-500">
                  <span>SCALE:</span>
                  <span className="text-zinc-300 font-bold bg-zinc-900 px-2 py-0.5 rounded border border-zinc-800">
                     1u = {(500 / (config.gridRange * 2)).toFixed(1)}px
                  </span>
                </div>
              </div>

              {/* The Graph Visual Grid */}
              <div className="flex-grow">
                <CoordinateGraph
                  walls={walls}
                  activeWallId={activeWallId}
                  onSelectWall={setActiveWallId}
                  onUpdateVertex={handleUpdateVertex}
                  onDeleteVertex={handleDeleteVertex}
                  config={config}
                  onConfigChange={setConfig}
                />
              </div>

            </div>
          </div>

          {/* Right Panel / Interactive HUD list & steppers (4/12 columns) */}
          <div className="lg:col-span-5 xl:col-span-4 flex flex-col">
            <SidebarControls
              walls={walls}
              setWalls={setWalls}
              activeWallId={activeWallId}
              onSelectWall={setActiveWallId}
              config={config}
              onConfigChange={setConfig}
            />
          </div>

        </div>

      </main>

      {/* Minimal Footer */}
      <footer className="border-t border-zinc-950 bg-[#020204]/80 py-6 px-6">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 font-mono text-[11px] text-zinc-550">
          <div>
            <span>© 2026 ARRAY2VECTOR • PROFESSIONAL ARRAY TO VECTOR VISUALIZATION SPA</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-[10px] text-zinc-650 tracking-wider">SEO OPTIMIZED GEOMETRIC VECTOR COORDINATES RENDERER</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
