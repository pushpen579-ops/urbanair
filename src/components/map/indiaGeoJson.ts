import type { GeoJSON } from 'geojson';

/**
 * Simplified reference outline of India mainland & island territories (Natural Earth 1:50m scale)
 * used as an always-available offline-safe dark cartographic reference layer in MapLibre GL JS.
 */
export const INDIA_OUTLINE_GEOJSON: GeoJSON.FeatureCollection = {
  type: 'FeatureCollection',
  features: [
    {
      type: 'Feature',
      properties: { name: 'India Mainland Reference Outline' },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [68.18, 23.63],
            [68.6, 22.8],
            [69.0, 22.2],
            [70.1, 21.0],
            [71.1, 20.7],
            [72.2, 21.6],
            [72.8, 20.1],
            [72.85, 19.0],
            [73.2, 17.5],
            [73.7, 15.6],
            [74.4, 14.3],
            [74.8, 12.8],
            [75.4, 11.7],
            [76.2, 10.0],
            [76.9, 8.5],
            [77.55, 8.08],
            [78.2, 8.8],
            [79.2, 9.3],
            [79.85, 10.3],
            [79.82, 11.9],
            [80.28, 13.08],
            [80.15, 14.6],
            [80.8, 15.9],
            [82.2, 16.9],
            [83.3, 17.7],
            [84.7, 19.0],
            [85.8, 19.8],
            [87.0, 21.2],
            [88.1, 21.6],
            [89.0, 21.7],
            [88.9, 23.2],
            [88.3, 24.4],
            [88.9, 25.4],
            [89.8, 26.0],
            [89.9, 25.2],
            [91.5, 25.1],
            [92.4, 24.9],
            [92.3, 23.7],
            [91.2, 23.4],
            [91.8, 22.9],
            [92.8, 22.0],
            [93.3, 22.9],
            [93.1, 24.0],
            [94.3, 24.3],
            [94.7, 25.6],
            [95.2, 26.6],
            [96.1, 27.1],
            [97.35, 28.0],
            [96.6, 29.1],
            [95.3, 29.3],
            [93.9, 28.5],
            [92.6, 27.9],
            [91.6, 27.8],
            [91.6, 26.9],
            [89.8, 26.7],
            [88.8, 27.1],
            [88.6, 28.0],
            [88.0, 27.8],
            [88.1, 26.6],
            [86.7, 26.5],
            [85.1, 26.8],
            [83.9, 27.4],
            [82.2, 27.8],
            [81.1, 28.4],
            [80.1, 28.9],
            [80.2, 30.1],
            [79.1, 31.1],
            [78.4, 32.1],
            [79.0, 32.8],
            [78.8, 33.8],
            [77.8, 35.4],
            [76.1, 35.8],
            [74.5, 36.8],
            [73.8, 35.2],
            [74.1, 34.1],
            [74.1, 33.1],
            [74.9, 32.5],
            [75.3, 32.0],
            [74.4, 31.2],
            [73.9, 30.2],
            [72.8, 29.1],
            [71.1, 28.0],
            [70.2, 27.6],
            [69.5, 26.8],
            [70.5, 25.7],
            [71.0, 24.7],
            [69.3, 24.2],
            [68.18, 23.63],
          ],
        ],
      },
    },
    {
      type: 'Feature',
      properties: { name: 'Andaman & Nicobar Corridor' },
      geometry: {
        type: 'LineString',
        coordinates: [
          [92.75, 13.5],
          [92.73, 12.2],
          [92.74, 11.62],
          [92.5, 10.6],
          [92.8, 9.1],
          [93.8, 7.0],
        ],
      },
    },
    {
      type: 'Feature',
      properties: { name: 'Lakshadweep Archipelago' },
      geometry: {
        type: 'LineString',
        coordinates: [
          [72.2, 11.6],
          [72.6, 10.6],
          [73.0, 8.3],
        ],
      },
    },
  ],
};

export function buildLatLonGraticule(): GeoJSON.FeatureCollection {
  const features: GeoJSON.Feature[] = [];
  for (let lat = 5; lat <= 40; lat += 5) {
    features.push({
      type: 'Feature',
      properties: { label: `${lat}°N` },
      geometry: {
        type: 'LineString',
        coordinates: [
          [65, lat],
          [100, lat],
        ],
      },
    });
  }
  for (let lon = 65; lon <= 100; lon += 5) {
    features.push({
      type: 'Feature',
      properties: { label: `${lon}°E` },
      geometry: {
        type: 'LineString',
        coordinates: [
          [lon, 5],
          [lon, 40],
        ],
      },
    });
  }
  return { type: 'FeatureCollection', features };
}

export function buildCamsCellGeoJson(
  modelLat: number,
  modelLon: number,
  halfStepDeg: number,
  color: string,
  aqi: number | null,
): GeoJSON.FeatureCollection {
  return {
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        properties: { color, aqi },
        geometry: {
          type: 'Polygon',
          coordinates: [
            [
              [modelLon - halfStepDeg, modelLat - halfStepDeg],
              [modelLon + halfStepDeg, modelLat - halfStepDeg],
              [modelLon + halfStepDeg, modelLat + halfStepDeg],
              [modelLon - halfStepDeg, modelLat + halfStepDeg],
              [modelLon - halfStepDeg, modelLat - halfStepDeg],
            ],
          ],
        },
      },
    ],
  };
}
