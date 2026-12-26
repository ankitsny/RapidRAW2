import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { platform } from '@tauri-apps/plugin-os';

const TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';
const APPLE_TILE_URL = 'applemap://localhost/{z}/{x}/{y}';
const APPLE_ATTRIBUTION = '<a href="https://www.apple.com/legal/internet-services/maps/">Apple Maps</a>';
const APPLE_MAX_ZOOM = 20;
const INDIA_ATTRIBUTION = 'India boundary: <a href="https://github.com/datameet/maps">datameet</a>';
const BOUNDARY_MIN_ZOOM = 4;

export const isDarkBackground = () => {
  const value = getComputedStyle(document.documentElement).getPropertyValue('--app-bg-primary');
  const [r, g, b] = value.match(/\d+/g)?.map(Number) ?? [0, 0, 0];
  return r * 0.299 + g * 0.587 + b * 0.114 < 128;
};

const usesAppleMaps = (() => {
  try {
    return platform() === 'macos';
  } catch {
    return false;
  }
})();

export const invertsDarkTiles = !usesAppleMaps;

const addIndiaBoundary = (map: L.Map) =>
  import('../assets/maps/india-boundary.json').then(({ default: boundary }) => {
    if (!map.getContainer().isConnected) return;
    const pane = map.createPane('boundaryPane');
    pane.style.zIndex = '250';
    const showAtZoom = () => (pane.style.display = map.getZoom() >= BOUNDARY_MIN_ZOOM ? '' : 'none');
    showAtZoom();
    map.on('zoomend', showAtZoom);
    L.geoJSON(boundary as GeoJSON.MultiLineString, {
      interactive: false,
      pane: 'boundaryPane',
      style: { color: '#a088a0', weight: 1, opacity: 0.9 },
    }).addTo(map);
    map.attributionControl.addAttribution(INDIA_ATTRIBUTION);
  });

export const createBaseMap = (element: HTMLElement) => {
  const map = L.map(element, { zoomControl: false, worldCopyJump: true }).setView([20, 0], 2);
  L.control.zoom({ position: 'bottomright' }).addTo(map);
  const tiles = usesAppleMaps
    ? L.tileLayer(`${APPLE_TILE_URL}${isDarkBackground() ? '-dark' : ''}`, {
        maxZoom: APPLE_MAX_ZOOM,
        attribution: APPLE_ATTRIBUTION,
      })
    : L.tileLayer(TILE_URL, { maxZoom: 19, attribution: ATTRIBUTION });
  tiles
    .on('tileerror', (event) => console.warn('Map tile failed to load:', event.coords, String(event.error)))
    .addTo(map);
  if (!usesAppleMaps) void addIndiaBoundary(map);
  return map;
};

export const searchPinStyle: L.CircleMarkerOptions = {
  radius: 7,
  weight: 3,
  color: '#ffffff',
  fillColor: '#3b82f6',
  fillOpacity: 1,
  interactive: false,
};
