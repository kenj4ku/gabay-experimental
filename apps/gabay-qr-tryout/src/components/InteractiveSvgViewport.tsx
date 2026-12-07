import React, { useRef, useState } from 'react';
import { Maximize2, Minus, Plus, RotateCcw } from 'lucide-react';

interface InteractiveSvgViewportProps {
  viewBox: string;
  aspectRatioClass?: string;
  minZoom?: number;
  maxZoom?: number;
  toolbarExtra?: React.ReactNode;
  children: React.ReactNode;
}

export const InteractiveSvgViewport: React.FC<InteractiveSvgViewportProps> = ({
  viewBox,
  aspectRatioClass = 'aspect-square',
  minZoom = 1,
  maxZoom = 4,
  toolbarExtra,
  children,
}) => {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const dragStartRef = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);
  const didMoveRef = useRef(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const clampZoom = (z: number) => Math.min(maxZoom, Math.max(minZoom, Number(z.toFixed(2))));

  const handleZoomIn = () => setZoom((z) => clampZoom(z + 0.35));
  const handleZoomOut = () => {
    setZoom((z) => {
      const next = clampZoom(z - 0.35);
      if (next <= 1) setPan({ x: 0, y: 0 });
      return next;
    });
  };
  const handleReset = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.2 : -0.2;
    setZoom((z) => {
      const next = clampZoom(z + delta);
      if (next <= 1) setPan({ x: 0, y: 0 });
      return next;
    });
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    didMoveRef.current = false;
    setDragging(true);
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      panX: pan.x,
      panY: pan.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging || !dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    if (Math.hypot(dx, dy) > 6) {
      didMoveRef.current = true;
      setPan({
        x: dragStartRef.current.panX + dx,
        y: dragStartRef.current.panY + dy,
      });
    }
  };

  const handlePointerUp = () => {
    setDragging(false);
    dragStartRef.current = null;
  };

  const handleClickCapture = (e: React.MouseEvent<HTMLDivElement>) => {
    if (didMoveRef.current) {
      e.stopPropagation();
      didMoveRef.current = false;
    }
  };

  return (
    <div className="flex flex-col bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 border-b border-slate-200 bg-slate-50/70">
        <div className="flex items-center gap-2">{toolbarExtra}</div>
        <div className="flex items-center gap-1.5">
          <span className="text-xs font-mono tabular-nums text-slate-500 mr-1.5">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={handleZoomOut}
            disabled={zoom <= minZoom}
            aria-label="Zoom out"
            className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-40 transition-colors"
          >
            <Minus className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleZoomIn}
            disabled={zoom >= maxZoom}
            aria-label="Zoom in"
            className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-40 transition-colors"
          >
            <Plus className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleReset}
            aria-label="Reset map view"
            className="inline-flex items-center gap-1.5 px-2.5 h-8 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>
      </div>

      <div
        ref={containerRef}
        onWheel={handleWheel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        onClickCapture={handleClickCapture}
        className={`relative w-full ${aspectRatioClass} max-h-[72vh] bg-slate-100/70 overflow-hidden select-none touch-none ${
          dragging ? 'cursor-grabbing' : zoom > 1 ? 'cursor-grab' : 'cursor-default'
        }`}
      >
        <div
          className="w-full h-full flex items-center justify-center transition-transform duration-75 ease-out will-change-transform"
          style={{
            transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
            transformOrigin: 'center center',
          }}
        >
          <svg
            viewBox={viewBox}
            className="w-full h-full max-w-full max-h-full block"
            preserveAspectRatio="xMidYMid meet"
          >
            {children}
          </svg>
        </div>

        <div className="pointer-events-none absolute bottom-2.5 left-3 flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white/90 border border-slate-200 text-[11px] text-slate-600 shadow-xs">
          <Maximize2 className="w-3 h-3 text-slate-400" />
          <span>Scroll or use controls to zoom · Drag to pan</span>
        </div>
      </div>
    </div>
  );
};
