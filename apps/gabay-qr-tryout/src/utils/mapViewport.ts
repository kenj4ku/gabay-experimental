export interface MapLayout { width: number; height: number; mapWidth: number; mapHeight: number }
export interface MapView { zoom: number; x: number; y: number }
export interface MapPoint { x: number; y: number }
export const MIN_MAP_ZOOM = 1;
export const MAX_MAP_ZOOM = 4;
export const FIT_MAP_VIEW: MapView = { zoom: 1, x: 0, y: 0 };

export function fittedMapSize(layout: MapLayout) {
  const scale = Math.min(layout.width / layout.mapWidth, layout.height / layout.mapHeight);
  return { width: layout.mapWidth * scale, height: layout.mapHeight * scale };
}

export function clampMapView(layout: MapLayout, view: MapView): MapView {
  const zoom = Math.max(MIN_MAP_ZOOM, Math.min(MAX_MAP_ZOOM, view.zoom));
  if (zoom === MIN_MAP_ZOOM) return { ...FIT_MAP_VIEW };
  const fit = fittedMapSize(layout);
  const maxX = Math.max(0, (fit.width * zoom - layout.width) / 2);
  const maxY = Math.max(0, (fit.height * zoom - layout.height) / 2);
  return { zoom, x: maxX > 0 ? Math.max(-maxX, Math.min(maxX, view.x)) : 0, y: maxY > 0 ? Math.max(-maxY, Math.min(maxY, view.y)) : 0 };
}

// Anchor a map coordinate beneath the old point to the new pinch/pointer point.
// Clamping takes precedence where an image edge has reached the viewport edge.
export function zoomMapAt(layout: MapLayout, view: MapView, zoom: number, point: MapPoint, nextPoint = point): MapView {
  const nextZoom = Math.max(MIN_MAP_ZOOM, Math.min(MAX_MAP_ZOOM, zoom));
  const ratio = nextZoom / view.zoom;
  return clampMapView(layout, {
    zoom: nextZoom,
    x: nextPoint.x - layout.width / 2 - (point.x - layout.width / 2 - view.x) * ratio,
    y: nextPoint.y - layout.height / 2 - (point.y - layout.height / 2 - view.y) * ratio,
  });
}
