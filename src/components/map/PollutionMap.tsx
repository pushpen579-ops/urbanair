import { Crosshair, Globe2, Minus, Plus } from 'lucide-react';
import * as maplibregl from 'maplibre-gl';
import type { StyleSpecification } from 'maplibre-gl';
import { useEffect, useRef } from 'react';
import { classifyAqi } from '../../shared/aqi';
import type {
  ApiEnvelope,
  AqiStandard,
  GeocodeLocation,
  NormalizedAirQualityData,
  StationSummary,
} from '../../shared/types';
import {
  buildCamsCellGeoJson,
  buildLatLonGraticule,
  INDIA_OUTLINE_GEOJSON,
} from './indiaGeoJson';

export interface MapLayerVisibility {
  indiaBoundary: boolean;
  modelGrid: boolean;
  stations: boolean;
  basemapTiles: boolean;
}

interface PollutionMapProps {
  location: GeocodeLocation;
  standard: AqiStandard;
  airQuality: ApiEnvelope<NormalizedAirQualityData>;
  stations: ApiEnvelope<StationSummary[]>;
  layers: MapLayerVisibility;
  compact?: boolean;
  onSelectStation?: (station: StationSummary) => void;
  onSelectModelCell?: () => void;
}

function createInitialStyle(includeTiles: boolean): StyleSpecification {
  const customStyleUrl = import.meta.env.VITE_MAP_TILE_STYLE_URL;
  const sources: StyleSpecification['sources'] = {
    'india-outline': {
      type: 'geojson',
      data: INDIA_OUTLINE_GEOJSON,
    },
    'latlon-graticule': {
      type: 'geojson',
      data: buildLatLonGraticule(),
    },
    'cams-grid-cell': {
      type: 'geojson',
      data: { type: 'FeatureCollection', features: [] },
    },
  };

  const layers: StyleSpecification['layers'] = [
    {
      id: 'background',
      type: 'background',
      paint: { 'background-color': '#080B0E' },
    },
  ];

  if (includeTiles && !customStyleUrl) {
    sources['carto-dark'] = {
      type: 'raster',
      tiles: ['https://basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png'],
      tileSize: 256,
      attribution: '© OpenStreetMap contributors © CARTO',
    };
    layers.push({
      id: 'carto-dark-layer',
      type: 'raster',
      source: 'carto-dark',
      paint: {
        'raster-opacity': 0.55,
      },
    });
  }

  layers.push(
    {
      id: 'graticule-lines',
      type: 'line',
      source: 'latlon-graticule',
      paint: {
        'line-color': 'rgba(137, 148, 154, 0.16)',
        'line-width': 1,
        'line-dasharray': [2, 3],
      },
    },
    {
      id: 'india-fill',
      type: 'fill',
      source: 'india-outline',
      filter: ['==', '$type', 'Polygon'],
      paint: {
        'fill-color': '#10171B',
        'fill-opacity': 0.72,
      },
    },
    {
      id: 'india-border',
      type: 'line',
      source: 'india-outline',
      paint: {
        'line-color': 'rgba(54, 214, 197, 0.45)',
        'line-width': 1.4,
      },
    },
    {
      id: 'cams-cell-fill',
      type: 'fill',
      source: 'cams-grid-cell',
      paint: {
        'fill-color': ['coalesce', ['get', 'color'], '#36D6C5'],
        'fill-opacity': 0.28,
      },
    },
    {
      id: 'cams-cell-outline',
      type: 'line',
      source: 'cams-grid-cell',
      paint: {
        'line-color': ['coalesce', ['get', 'color'], '#36D6C5'],
        'line-width': 2,
      },
    },
  );

  return {
    version: 8,
    sources,
    layers,
  };
}

