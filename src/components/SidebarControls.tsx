import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Point, WallArea, GraphConfig, NEON_COLORS, INITIAL_WALLS_DATA } from '../types';
import {
  Copy,
  Plus,
  Trash2,
  Maximize2,
  RefreshCw,
  Sliders,
  Settings,
  Grid,
  FileCode,
  Square,
  ChevronsUpDown,
  Sparkles,
  Info,
  Check,
  Compass
} from 'lucide-react';

interface SidebarControlsProps {
  walls: WallArea[];
  setWalls: React.Dispatch<React.SetStateAction<WallArea[]>>;
  activeWallId: string | null;
  onSelectWall: (id: string | null) => void;
  config: GraphConfig;
  onConfigChange: (config: GraphConfig) => void;
}

export default function SidebarControls({
  walls,
  setWalls,
  activeWallId,
  onSelectWall,
  config,
  onConfigChange,
}: SidebarControlsProps) {
  const [activeTab, setActiveTab] = useState<'inspector' | 'code' | 'config'>('inspector');
  const [rawCodeInput, setRawCodeInput] = useState('');
  const [codeError, setCodeError] = useState<string | null>(null);
  const [copySuccess, setCopySuccess] = useState(false);
  const [presetLabel, setPresetLabel] = useState<string>('Standard Preset');

  // Sync state walls with raw code display
  useEffect(() => {
    // Generate exact representation requested
    const formattedArray = walls.map(w => 
      w.vertices.map(v => [v.x, v.y])
    );
    const codeString = `wall_areas = ${JSON.stringify(formattedArray, null, 4)}`;
    setRawCodeInput(codeString);
  }, [walls]);

  // Handle parsing of user pasted raw JavaScript/JSON
  const handleApplyRawCode = () => {
    try {
      setCodeError(null);
      // Clean string to isolate array
      let cleaned = rawCodeInput.trim();
      
      // If code includes variable declaration like "const wall_areas =" or "wall_areas =", extract after the equals sign
      if (cleaned.includes('=')) {
        cleaned = cleaned.substring(cleaned.indexOf('=') + 1).trim();
      }

      // Strip single-line comments
      cleaned = cleaned.replace(/\/\/.*$/gm, '');

      // Strip multi-line comments
      cleaned = cleaned.replace(/\/\*[\s\S]*?\*\//g, '');

      // Clean trailing semicolons at the end
      if (cleaned.endsWith(';')) {
        cleaned = cleaned.slice(0, -1).trim();
      }

      // Recursively remove nested trailing commas inside arrays and objects to make it valid JSON
      let previousCleaned;
      do {
        previousCleaned = cleaned;
        cleaned = cleaned.replace(/,\s*([\]\}])/g, '$1');
      } while (cleaned !== previousCleaned);

      cleaned = cleaned.trim();
      
      if (!cleaned) {
        throw new Error("Text area is empty. Please paste coordinate arrays.");
      }

      // Try parsing representation
      const parsed = JSON.parse(cleaned);
      if (!Array.isArray(parsed)) {
        throw new Error("Input must be a valid array of shapes. E.g. [ [ [2,9], [-2,9] ] ]");
      }

      const newWalls: WallArea[] = parsed.map((shape: any, wallIdx: number) => {
        if (!Array.isArray(shape)) {
          throw new Error(`Shape at index ${wallIdx} is not a valid coordinate list.`);
        }
        
        const vertices: Point[] = shape.map((pt: any, ptIdx: number) => {
          if (!Array.isArray(pt) || pt.length < 2) {
            throw new Error(`Point at index ${ptIdx} in shape ${wallIdx} must have [X, Y] values.`);
          }
          return {
            x: Number(pt[0]),
            y: Number(pt[1])
          };
        });

        return {
          id: `wall-${wallIdx}-${Date.now()}`,
          name: `Zone ${wallIdx + 1}`,
          vertices,
          color: NEON_COLORS[wallIdx % NEON_COLORS.length]
        };
      });

      // Smart scaling: auto-scale coordinates graph viewing range if points exceed default ±10 or are very tiny
      let maxAbsCoordinate = 5;
      newWalls.forEach(w => {
        w.vertices.forEach(v => {
          maxAbsCoordinate = Math.max(maxAbsCoordinate, Math.abs(v.x), Math.abs(v.y));
        });
      });

      let targetRange = config.gridRange;
      if (maxAbsCoordinate > config.gridRange) {
        targetRange = Math.min(120, Math.ceil(maxAbsCoordinate + 5));
      } else if (maxAbsCoordinate < config.gridRange / 2 && config.gridRange > 10) {
        targetRange = Math.max(10, Math.ceil(maxAbsCoordinate + 2));
      }

      onConfigChange({
        ...config,
        gridRange: targetRange
      });

      setWalls(newWalls);
      onSelectWall(newWalls[0]?.id || null);
      setPresetLabel('Custom Paste');
    } catch (err: any) {
      setCodeError(err.message || 'Parsing error. Ensure coordinate structures are valid arrays.');
    }
  };

  // Copy coordinates code helper
  const handleCopyCode = () => {
    navigator.clipboard.writeText(rawCodeInput);
    setCopySuccess(true);
    setTimeout(() => setCopySuccess(false), 2000);
  };

  // Preset Selectors
  const loadPreset = (name: string, data: number[][][]) => {
    const formatted = data.map((shape, idx) => ({
      id: `wall-${idx}-${Date.now()}`,
      name: `Zone ${idx + 1}`,
      vertices: shape.map(pt => ({ x: pt[0], y: pt[1] })),
      color: NEON_COLORS[idx % NEON_COLORS.length]
    }));
    setWalls(formatted);
    onSelectWall(formatted[0]?.id || null);
    setPresetLabel(name);
  };

  // Preset: Octagonal core star
  const loadStarPreset = () => {
    const data = [
      [[3, 3], [0, 8], [-3, 3]], // North Spike
      [[3, -3], [8, 0], [3, 3]], // East Spike
      [[-3, -3], [0, -8], [3, -3]], // South Spike
      [[-3, 3], [-8, 0], [-3, -3]], // West Spike
      [[1.5, 1.5], [-1.5, 1.5], [-1.5, -1.5], [1.5, -1.5]] // Inner Core
    ];
    loadPreset('Radial Star Core', data);
  };

  // Preset: Neon Maze
  const loadMazePreset = () => {
    const data = [
      [[-6, -6], [-6, -2], [-8, -2], [-8, -6]],
      [[6, 6], [6, 2], [8, 2], [8, 6]],
      [[-4, 4], [4, 4], [4, 6], [-4, 6]],
      [[-4, -4], [4, -4], [4, -6], [-4, -6]],
      [[-2, 1.5], [2, 1.5], [2, -1.5], [-2, -1.5]]
    ];
    loadPreset('Grid Fortress', data);
  };

  // Preset: Symmetrical Diamond
  const loadDiamondPreset = () => {
    const data = [
      [[0, 6], [4, 2], [0, -2], [-4, 2]],
      [[0, 10], [8, 2], [6, 0], [0, 6]],
      [[0, -10], [-8, -2], [-6, 0], [0, -6]]
    ];
    loadPreset('Luminous Diamond', data);
  };

  // Add a brand new Wall Zone
  const handleAddNewWall = () => {
    const nextIndex = walls.length;
    const color = NEON_COLORS[nextIndex % NEON_COLORS.length];
    
    // Create a new simple square centered around a vacant zone
    const spawnDistance = 5;
    const newWall: WallArea = {
      id: `wall-added-${Date.now()}`,
      name: `Zone ${nextIndex + 1}`,
      vertices: [
        { x: spawnDistance / 2, y: spawnDistance / 2 },
        { x: -spawnDistance / 2, y: spawnDistance / 2 },
        { x: -spawnDistance / 2, y: -spawnDistance / 2 },
        { x: spawnDistance / 2, y: -spawnDistance / 2 }
      ],
      color: color
    };

    setWalls([...walls, newWall]);
    onSelectWall(newWall.id);
  };

  // Delete a specific Wall Zone
  const handleDeleteWall = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const filtered = walls.filter(w => w.id !== id);
    setWalls(filtered);
    if (activeWallId === id) {
      onSelectWall(filtered[0]?.id || null);
    }
  };

  // Vertex operations within a wall
  const handleUpdateVertexCoord = (wallId: string, ptIndex: number, field: 'x' | 'y', value: number) => {
    setWalls(prev => prev.map(w => {
      if (w.id !== wallId) return w;
      const updatedVertices = [...w.vertices];
      updatedVertices[ptIndex] = {
        ...updatedVertices[ptIndex],
        [field]: value
      };
      return { ...w, vertices: updatedVertices };
    }));
  };

  const handleAddVertexToWall = (wallId: string) => {
    setWalls(prev => prev.map(w => {
      if (w.id !== wallId) return w;
      if (w.vertices.length === 0) {
        return { ...w, vertices: [{ x: 0, y: 0 }] };
      }
      
      // Calculate a sensible offset near the last point
      const lastPt = w.vertices[w.vertices.length - 1];
      const secondLastPt = w.vertices[w.vertices.length - 2] || { x: lastPt.x - 1, y: lastPt.y - 1 };
      
      // Vector projection to loop cleanly
      const dx = lastPt.x - secondLastPt.x;
      const dy = lastPt.y - secondLastPt.y;

      const newPoint: Point = {
        x: Math.round((lastPt.x + (dx || 1)) * 10) / 10,
        y: Math.round((lastPt.y + (dy || 1)) * 10) / 10
      };

      return {
        ...w,
        vertices: [...w.vertices, newPoint]
      };
    }));
  };

  const handleDeleteVertexFromWall = (wallId: string, vertexIndex: number) => {
    setWalls(prev => prev.map(w => {
      if (w.id !== wallId) return w;
      if (w.vertices.length <= 3) return w; // maintain valid geometric shapes
      const updated = w.vertices.filter((_, idx) => idx !== vertexIndex);
      return { ...w, vertices: updated };
    }));
  };

  const activeWall = walls.find(w => w.id === activeWallId);

  return (
    <div id="controls-outer" className="flex flex-col h-full bg-[#08080f] rounded-2xl border border-zinc-900 overflow-hidden shadow-2xl">
      {/* Sidebar custom branding tab & presets panel */}
      <div className="p-4 bg-[#0c0c16]/80 border-b border-zinc-950 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-pulse shadow-[0_0_10px_rgba(6,182,212,0.8)]" />
            <h1 className="font-display text-sm font-bold tracking-wider text-zinc-100 uppercase">
              GRID TERMINAL
            </h1>
          </div>
          <span className="text-[10px] font-mono text-zinc-500 bg-zinc-900/60 px-2 py-0.5 rounded border border-zinc-800">
            PRESETS: {presetLabel}
          </span>
        </div>

        {/* Quick Presets Loader */}
        <div className="grid grid-cols-4 gap-1.5 pt-1">
          <button
            onClick={() => loadPreset('Standard Setup', INITIAL_WALLS_DATA)}
            className="text-[10px] py-1 px-1 text-center rounded border border-zinc-800 bg-zinc-900/40 text-zinc-300 hover:text-cyan-400 hover:bg-cyan-950/20 hover:border-cyan-500/30 transition-all font-mono"
            title="Load initial coordinates"
          >
            ORIGINAL
          </button>
          <button
            onClick={loadStarPreset}
            className="text-[10px] py-1 px-1 text-center rounded border border-zinc-800 bg-zinc-900/40 text-zinc-300 hover:text-fuchsia-400 hover:bg-fuchsia-950/20 hover:border-fuchsia-500/30 transition-all font-mono"
            title="Load Radial Star preset"
          >
            STAR
          </button>
          <button
            onClick={loadMazePreset}
            className="text-[10px] py-1 px-1 text-center rounded border border-zinc-800 bg-zinc-900/40 text-zinc-300 hover:text-emerald-400 hover:bg-emerald-950/20 hover:border-emerald-500/30 transition-all font-mono"
            title="Load Maze alignment"
          >
            FORTRESS
          </button>
          <button
            onClick={loadDiamondPreset}
            className="text-[10px] py-1 px-1 text-center rounded border border-zinc-800 bg-zinc-900/40 text-zinc-300 hover:text-amber-400 hover:bg-amber-950/20 hover:border-amber-500/30 transition-all font-mono"
            title="Load Diamond Symmetry"
          >
            DIAMOND
          </button>
        </div>
      </div>

      {/* Primary Sub-Tabs */}
      <div className="flex bg-[#050508] border-b border-zinc-900 text-xs font-mono">
        <button
          onClick={() => setActiveTab('inspector')}
          className={`flex-1 py-3 text-center border-b-2 transition-all ${
            activeTab === 'inspector'
              ? 'text-cyan-400 border-cyan-500 bg-cyan-950/5 font-semibold'
              : 'text-zinc-500 border-transparent hover:text-zinc-300 hover:bg-zinc-900/20'
          }`}
        >
          <div className="flex items-center justify-center gap-1.5">
            <Sliders className="w-3.5 h-3.5" />
            <span>SHAPES</span>
          </div>
        </button>
        <button
          onClick={() => setActiveTab('code')}
          className={`flex-1 py-3 text-center border-b-2 transition-all ${
            activeTab === 'code'
              ? 'text-fuchsia-400 border-fuchsia-500 bg-fuchsia-950/5 font-semibold'
              : 'text-zinc-500 border-transparent hover:text-zinc-300 hover:bg-zinc-900/20'
          }`}
        >
          <div className="flex items-center justify-center gap-1.5">
            <FileCode className="w-3.5 h-3.5" />
            <span>CODE MATRIX</span>
          </div>
        </button>
        <button
          onClick={() => setActiveTab('config')}
          className={`flex-1 py-3 text-center border-b-2 transition-all ${
            activeTab === 'config'
              ? 'text-amber-400 border-amber-500 bg-amber-950/5 font-semibold'
              : 'text-zinc-500 border-transparent hover:text-zinc-300 hover:bg-zinc-900/20'
          }`}
        >
          <div className="flex items-center justify-center gap-1.5">
            <Settings className="w-3.5 h-3.5" />
            <span>RENDER CONFIG</span>
          </div>
        </button>
      </div>

      {/* Tabs panels */}
      <div className="flex-grow overflow-y-auto p-4 flex flex-col gap-4">
        {/* TAB 1: SHAPES INSPECTOR */}
        {activeTab === 'inspector' && (
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-zinc-500 font-mono tracking-wider">
                ACTIVE WALLS ({walls.length})
              </span>
              <button
                onClick={handleAddNewWall}
                className="flex items-center gap-1 text-[10px] font-mono text-cyan-400 hover:text-cyan-300 bg-cyan-950/40 hover:bg-cyan-900/40 px-2 py-1 rounded border border-cyan-850 transition-all pointer-events-auto"
              >
                <Plus className="w-3 h-3" />
                <span>ADD ZONE</span>
              </button>
            </div>

            {/* List of shapes */}
            {walls.length === 0 ? (
              <div className="text-center py-8 text-zinc-650 border border-dashed border-zinc-900 rounded-xl font-mono text-xs">
                No active target areas. Click ADD ZONE above to instantiate coords.
              </div>
            ) : (
              <div className="flex flex-col gap-2.5">
                {walls.map((wall, wallIdx) => {
                  const isSelected = activeWallId === wall.id;
                  return (
                    <div
                      key={wall.id}
                      onClick={() => onSelectWall(wall.id)}
                      className={`group relative rounded-xl border p-3.5 transition-all duration-150 cursor-pointer ${
                        isSelected
                          ? 'bg-[#0a0715] border-fuchsia-900/80 shadow-[0_0_15px_rgba(255,0,127,0.05)]'
                          : 'bg-[#040408] border-zinc-900 hover:border-zinc-850 hover:bg-zinc-900/10'
                      }`}
                    >
                      {/* Shape Summary Grid */}
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <span
                            className="w-2.5 h-2.5 rounded-sm"
                            style={{
                              backgroundColor: wall.color,
                              boxShadow: `0 0 8px ${wall.color}`,
                            }}
                          />
                          <input
                            type="text"
                            value={wall.name}
                            onClick={(e) => e.stopPropagation()}
                            onChange={(e) => {
                              const updatedName = e.target.value;
                              setWalls(prev => prev.map(w => w.id === wall.id ? { ...w, name: updatedName } : w));
                            }}
                            className="bg-transparent font-display font-bold text-xs text-zinc-200 outline-none w-24 border-b border-transparent focus:border-zinc-700 pb-0.5 focus:text-white"
                          />
                        </div>

                        <div className="flex items-center gap-1.5 opacity-60 group-hover:opacity-100 transition-opacity">
                          <span className="text-[9px] font-mono text-zinc-500 bg-zinc-900/80 px-1.5 py-0.5 rounded uppercase">
                            {wall.vertices.length} PTS
                          </span>
                          <button
                            onClick={(e) => handleDeleteWall(wall.id, e)}
                            className="p-1 rounded text-zinc-600 hover:text-red-400 hover:bg-red-950/20 transition-all"
                            title="Delete wall shape"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Expandable coordinate inputs under focused shape */}
                      {isSelected && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          className="overflow-hidden mt-3 pt-3 border-t border-zinc-900"
                        >
                          {/* List of Coordinate Vertices */}
                          <div className="flex flex-col gap-2">
                            {wall.vertices.map((pt, ptIdx) => (
                              <div
                                key={`${wall.id}-pt-${ptIdx}`}
                                className="grid grid-cols-12 items-center gap-2 text-xs font-mono"
                              >
                                {/* Vector Point Marker label */}
                                <span className="col-span-2 text-[10px] text-zinc-650 font-bold uppercase">
                                  P{ptIdx + 1}
                                </span>

                                {/* X Coordinate Custom Stepper Input */}
                                <div className="col-span-4 flex items-center bg-black/60 rounded border border-zinc-800 focus-within:border-cyan-800 overflow-hidden">
                                  <span className="pl-1.5 pr-1 text-[9px] text-cyan-500">X:</span>
                                  <input
                                    type="number"
                                    step={config.snapResolution}
                                    value={pt.x}
                                    onClick={(e) => e.stopPropagation()}
                                    onChange={(e) =>
                                      handleUpdateVertexCoord(
                                        wall.id,
                                        ptIdx,
                                        'x',
                                        Number(e.target.value)
                                      )
                                    }
                                    className="w-full bg-transparent text-white font-mono text-xs p-1 outline-none font-semibold text-center [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                                  />
                                </div>

                                {/* Y Coordinate Custom Stepper Input */}
                                <div className="col-span-4 flex items-center bg-black/60 rounded border border-zinc-800 focus-within:border-fuchsia-800 overflow-hidden">
                                  <span className="pl-1.5 pr-1 text-[9px] text-fuchsia-500">Y:</span>
                                  <input
                                    type="number"
                                    step={config.snapResolution}
                                    value={pt.y}
                                    onClick={(e) => e.stopPropagation()}
                                    onChange={(e) =>
                                      handleUpdateVertexCoord(
                                        wall.id,
                                        ptIdx,
                                        'y',
                                        Number(e.target.value)
                                      )
                                    }
                                    className="w-full bg-transparent text-white font-mono text-xs p-1 outline-none font-semibold text-center [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                                  />
                                </div>

                                {/* Remove Vertex Button */}
                                <div className="col-span-2 flex justify-end">
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleDeleteVertexFromWall(wall.id, ptIdx);
                                    }}
                                    disabled={wall.vertices.length <= 3}
                                    className={`p-1.5 rounded transition-all ${
                                      wall.vertices.length <= 3
                                        ? 'text-zinc-800 cursor-not-allowed'
                                        : 'text-zinc-650 hover:text-rose-400 hover:bg-rose-950/20'
                                    }`}
                                    title={
                                      wall.vertices.length <= 3
                                        ? "Need at least 3 vertices to sustain geometric area."
                                        : "Remove this coordinate point"
                                    }
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>

                          {/* Shape Footer - Add points */}
                          <div className="flex gap-2 mt-3 pt-3 border-t border-zinc-950">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleAddVertexToWall(wall.id);
                              }}
                              className="w-full py-1.5 rounded border border-dashed border-zinc-800 hover:border-zinc-700 bg-zinc-900/20 hover:bg-zinc-900/60 transition-all font-mono text-[10px] text-zinc-400 hover:text-white flex items-center justify-center gap-1"
                            >
                              <Plus className="w-3.5 h-3.5 text-cyan-400" />
                              <span>APPEND COORDINATE POINT</span>
                            </button>
                          </div>
                        </motion.div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: CODE MATRIX RAW EDITOR */}
        {activeTab === 'code' && (
          <div className="flex flex-col gap-3.5 h-full">
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-zinc-500 font-mono tracking-wider flex items-center gap-1">
                <Info className="w-3 h-3 text-cyan-500" />
                INPUT OR EXTRACT RAW CODES
              </span>
              <button
                onClick={handleCopyCode}
                className={`flex items-center gap-1 text-[10px] font-mono px-2 py-1 rounded transition-all ${
                  copySuccess
                    ? 'bg-emerald-950 text-emerald-400 border border-emerald-500/20'
                    : 'bg-zinc-900 text-zinc-300 border border-zinc-800 hover:border-zinc-700'
                }`}
              >
                {copySuccess ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copySuccess ? 'COPIED!' : 'COPY ARRAY'}</span>
              </button>
            </div>

            <div className="relative flex-grow flex flex-col">
              {/* Virtual Code Editor */}
              <div className="absolute inset-0 flex flex-col">
                <textarea
                  value={rawCodeInput}
                  onChange={(e) => setRawCodeInput(e.target.value)}
                  placeholder={`wall_areas = [\n  [[2, 9], [-2, 9], [-2, 5], [2, 5]]\n]`}
                  className="w-full flex-grow bg-[#040407] border border-zinc-900 rounded-xl p-4 font-mono text-xs text-emerald-400 outline-none focus:border-emerald-800 focus:shadow-[0_0_15px_rgba(16,185,129,0.02)] resize-none"
                  style={{ minHeight: '260px' }}
                />
              </div>
            </div>

            {/* Parse error feedback */}
            {codeError && (
              <div className="p-3 bg-rose-950/40 border border-rose-900/40 rounded-xl text-[11px] font-mono text-rose-400 leading-relaxed">
                <strong>COMPILE ERROR:</strong> {codeError}
              </div>
            )}

            <button
              onClick={handleApplyRawCode}
              className="w-full py-2.5 bg-fuchsia-950/80 hover:bg-fuchsia-900 border border-fuchsia-550/30 text-fuchsia-200 text-xs font-mono font-bold uppercase rounded-xl transition-all shadow-[0_0_15px_rgba(244,63,94,0.1)] flex items-center justify-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>APPLY ARRAY CODE</span>
            </button>

            <span className="text-[10px] text-zinc-500 font-mono leading-normal bg-zinc-950/50 p-2.5 rounded-lg border border-zinc-900">
              💡 <strong>Hint:</strong> Ensure your array consists of numerical coordinates. Each wall polygon wraps coordinates back to its starting node automatically.
            </span>
          </div>
        )}

        {/* TAB 3: CONFIGURATION SETUP */}
        {activeTab === 'config' && (
          <div className="flex flex-col gap-5">
            {/* Grid Scope Range Option */}
            <div className="flex flex-col gap-1.5">
              <div className="flex justify-between items-center text-xs font-mono text-zinc-400">
                <span className="flex items-center gap-1"><Maximize2 className="w-3.5 h-3.5 text-zinc-500" /> GRID DIMENSION RANGE</span>
                <span className="text-amber-400 font-bold bg-[#131109] px-2 py-0.5 rounded border border-amber-950">±{config.gridRange} units</span>
              </div>
              <input
                type="range"
                min="5"
                max="120"
                step="1"
                value={config.gridRange}
                onChange={(e) => onConfigChange({ ...config, gridRange: Number(e.target.value) })}
                className="w-full h-1 bg-zinc-900 rounded-lg appearance-none cursor-pointer accent-amber-500"
              />
              <span className="text-[10px] text-zinc-500 font-mono">
                Rescale maximum viewing range coordinate. Fits coordinates of any magnitude securely.
              </span>
            </div>

            {/* Snapping To Core Grid option */}
            <div className="flex flex-col gap-2.5 p-3 bg-zinc-950/40 border border-zinc-900 rounded-xl">
              <div className="flex items-center justify-between">
                <div className="flex flex-col">
                  <span className="text-xs font-mono text-zinc-350 font-bold flex items-center gap-1">
                    <Compass className="w-3.5 h-3.5 text-cyan-400" /> SNAP COORDS TO GRID
                  </span>
                  <span className="text-[10px] text-zinc-500 font-mono mt-0.5">
                    Snap coordinate point drags to clean intervals in real-time.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onConfigChange({ ...config, snapToGrid: !config.snapToGrid })}
                  className={`w-11 h-6 rounded-full transition-colors relative focus:outline-none ${
                    config.snapToGrid ? 'bg-cyan-500' : 'bg-zinc-800'
                  }`}
                >
                  <span
                    className={`absolute top-1 left-1 bg-black w-4 h-4 rounded-full transition-transform ${
                      config.snapToGrid ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {config.snapToGrid && (
                <div className="flex items-center justify-between text-xs font-mono border-t border-zinc-900 pt-2 mt-1.5">
                  <span className="text-zinc-500 text-[10px]">SNAP INTERVALS:</span>
                  <div className="flex gap-1.5">
                    {['0.1', '0.5', '1.0'].map((val) => {
                      const num = parseFloat(val);
                      const active = config.snapResolution === num;
                      return (
                        <button
                          key={`snap-res-${val}`}
                          onClick={() => onConfigChange({ ...config, snapResolution: num })}
                          className={`text-[9px] px-2 py-0.5 rounded border transition-all ${
                            active
                              ? 'bg-cyan-950 text-cyan-400 border-cyan-700/60 font-bold'
                              : 'bg-transparent text-zinc-500 border-zinc-850 hover:text-zinc-300'
                          }`}
                        >
                          {val}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Glow Intensity Adjustment */}
            <div className="flex flex-col gap-1.5">
              <div className="flex justify-between items-center text-xs font-mono text-zinc-400">
                <span className="flex items-center gap-1"><Sparkles className="w-3.5 h-3.5 text-zinc-500" /> NEON FILTER GLOW</span>
                <span className="text-fuchsia-400 font-bold">{config.glowIntensity * 20}%</span>
              </div>
              <input
                type="range"
                min="1"
                max="5"
                step="1"
                value={config.glowIntensity}
                onChange={(e) => onConfigChange({ ...config, glowIntensity: Number(e.target.value) })}
                className="w-full h-1 bg-zinc-900 rounded-lg appearance-none cursor-pointer accent-fuchsia-500"
              />
              <span className="text-[10px] text-zinc-500 font-mono">
                Hardware accelerated SVG glow filter thickness. Lower for high performance.
              </span>
            </div>

            {/* Grid Visibility Controls */}
            <div className="flex flex-col gap-2.5">
              <span className="text-xs font-mono text-zinc-400 flex items-center gap-1">
                <Grid className="w-3.5 h-3.5 text-zinc-500" /> HUD METRICS & VISIBILITY
              </span>
              
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => onConfigChange({ ...config, showGrid: !config.showGrid })}
                  className={`py-2 px-2.5 rounded-lg border text-[11px] font-mono flex items-center justify-between transition-all ${
                    config.showGrid
                      ? 'bg-[#091512] border-emerald-900 text-emerald-400 font-semibold'
                      : 'bg-[#050508] border-zinc-900 text-zinc-500 hover:text-zinc-400'
                  }`}
                >
                  <span>GRID DRAW LINES</span>
                  <div className={`w-2 h-2 rounded-full ${config.showGrid ? 'bg-emerald-400 animate-pulse' : 'bg-zinc-800'}`} />
                </button>

                <button
                  onClick={() => onConfigChange({ ...config, showLabels: !config.showLabels })}
                  className={`py-2 px-2.5 rounded-lg border text-[11px] font-mono flex items-center justify-between transition-all ${
                    config.showLabels
                      ? 'bg-[#150a0a] border-rose-900 text-rose-400 font-semibold'
                      : 'bg-[#050508] border-zinc-900 text-zinc-500 hover:text-zinc-400'
                  }`}
                >
                  <span>TEXT LABELS</span>
                  <div className={`w-2 h-2 rounded-full ${config.showLabels ? 'bg-rose-400 ' : 'bg-zinc-800'}`} />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Persistent footer status overlay info */}
      <div className="p-3.5 bg-zinc-950 border-t border-zinc-900 flex items-center justify-between text-[10px] text-zinc-600 font-mono">
        <span>CRAFTED IN DARK METROPOLIS</span>
        <span>STATUS: SYNCHRONIZED</span>
      </div>
    </div>
  );
}
