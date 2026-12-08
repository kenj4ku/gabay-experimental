import React, { useEffect, useId, useRef, useState } from 'react';
import { Minus, Plus, Maximize2 } from 'lucide-react';
import { clampMapView, fittedMapSize, FIT_MAP_VIEW, MAX_MAP_ZOOM, MIN_MAP_ZOOM, zoomMapAt, type MapLayout, type MapPoint, type MapView } from '../utils/mapViewport';

interface InteractiveSvgViewportProps {
  viewBox: string;
  fitLabel?: 'Fit map' | 'Fit floor plan';
  resetKey?: string;
  toolbarExtra?: React.ReactNode;
  children: React.ReactNode;
}
type Gesture = { kind: 'pan'; point: MapPoint; view: MapView } | { kind: 'pinch'; point: MapPoint; distance: number; view: MapView };
const midpoint = (a: MapPoint, b: MapPoint) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
const distance = (a: MapPoint, b: MapPoint) => Math.hypot(a.x - b.x, a.y - b.y);

export const InteractiveSvgViewport: React.FC<InteractiveSvgViewportProps> = ({ viewBox, fitLabel = 'Fit map', resetKey, toolbarExtra, children }) => {
  const [, , mapWidth, mapHeight] = viewBox.split(/\s+/).map(Number);
  const [view, setView] = useState<MapView>(FIT_MAP_VIEW);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [dragging, setDragging] = useState(false);
  const canvasRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<MapView>(FIT_MAP_VIEW);
  const layoutRef = useRef<MapLayout>({ width: 0, height: 0, mapWidth, mapHeight });
  const pointers = useRef(new Map<number, MapPoint>());
  const captures = useRef(new Map<number, Element>());
  const gesture = useRef<Gesture | null>(null);
  const moved = useRef(false);
  const suppressClickUntil = useRef(0);
  const helpId = useId();
  layoutRef.current = { ...layoutRef.current, mapWidth, mapHeight };

  const commit = (next: MapView) => {
    const clamped = clampMapView(layoutRef.current, next);
    viewRef.current = clamped; setView(clamped);
  };
  const cancelGesture = () => {
    const owners = [...captures.current];
    pointers.current.clear(); captures.current.clear(); gesture.current = null; setDragging(false);
    for (const [id, owner] of owners) if (owner.hasPointerCapture(id)) owner.releasePointerCapture(id);
  };
  const fitMap = () => { cancelGesture(); commit(FIT_MAP_VIEW); };
  const rebaseGesture = () => {
    const values = [...pointers.current.values()];
    gesture.current = values.length >= 2
      ? { kind: 'pinch', point: midpoint(values[0], values[1]), distance: Math.max(1, distance(values[0], values[1])), view: { ...viewRef.current } }
      : values[0] ? { kind: 'pan', point: values[0], view: { ...viewRef.current } } : null;
  };
  const zoomAt = (zoom: number, point?: MapPoint) => {
    const layout = layoutRef.current;
    commit(zoomMapAt(layout, viewRef.current, zoom, point ?? { x: layout.width / 2, y: layout.height / 2 }));
  };

  useEffect(() => {
    fitMap();
  }, [viewBox, resetKey]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const measure = () => {
      const { width, height } = canvas.getBoundingClientRect();
      if (width === layoutRef.current.width && height === layoutRef.current.height) return;
      cancelGesture();
      layoutRef.current = { ...layoutRef.current, width, height };
      setSize({ width, height });
      commit(viewRef.current);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    // Ordinary wheel/trackpad scrolling remains page scrolling. Trackpad pinch
    // generally arrives as ctrl+wheel; mouse users can hold Ctrl or Command.
    const wheel = (event: WheelEvent) => {
      if (!event.ctrlKey && !event.metaKey) return;
      event.preventDefault();
      const bounds = canvas.getBoundingClientRect();
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? bounds.height : 1;
      const amount = Math.max(-300, Math.min(300, event.deltaY * unit));
      zoomAt(viewRef.current.zoom * Math.exp(-amount * .004), { x: event.clientX - bounds.left, y: event.clientY - bounds.top });
    };
    canvas.addEventListener('wheel', wheel, { passive: false });
    return () => canvas.removeEventListener('wheel', wheel);
  }, []);

  const localPoint = (event: React.PointerEvent) => {
    const rect = canvasRef.current!.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  };
  const capture = (id: number, target: Element | null = canvasRef.current) => {
    if (captures.current.get(id)?.hasPointerCapture(id)) return;
    if (target) {
      try { target.setPointerCapture(id); captures.current.set(id, target); } catch { /* A cancelled pointer is no longer active. */ }
    }
  };
  const pointerDown = (event: React.PointerEvent) => {
    if (event.button !== 0 || pointers.current.size >= 2) return;
    if (pointers.current.size === 0) { moved.current = false; suppressClickUntil.current = 0; }
    pointers.current.set(event.pointerId, localPoint(event));
    // Capture the original tap target, rather than retargeting every click to
    // the canvas. This keeps room taps intact and fast drags tracked outside it.
    capture(event.pointerId, event.target instanceof Element ? event.target : canvasRef.current);
    rebaseGesture();
    if (pointers.current.size === 2) {
      moved.current = true; setDragging(true);
      for (const id of pointers.current.keys()) capture(id);
    }
  };
  const pointerMove = (event: React.PointerEvent) => {
    if (!pointers.current.has(event.pointerId) || !gesture.current) return;
    const point = localPoint(event);
    pointers.current.set(event.pointerId, point);
    const start = gesture.current;
    if (start.kind === 'pinch') {
      const [a, b] = [...pointers.current.values()];
      if (!a || !b) return;
      commit(zoomMapAt(layoutRef.current, start.view, start.view.zoom * distance(a, b) / start.distance, start.point, midpoint(a, b)));
    } else {
      const dx = point.x - start.point.x, dy = point.y - start.point.y;
      if (!moved.current && Math.hypot(dx, dy) < 6) return;
      moved.current = true; capture(event.pointerId);
      setDragging(viewRef.current.zoom > MIN_MAP_ZOOM);
      commit({ ...start.view, x: start.view.x + dx, y: start.view.y + dy });
    }
  };
  const pointerEnd = (event: React.PointerEvent) => {
    if (!pointers.current.has(event.pointerId)) return;
    if (moved.current) suppressClickUntil.current = performance.now() + 700;
    pointers.current.delete(event.pointerId);
    const owner = captures.current.get(event.pointerId);
    captures.current.delete(event.pointerId);
    if (owner?.hasPointerCapture(event.pointerId)) owner.releasePointerCapture(event.pointerId);
    rebaseGesture();
    if (!pointers.current.size) setDragging(false);
  };

  const fit = fittedMapSize({ ...layoutRef.current, ...size });
  const imageWidth = fit.width * view.zoom, imageHeight = fit.height * view.zoom;
  return (
    <div className="svg-viewport flex flex-col bg-white border border-slate-200 rounded-xl overflow-hidden" data-zoom={view.zoom} data-pan-x={view.x} data-pan-y={view.y}>
      <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 border-b border-slate-200 bg-slate-50/70">
        <div className="flex items-center gap-2">{toolbarExtra}</div>
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={fitLabel === 'Fit map' ? 'Map view controls' : 'Floor plan view controls'}>
          <span className="text-xs tabular-nums text-slate-500 mr-1" aria-live="polite">{Math.round(view.zoom * 100)}%</span>
          <button type="button" onClick={() => zoomAt(viewRef.current.zoom - .5)} disabled={view.zoom <= MIN_MAP_ZOOM} aria-label="Zoom out" className="inline-flex items-center justify-center w-11 h-11 rounded-lg border border-slate-400 bg-white text-slate-700 disabled:opacity-40"><Minus className="w-4 h-4" aria-hidden="true" /></button>
          <button type="button" onClick={() => zoomAt(viewRef.current.zoom + .5)} disabled={view.zoom >= MAX_MAP_ZOOM} aria-label="Zoom in" className="inline-flex items-center justify-center w-11 h-11 rounded-lg border border-slate-400 bg-white text-slate-700 disabled:opacity-40"><Plus className="w-4 h-4" aria-hidden="true" /></button>
          <button type="button" onClick={fitMap} className="inline-flex items-center gap-1.5 px-3 h-11 rounded-lg border border-slate-400 bg-white text-xs font-semibold text-blue-900"><Maximize2 className="w-4 h-4" aria-hidden="true" />{fitLabel}</button>
        </div>
      </div>
      <div ref={canvasRef} className="svg-viewport-canvas" style={{ aspectRatio: `${mapWidth} / ${mapHeight}`, cursor: view.zoom > 1 ? dragging ? 'grabbing' : 'grab' : 'default' }} tabIndex={0} role="group" aria-label={fitLabel === 'Fit map' ? 'Interactive campus map' : 'Interactive floor plan'} aria-describedby={helpId}
        onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerEnd} onPointerCancel={pointerEnd} onLostPointerCapture={pointerEnd}
        onPointerLeave={event => { if (!captures.current.get(event.pointerId)?.hasPointerCapture(event.pointerId)) pointerEnd(event); }}
        onDragStart={event => event.preventDefault()}
        onClickCapture={event => { if (event.detail > 0 && performance.now() < suppressClickUntil.current) { event.preventDefault(); event.stopPropagation(); } }}
        onKeyDown={event => {
          if (event.target !== event.currentTarget) return;
          const pans: Record<string, MapPoint> = { ArrowLeft: { x: 48, y: 0 }, ArrowRight: { x: -48, y: 0 }, ArrowUp: { x: 0, y: 48 }, ArrowDown: { x: 0, y: -48 } };
          if (event.key === '+' || event.key === '=') { event.preventDefault(); zoomAt(viewRef.current.zoom + .5); }
          else if (event.key === '-') { event.preventDefault(); zoomAt(viewRef.current.zoom - .5); }
          else if (event.key === 'Home' || event.key === '0') { event.preventDefault(); fitMap(); }
          else if (pans[event.key] && viewRef.current.zoom > 1) { event.preventDefault(); commit({ ...viewRef.current, x: viewRef.current.x + pans[event.key].x, y: viewRef.current.y + pans[event.key].y }); }
        }}>
        <svg viewBox={viewBox} preserveAspectRatio="xMidYMid meet" className="svg-viewport-image" style={{ width: imageWidth, height: imageHeight, left: (size.width - imageWidth) / 2 + view.x, top: (size.height - imageHeight) / 2 + view.y }}
          onFocusCapture={event => { if (event.target instanceof Element && event.target.matches('[role=button]:focus-visible')) fitMap(); }}>
          <g className="svg-viewport-content">{children}</g>
        </svg>
      </div>
      <p id={helpId} className="px-3.5 py-2 text-[11px] text-slate-600 border-t border-slate-200">Pinch to zoom; drag when enlarged. Ctrl/⌘ + wheel zooms here; plain wheel scrolls the page. {fitLabel} shows all locations. Keyboard: + / −, arrows, Home. Scroll or zoom the page outside the map.</p>
    </div>
  );
};