export function PollutionMap({
  location,
  standard,
  airQuality,
  stations,
  layers,
  compact = false,
  onSelectStation,
  onSelectModelCell,
}: PollutionMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const selectedMarkerRef = useRef<maplibregl.Marker | null>(null);
  const stationMarkersRef = useRef<maplibregl.Marker[]>([]);
  const onSelectModelCellRef = useRef(onSelectModelCell);
  const onSelectStationRef = useRef(onSelectStation);

  onSelectModelCellRef.current = onSelectModelCell;
  onSelectStationRef.current = onSelectStation;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const map = new maplibregl.Map({
      container,
      style: createInitialStyle(true),
      center: [location.longitude, location.latitude],
      zoom: compact ? 4.2 : 6.2,
      minZoom: 3.2,
      maxZoom: 13,
      attributionControl: false,
    });

    mapRef.current = map;

    map.on('error', () => {
      // Gracefully absorb external tile fetch failures in offline/restricted environments;
      // local India GeoJSON & graticule remain rendered.
    });

    map.on('click', 'cams-cell-fill', () => {
      onSelectModelCellRef.current?.();
    });
    map.on('mouseenter', 'cams-cell-fill', () => {
      map.getCanvas().style.cursor = 'pointer';
    });
    map.on('mouseleave', 'cams-cell-fill', () => {
      map.getCanvas().style.cursor = '';
    });

    return () => {
      selectedMarkerRef.current?.remove();
      selectedMarkerRef.current = null;
      for (const m of stationMarkersRef.current) m.remove();
      stationMarkersRef.current = [];
      map.remove();
      mapRef.current = null;
    };
    // Initialize map once per mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [compact]);

  // Recenter smoothly when selected location changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    map.flyTo({
      center: [location.longitude, location.latitude],
      zoom: compact ? 4.4 : 7.0,
      duration: 650,
    });

    selectedMarkerRef.current?.remove();
    const el = document.createElement('button');
    el.type = 'button';
    el.setAttribute('aria-label', `Selected location: ${location.name}`);
    el.className =
      'h-5 w-5 rounded-full border-2 border-[#080B0E] bg-[#36D6C5] shadow-[0_0_0_4px_rgba(54,214,197,0.28)] cursor-pointer focus:outline-none';
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      onSelectModelCellRef.current?.();
    });

    selectedMarkerRef.current = new maplibregl.Marker({ element: el })
      .setLngLat([location.longitude, location.latitude])
      .addTo(map);
  }, [location, compact]);

  // Sync CAMS modelled grid cell polygon
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const applyGrid = () => {
      const source = map.getSource('cams-grid-cell') as maplibregl.GeoJSONSource | undefined;
      if (!source) return;

      const aq = airQuality.data;
      if (!aq || !layers.modelGrid) {
        source.setData({ type: 'FeatureCollection', features: [] });
        return;
      }

      const rawVal =
        aq.current === null
          ? null
          : standard === 'us_aqi'
            ? aq.current.us_aqi
            : aq.current.european_aqi;
      const cat = classifyAqi(rawVal, standard);
      const halfStep = airQuality.model === 'cams_europe' ? 0.05 : 0.2;
      source.setData(
        buildCamsCellGeoJson(
          aq.coordinates.modelLat,
          aq.coordinates.modelLon,
          halfStep,
          cat?.color ?? '#36D6C5',
          rawVal !== null ? Math.round(rawVal) : null,
        ),
      );
    };

    if (map.isStyleLoaded()) {
      applyGrid();
    } else {
      map.once('load', applyGrid);
    }
  }, [airQuality, standard, layers.modelGrid]);

  // Sync layer visibility
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const applyVisibility = () => {
      const toggle = (id: string, visible: boolean) => {
        if (map.getLayer(id)) {
          map.setLayoutProperty(id, 'visibility', visible ? 'visible' : 'none');
        }
      };
      toggle('india-fill', layers.indiaBoundary);
      toggle('india-border', layers.indiaBoundary);
      toggle('graticule-lines', layers.indiaBoundary);
      toggle('cams-cell-fill', layers.modelGrid);
      toggle('cams-cell-outline', layers.modelGrid);
      toggle('carto-dark-layer', layers.basemapTiles);
    };

    if (map.isStyleLoaded()) {
      applyVisibility();
    } else {
      map.once('load', applyVisibility);
    }
  }, [layers]);

  // Sync physical OpenAQ v3 station markers (never fabricated)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    for (const m of stationMarkersRef.current) m.remove();
    stationMarkersRef.current = [];

    if (!layers.stations || stations.status !== 'success' || !stations.data?.length) {
      return;
    }

    for (const station of stations.data) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.setAttribute('aria-label', `Monitoring station ${station.stationName}`);
      btn.className =
        'h-4 w-4 rotate-45 border-2 border-[#080B0E] bg-[#A3FF5F] shadow-[0_0_0_3px_rgba(163,255,95,0.28)] cursor-pointer transition-transform hover:scale-125';
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        onSelectStationRef.current?.(station);
      });

      const marker = new maplibregl.Marker({ element: btn })
        .setLngLat([station.coordinates.longitude, station.coordinates.latitude])
        .addTo(map);
      stationMarkersRef.current.push(marker);
    }
  }, [stations, layers.stations]);

  return (
    <div className="relative overflow-hidden rounded-xl border border-white/15 bg-[#080B0E]">
      <div
        ref={containerRef}
        className={compact ? 'h-64 w-full' : 'h-[440px] w-full sm:h-[520px]'}
        aria-label="Interactive air quality map of India"
      />

      {/* Interactive Zoom / Pan / Reset Controls */}
      <div className="absolute top-3 right-3 z-10 flex flex-col gap-1.5">
        <button
          type="button"
          onClick={() => mapRef.current?.zoomIn({ duration: 200 })}
          aria-label="Zoom in map"
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-[#10171B]/95 text-[#F2F5F2] transition-colors hover:border-[#36D6C5]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => mapRef.current?.zoomOut({ duration: 200 })}
          aria-label="Zoom out map"
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-[#10171B]/95 text-[#F2F5F2] transition-colors hover:border-[#36D6C5]"
        >
          <Minus className="h-4 w-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() =>
            mapRef.current?.flyTo({
              center: [location.longitude, location.latitude],
              zoom: compact ? 4.4 : 7.0,
              duration: 450,
            })
          }
          aria-label="Center map on selected city"
          title="Center on selected location"
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-[#10171B]/95 text-[#36D6C5] transition-colors hover:border-[#36D6C5]"
        >
          <Crosshair className="h-4 w-4" aria-hidden="true" />
        </button>
        {!compact && (
          <button
            type="button"
            onClick={() =>
              mapRef.current?.flyTo({
                center: [79.0, 22.0],
                zoom: 3.9,
                duration: 500,
              })
            }
            aria-label="Reset view to full India map"
            title="Full India View"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-[#10171B]/95 text-[#A3FF5F] transition-colors hover:border-[#A3FF5F]"
          >
            <Globe2 className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Bottom coordinate & attribution overlay */}
      <div className="pointer-events-none absolute right-3 bottom-3 left-3 z-10 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#89949A]">
        <span className="rounded bg-[#080B0E]/90 px-2 py-1 font-mono tabular-nums text-[#F2F5F2]">
          {location.name}: {location.latitude.toFixed(2)}°, {location.longitude.toFixed(2)}°
        </span>
        <span className="rounded bg-[#080B0E]/90 px-2 py-1">
          MapLibre GL · India Reference Grid · Open-Meteo / OpenAQ v3
        </span>
      </div>
    </div>
  );
}
