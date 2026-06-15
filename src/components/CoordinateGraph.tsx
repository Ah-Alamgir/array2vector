import React, { useRef, useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Point, WallArea, GraphConfig } from '../types';
import { getAreaGradientId } from './GlowFilter';
import { Crosshair, HelpCircle, Move, Trash2 } from 'lucide-react';

interface CoordinateGraphProps {
  walls: WallArea[];
  activeWallId: string | null;
  onSelectWall: (id: string | null) => void;
  onUpdateVertex: (wallId: string, index: number, point: Point) => void;
  onDeleteVertex: (wallId: string, index: number) => void;
  config: GraphConfig;
  onConfigChange: (config: GraphConfig) => void;
}

export default function CoordinateGraph({
  walls,
  activeWallId,
  onSelectWall,
  onUpdateVertex,
  onDeleteVertex,
  config,
  onConfigChange,
}: CoordinateGraphProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [dragState, setDragState] = useState<{
    wallId: string;
    vertexIndex: number;
  } | null>(null);

  // For capturing the current pointer location in Cartesian units
  const [hoverCoords, setHoverCoords] = useState<Point | null>(null);
  const [hoveredWallId, setHoveredWallId] = useState<string | null>(null);

  // SVG Dimension Constants
  const size = 600;
  const padding = 50; 
  const playableSize = size - padding * 2; // 500px wide drawable area
  const center = size / 2; // 300px

  // Grid Coordinate Math helpers
  const cx = (x: number) => center + (x / config.gridRange) * (playableSize / 2);
  const cy = (y: number) => center - (y / config.gridRange) * (playableSize / 2);

  const inverseCx = (px: number) => {
    const rawVal = ((px - center) / (playableSize / 2)) * config.gridRange;
    return applySnapping(rawVal);
  };

  const inverseCy = (py: number) => {
    const rawVal = -((py - center) / (playableSize / 2)) * config.gridRange;
    return applySnapping(rawVal);
  };

  const applySnapping = (val: number): number => {
    if (!config.snapToGrid) return Math.round(val * 100) / 100; // clamp floating point errors
    const res = config.snapResolution;
    const snapped = Math.round(val / res) * res;
    return Math.round(snapped * 100) / 100;
  };

  // Shoelace formula to compute actual geometric area
  const calculateArea = (vertices: Point[]): number => {
    if (vertices.length < 3) return 0;
    let sum = 0;
    for (let i = 0; i < vertices.length; i++) {
      const current = vertices[i];
      const next = vertices[(i + 1) % vertices.length];
      sum += current.x * next.y - next.x * current.y;
    }
    return Math.round(Math.abs(sum * 0.5) * 100) / 100;
  };

  // Centroid (average coordinate) of the shape
  const calculateCentroid = (vertices: Point[]): Point => {
    if (vertices.length === 0) return { x: 0, y: 0 };
    let sumX = 0;
    let sumY = 0;
    vertices.forEach(v => {
      sumX += v.x;
      sumY += v.y;
    });
    return {
      x: sumX / vertices.length,
      y: sumY / vertices.length,
    };
  };

  // Dragging Handlers
  const handlePointerDown = (wallId: string, index: number, e: React.PointerEvent) => {
    e.stopPropagation();
    // Only drag with primary mouse click or touch
    if (e.button !== 0) return;
    (e.target as Element).setPointerCapture(e.pointerId);
    setDragState({ wallId, vertexIndex: index });
    onSelectWall(wallId);
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!svgRef.current) return;

    // Retrieve layout coordinates relative to SVG
    const rect = svgRef.current.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * size;
    const py = ((e.clientY - rect.top) / rect.height) * size;

    // Convert to grid coordinates
    const gridX = Math.max(-config.gridRange, Math.min(config.gridRange, inverseCx(px)));
    const gridY = Math.max(-config.gridRange, Math.min(config.gridRange, inverseCy(py)));

    setHoverCoords({ x: gridX, y: gridY });

    // Handle ongoing drag
    if (dragState) {
      onUpdateVertex(dragState.wallId, dragState.vertexIndex, { x: gridX, y: gridY });
    }
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (dragState) {
      (e.target as Element).releasePointerCapture(e.pointerId);
      setDragState(null);
    }
  };

  // Generate grid line arrays
  const gridLines = [];
  const spacing = config.gridRange <= 5 ? 0.5 : (config.gridRange <= 12 ? 1 : 2);
  for (let i = -config.gridRange; i <= config.gridRange; i = Math.round((i + spacing) * 100) / 100) {
    if (i !== 0) gridLines.push(i);
  }

  return (
    <div id="graph-wrapper" className="flex flex-col h-full select-none">
      {/* Top action status panel */}
      <div className="flex items-center justify-between mb-3 px-1">
        <div className="flex items-center gap-1.5 text-xs text-zinc-400 font-mono">
          <Crosshair className="w-3.5 h-3.5 text-cyan-400 animate-pulse" />
          <span>CURSOR:</span>
          {hoverCoords ? (
            <span className="text-cyan-300 font-bold bg-[#090e1a] px-2 py-0.5 rounded border border-cyan-900 ml-1">
              X: {hoverCoords.x.toFixed(2)}, Y: {hoverCoords.y.toFixed(2)}
            </span>
          ) : (
            <span className="text-zinc-600">OUT OF CANVAS</span>
          )}
        </div>

        {/* Hover info snippet */}
        <div className="text-xs text-zinc-400 font-mono min-h-[20px]">
          {hoveredWallId && (
            <span className="text-fuchsia-400">
              Hovered: <strong className="text-white">{walls.find(w => w.id === hoveredWallId)?.name}</strong> 
              {` (Area: ${calculateArea(walls.find(w => w.id === hoveredWallId)?.vertices || [])} u²)`}
            </span>
          )}
        </div>
      </div>

      {/* SVG Canvas Container */}
      <div 
        id="coordinate-canvas" 
        className="relative flex-grow flex items-center justify-center bg-[#030306] rounded-xl border border-zinc-900 overflow-hidden shadow-2xl"
        style={{ boxShadow: '0 0 30px rgba(0, 240, 255, 0.03)' }}
      >
        <svg
          ref={svgRef}
          viewBox={`0 0 ${size} ${size}`}
          width="100%"
          height="100%"
          className="aspect-square cursor-crosshair"
          onPointerMove={handlePointerMove}
          onPointerLeave={() => {
            setHoverCoords(null);
            setHoveredWallId(null);
          }}
          onPointerUp={handlePointerUp}
          onClick={() => onSelectWall(null)}
        >
          {/* Subtle grid background vignette */}
          <rect width={size} height={size} fill="url(#grid-vignette)" />

          {/* Grid lines */}
          <AnimatePresence>
            {config.showGrid && (
              <motion.g
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="stroke-zinc-900"
                strokeWidth={1}
                strokeDasharray="2,5"
              >
                {gridLines.map((val) => (
                  <React.Fragment key={`grid-${val}`}>
                    {/* Vertical line at x = val */}
                    <line
                      x1={cx(val)}
                      y1={padding}
                      x2={cx(val)}
                      y2={size - padding}
                      className="opacity-40 stroke-cyan-500/20"
                    />
                    {/* Horizontal line at y = val */}
                    <line
                      x1={padding}
                      y1={cy(val)}
                      x2={size - padding}
                      y2={cy(val)}
                      className="opacity-40 stroke-cyan-500/20"
                    />
                  </React.Fragment>
                ))}
              </motion.g>
            )}
          </AnimatePresence>

          {/* Core Central Axes (X & Y) */}
          <g strokeWidth={1.5} className="stroke-zinc-800">
            {/* X-Axis */}
            <line
              x1={padding - 10}
              y1={center}
              x2={size - padding + 10}
              y2={center}
              className="stroke-zinc-700"
            />
            {/* Y-Axis */}
            <line
              x1={center}
              y1={padding - 10}
              x2={center}
              y2={size - padding + 10}
              className="stroke-zinc-700"
            />
            {/* Axis arrow heads */}
            <polygon points={`${size - padding + 15},${center} ${size - padding + 5},${center - 4} ${size - padding + 5},${center + 4}`} fill="#52525b" stroke="none" />
            <polygon points={`${center},${padding - 15} ${center - 4},${padding - 5} ${center + 4},${padding - 5}`} fill="#52525b" stroke="none" />
          </g>

          {/* Grid Tick Labels */}
          {config.showLabels && (
            <g fill="#4b5563" fontSize={10} fontFamily='var(--font-mono)' textAnchor="middle" className="select-none">
              {gridLines.filter((_, idx) => idx % 2 === 0).map((val) => (
                <React.Fragment key={`label-${val}`}>
                  {/* X labels */}
                  <text x={cx(val)} y={center + 16} className="text-[9px] fill-zinc-500">
                    {val}
                  </text>
                  {/* Y labels */}
                  <text x={center - 14} y={cy(val) + 3.5} textAnchor="end" className="text-[9px] fill-zinc-500">
                    {val}
                  </text>
                </React.Fragment>
              ))}
              <text x={size - padding + 25} y={center + 4} fill="#8b5cf6" fontWeight="bold">X</text>
              <text x={center} y={padding - 22} fill="#8b5cf6" fontWeight="bold" textAnchor="middle">Y</text>
              <text x={center - 12} y={center + 14} fill="#52525b">0</text>
            </g>
          )}

          {/* Polygons (Wall Areas) */}
          <g id="polygon-shapes">
            {walls.map((wall) => {
              const pts = wall.vertices;
              if (pts.length === 0) return null;
              
              const isSelected = activeWallId === wall.id;
              const isHovered = hoveredWallId === wall.id;
              const pointsString = pts.map(p => `${cx(p.x)},${cy(p.y)}`).join(' ');
              const centroid = calculateCentroid(pts);

              return (
                <g key={wall.id}>
                  {/* Standard filled/glowing Polygon */}
                  <polygon
                    points={pointsString}
                    fill={getAreaGradientId(wall.color)}
                    stroke={wall.color}
                    strokeWidth={isSelected ? 3.5 : isHovered ? 2.5 : 1.5}
                    filter={isSelected ? 'url(#active-neon-glow)' : 'url(#neon-glow)'}
                    className="transition-all duration-150 cursor-pointer stroke-linejoin-round"
                    style={{ strokeLinejoin: 'round' }}
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectWall(isSelected ? null : wall.id);
                    }}
                    onPointerOver={(e) => {
                      e.stopPropagation();
                      setHoveredWallId(wall.id);
                    }}
                    onPointerOut={() => {
                      setHoveredWallId(null);
                    }}
                  />

                  {/* Geometric Area Info overlay at the center of the shape */}
                  {config.showLabels && pts.length >= 3 && (
                    <g 
                      transform={`translate(${cx(centroid.x)}, ${cy(centroid.y)})`} 
                      className="pointer-events-none"
                    >
                      <g className="transition-all duration-300">
                        {/* Background panel for text contrast */}
                        <rect
                          x="-30"
                          y="-10"
                          width="60"
                          height="18"
                          rx="4"
                          fill="rgba(5, 5, 10, 0.85)"
                          stroke={isSelected ? wall.color : 'rgba(255, 255, 255, 0.1)'}
                          strokeWidth={0.5}
                        />
                        <text
                          y="2"
                          textAnchor="middle"
                          fill="#ffffff"
                          fontSize="8.5"
                          fontFamily="var(--font-mono)"
                          className="font-medium tracking-tight"
                        >
                          {wall.name}
                        </text>
                      </g>
                    </g>
                  )}
                </g>
              );
            })}
          </g>

          {/* Interactive Drag Handles for active wall's vertices */}
          <g id="drag-handles">
            {walls.map((wall) => {
              const isSelected = activeWallId === wall.id;
              if (!isSelected) return null;

              return wall.vertices.map((point, index) => {
                const px = cx(point.x);
                const py = cy(point.y);

                return (
                  <g key={`${wall.id}-vertex-${index}`}>
                    {/* Larger translucent touch/grab area */}
                    <circle
                      cx={px}
                      cy={py}
                      r={15}
                      fill="transparent"
                      className="cursor-move"
                      onPointerDown={(e) => handlePointerDown(wall.id, index, e)}
                    />
                    
                    {/* Glowing aesthetic vertex core */}
                    <circle
                      cx={px}
                      cy={py}
                      r={6.5}
                      fill="#030306"
                      stroke={wall.color}
                      strokeWidth={2}
                      filter="url(#laser-glow)"
                      className="pointer-events-none"
                    />

                    {/* Innermost pulsing bright white spot */}
                    <circle
                      cx={px}
                      cy={py}
                      r={2.5}
                      fill="#ffffff"
                      className="pointer-events-none animate-ping"
                      style={{ transformOrigin: `${px}px ${py}px`, animationDuration: '3s' }}
                    />
                    <circle
                      cx={px}
                      cy={py}
                      r={2.5}
                      fill="#ffffff"
                      className="pointer-events-none"
                    />

                    {/* Coordinate value popups for current dragging vertex */}
                    <g transform={`translate(${px}, ${py - 16})`} className="pointer-events-none">
                      <rect
                        x="-30"
                        y="-10"
                        width="60"
                        height="18"
                        rx="3"
                        fill="rgba(5, 5, 8, 0.95)"
                        stroke={wall.color}
                        strokeWidth={1}
                      />
                      <text
                        y="2"
                        textAnchor="middle"
                        fill="#ffffff"
                        fontSize="9"
                        fontFamily="var(--font-mono)"
                        fontWeight="bold"
                      >
                        {point.x},{point.y}
                      </text>
                      <path 
                        d="M -3 -1 L 0 2 L 3 -1 Z" 
                        fill={wall.color} 
                        transform="translate(0, 9)"
                      />
                    </g>
                  </g>
                );
              });
            })}
          </g>
        </svg>
        
        {/* Dynamic Canvas Instructions Hud Overlay */}
        <div className="absolute bottom-3 left-4 pointer-events-none p-2 bg-black/70 border border-zinc-800 rounded-lg max-w-[280px]">
          <div className="flex items-center gap-1.5 text-[10px] text-zinc-400 font-mono">
            <HelpCircle className="w-3 h-3 text-cyan-400 shrink-0" />
            <span className="font-semibold text-zinc-300">INTERACTIVE CHEATSHEET:</span>
          </div>
          <p className="text-[10px] text-zinc-500 font-mono mt-1 leading-relaxed">
            • <span className="text-zinc-300">Click a shape</span> to inspect & activate drag points.<br />
            • <span className="text-zinc-300">Drag any node</span> with active halo to mutate coordinates.<br />
            • <span className="text-zinc-300">Click empty background</span> to deselect shape.
          </p>
        </div>
      </div>
    </div>
  );
}
