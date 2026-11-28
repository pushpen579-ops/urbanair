import type { AqiStandard } from './types.js';

export type AqiCategoryKey =
  | 'level_1'
  | 'level_2'
  | 'level_3'
  | 'level_4'
  | 'level_5'
  | 'level_6';

export interface AqiCategoryMeta {
  key: AqiCategoryKey;
  standard: AqiStandard;
  standardLabel: string;
  label: string;
  rangeLabel: string;
  color: string;
  textColor: string;
  iconKey: 'shield-check' | 'info' | 'alert-circle' | 'alert-triangle' | 'flame' | 'octagon-alert';
  implication: string;
  fogHex: string;
  bloomTintHex: string;
  fogDensityMultiplier: number;
}

export const US_AQI_CATEGORIES: readonly AqiCategoryMeta[] = [
  {
    key: 'level_1',
    standard: 'us_aqi',
    standardLabel: 'US AQI',
    label: 'Good',
    rangeLabel: '0–50',
    color: '#A3FF5F',
    textColor: '#080B0E',
    iconKey: 'shield-check',
    implication: 'Air quality is satisfactory and poses little or no risk.',
    fogHex: '#0A1216',
    bloomTintHex: '#36D6C5',
    fogDensityMultiplier: 0.78,
  },
  {
    key: 'level_2',
    standard: 'us_aqi',
    standardLabel: 'US AQI',
    label: 'Moderate',
    rangeLabel: '51–100',
    color: '#E7E95A',
    textColor: '#080B0E',
    iconKey: 'info',
    implication: 'Acceptable air quality; a small risk for unusually sensitive individuals.',
    fogHex: '#101518',
    bloomTintHex: '#A3FF5F',
    fogDensityMultiplier: 1.0,
  },
  {
    key: 'level_3',
    standard: 'us_aqi',
    standardLabel: 'US AQI',
    label: 'Unhealthy for Sensitive Groups',
    rangeLabel: '101–150',
    color: '#FFB547',
    textColor: '#080B0E',
    iconKey: 'alert-circle',
    implication: 'Members of sensitive groups may experience health effects.',
    fogHex: '#181410',
    bloomTintHex: '#FFB547',
    fogDensityMultiplier: 1.25,
  },
  {
    key: 'level_4',
    standard: 'us_aqi',
    standardLabel: 'US AQI',
    label: 'Unhealthy',
    rangeLabel: '151–200',
    color: '#FF7043',
    textColor: '#080B0E',
    iconKey: 'alert-triangle',
    implication: 'Some members of the general public may experience health effects.',
    fogHex: '#1D1210',
    bloomTintHex: '#FF7043',
    fogDensityMultiplier: 1.48,
  },
  {
    key: 'level_5',
    standard: 'us_aqi',
    standardLabel: 'US AQI',
    label: 'Very Unhealthy',
    rangeLabel: '201–300',
    color: '#FF5252',
    textColor: '#F2F5F2',
    iconKey: 'flame',
    implication: 'Health alert: risk of health effects is increased for everyone.',
    fogHex: '#201013',
    bloomTintHex: '#FF5252',
    fogDensityMultiplier: 1.72,
  },
  {
    key: 'level_6',
    standard: 'us_aqi',
    standardLabel: 'US AQI',
    label: 'Hazardous',
    rangeLabel: '301+',
    color: '#D946EF',
    textColor: '#F2F5F2',
    iconKey: 'octagon-alert',
    implication: 'Health warning of emergency conditions; entire population is likely affected.',
    fogHex: '#1B0E1D',
    bloomTintHex: '#D946EF',
    fogDensityMultiplier: 1.95,
  },
] as const;

export const EUROPEAN_AQI_CATEGORIES: readonly AqiCategoryMeta[] = [
  {
    key: 'level_1',
    standard: 'european_aqi',
    standardLabel: 'European AQI',
    label: 'Good',
    rangeLabel: '0–20',
    color: '#36D6C5',
    textColor: '#080B0E',
    iconKey: 'shield-check',
    implication: 'Minimal air pollution burden under European Environment Agency bands.',
    fogHex: '#0A1216',
    bloomTintHex: '#36D6C5',
    fogDensityMultiplier: 0.78,
  },
  {
    key: 'level_2',
    standard: 'european_aqi',
    standardLabel: 'European AQI',
    label: 'Fair',
    rangeLabel: '21–40',
    color: '#A3FF5F',
    textColor: '#080B0E',
    iconKey: 'info',
    implication: 'Low pollutant levels; suitable for regular outdoor activities.',
    fogHex: '#0D1417',
    bloomTintHex: '#A3FF5F',
    fogDensityMultiplier: 0.92,
  },
  {
    key: 'level_3',
    standard: 'european_aqi',
    standardLabel: 'European AQI',
    label: 'Moderate',
    rangeLabel: '41–60',
    color: '#E7E95A',
    textColor: '#080B0E',
    iconKey: 'alert-circle',
    implication: 'Moderate particulate or gaseous burden; sensitive groups should monitor symptoms.',
    fogHex: '#151510',
    bloomTintHex: '#E7E95A',
    fogDensityMultiplier: 1.15,
  },
  {
    key: 'level_4',
    standard: 'european_aqi',
    standardLabel: 'European AQI',
    label: 'Poor',
    rangeLabel: '61–80',
    color: '#FFB547',
    textColor: '#080B0E',
    iconKey: 'alert-triangle',
    implication: 'Consider reducing intense outdoor exertion if sensitive to air pollution.',
    fogHex: '#1A130F',
    bloomTintHex: '#FFB547',
    fogDensityMultiplier: 1.38,
  },
  {
    key: 'level_5',
    standard: 'european_aqi',
    standardLabel: 'European AQI',
    label: 'Very Poor',
    rangeLabel: '81–100',
    color: '#FF5252',
    textColor: '#F2F5F2',
    iconKey: 'flame',
    implication: 'Elevated pollution risk; limit prolonged outdoor physical activity.',
    fogHex: '#201013',
    bloomTintHex: '#FF5252',
    fogDensityMultiplier: 1.65,
  },
  {
    key: 'level_6',
    standard: 'european_aqi',
    standardLabel: 'European AQI',
    label: 'Extremely Poor',
    rangeLabel: '101+',
    color: '#D946EF',
    textColor: '#F2F5F2',
    iconKey: 'octagon-alert',
    implication: 'Severe air quality episode; avoid outdoor exertion.',
    fogHex: '#1B0E1D',
    bloomTintHex: '#D946EF',
    fogDensityMultiplier: 1.9,
  },
] as const;

export const NEUTRAL_ATMOSPHERE: Pick<
  AqiCategoryMeta,
  'fogHex' | 'bloomTintHex' | 'fogDensityMultiplier'
> = {
  fogHex: '#080B0E',
  bloomTintHex: '#36D6C5',
  fogDensityMultiplier: 1.0,
};

export function classifyAqi(
  value: number | null | undefined,
  standard: AqiStandard,
): AqiCategoryMeta | null {
  if (value === null || value === undefined || !Number.isFinite(value) || value < 0) {
    return null;
  }

  if (standard === 'us_aqi') {
    if (value <= 50) return US_AQI_CATEGORIES[0];
    if (value <= 100) return US_AQI_CATEGORIES[1];
    if (value <= 150) return US_AQI_CATEGORIES[2];
    if (value <= 200) return US_AQI_CATEGORIES[3];
    if (value <= 300) return US_AQI_CATEGORIES[4];
    return US_AQI_CATEGORIES[5];
  }

  if (value <= 20) return EUROPEAN_AQI_CATEGORIES[0];
  if (value <= 40) return EUROPEAN_AQI_CATEGORIES[1];
  if (value <= 60) return EUROPEAN_AQI_CATEGORIES[2];
  if (value <= 80) return EUROPEAN_AQI_CATEGORIES[3];
  if (value <= 100) return EUROPEAN_AQI_CATEGORIES[4];
  return EUROPEAN_AQI_CATEGORIES[5];
}

export interface CpcbNaqiBand {
  range: string;
  label: string;
  labelHi: string;
  color: string;
  textColor: string;
  healthImpact: string;
}

export const CPCB_NAQI_REFERENCE_BANDS: readonly CpcbNaqiBand[] = [
  {
    range: '0–50',
    label: 'Good',
    labelHi: 'अच्छा',
    color: '#00B050',
    textColor: '#080B0E',
    healthImpact: 'Minimal impact.',
  },
  {
    range: '51–100',
    label: 'Satisfactory',
    labelHi: 'संतोषजनक',
    color: '#92D050',
    textColor: '#080B0E',
    healthImpact: 'May cause minor breathing discomfort to sensitive people.',
  },
  {
    range: '101–200',
    label: 'Moderately Polluted',
    labelHi: 'मध्यम प्रदूषित',
    color: '#FFFF00',
    textColor: '#080B0E',
    healthImpact:
      'May cause breathing discomfort to people with lung disease such as asthma, and discomfort to people with heart disease, children and older adults.',
  },
  {
    range: '201–300',
    label: 'Poor',
    labelHi: 'खराब',
    color: '#FF9900',
    textColor: '#080B0E',
    healthImpact:
      'May cause breathing discomfort to most people on prolonged exposure, and discomfort to people with heart disease with short exposure.',
  },
  {
    range: '301–400',
    label: 'Very Poor',
    labelHi: 'बहुत खराब',
    color: '#FF0000',
    textColor: '#F2F5F2',
    healthImpact:
      'May cause respiratory illness on prolonged exposure; effect is pronounced in people with lung and heart diseases.',
  },
  {
    range: '401–500',
    label: 'Severe',
    labelHi: 'गंभीर',
    color: '#7E0023',
    textColor: '#F2F5F2',
    healthImpact:
      'May affect healthy people and seriously impact those with existing diseases.',
  },
] as const;

export interface PollutantInfo {
  key: 'pm2_5' | 'pm10' | 'nitrogen_dioxide' | 'sulphur_dioxide' | 'ozone' | 'carbon_monoxide' | 'dust';
  symbol: string;
  name: string;
  unit: string;
  summary: string;
  indianSources: string;
  who24hGuideline: string;
}

export const POLLUTANT_INFO: Record<PollutantInfo['key'], PollutantInfo> = {
  pm2_5: {
    key: 'pm2_5',
    symbol: 'PM2.5',
    name: 'Fine Particulate Matter (<= 2.5 µm)',
    unit: 'µg/m³',
    summary:
      'Microscopic inhalable particles smaller than 2.5 micrometres that penetrate deep into the lower respiratory tract and alveoli.',
    indianSources:
      'Vehicle tailpipe exhaust, biomass/wood cooking & winter heating, agricultural residue burning, brick kilns, diesel generators, and secondary aerosols.',
    who24hGuideline: '15 µg/m³ (24-hour WHO 2021 AQG) · 60 µg/m³ (CPCB 24-hour NAAQS)',
  },
  pm10: {
    key: 'pm10',
    symbol: 'PM10',
    name: 'Coarse Particulate Matter (<= 10 µm)',
    unit: 'µg/m³',
    summary:
      'Inhalable coarse particles including crustal dust, pollen fragments, and road abrasion particulates.',
    indianSources:
      'Unpaved road dust resuspension, construction & demolition, arid regional dust storms (e.g. Thar corridor), and industrial crushing.',
    who24hGuideline: '45 µg/m³ (24-hour WHO 2021 AQG) · 100 µg/m³ (CPCB 24-hour NAAQS)',
  },
  nitrogen_dioxide: {
    key: 'nitrogen_dioxide',
    symbol: 'NO2',
    name: 'Nitrogen Dioxide',
    unit: 'µg/m³',
    summary:
      'Reactive traffic-linked gas that irritates airways and acts as a precursor to ground-level ozone and secondary nitrate particles.',
    indianSources:
      'Heavy-duty diesel trucks, urban congestion corridors, thermal power plants, and industrial combustion.',
    who24hGuideline: '25 µg/m³ (24-hour WHO 2021 AQG) · 80 µg/m³ (CPCB 24-hour NAAQS)',
  },
  sulphur_dioxide: {
    key: 'sulphur_dioxide',
    symbol: 'SO2',
    name: 'Sulphur Dioxide',
    unit: 'µg/m³',
    summary:
      'Colourless gas formed from burning sulphur-containing fuels; irritates mucous membranes and forms fine sulphate haze.',
    indianSources:
      'Coal-fired power stations, metal smelting, refineries, and high-sulphur industrial boilers.',
    who24hGuideline: '40 µg/m³ (24-hour WHO 2021 AQG) · 80 µg/m³ (CPCB 24-hour NAAQS)',
  },
  ozone: {
    key: 'ozone',
    symbol: 'O3',
    name: 'Ground-Level Ozone',
    unit: 'µg/m³',
    summary:
      'Secondary photochemical oxidant formed in sunlight from NOx and volatile organic compounds; typically peaks in warm afternoons.',
    indianSources:
      'Sunlight reactions involving urban vehicle emissions, solvent vapours, and regional transport downwind of metros.',
    who24hGuideline: '100 µg/m³ (8-hour WHO 2021 AQG) · 100 µg/m³ (CPCB 8-hour NAAQS)',
  },
  carbon_monoxide: {
    key: 'carbon_monoxide',
    symbol: 'CO',
    name: 'Carbon Monoxide',
    unit: 'µg/m³',
    summary:
      'Odourless gas produced by incomplete fuel combustion that impairs oxygen delivery in the bloodstream at elevated concentrations.',
    indianSources:
      'Idling two-wheelers and cars in congested intersections, poorly ventilated biomass stoves, and waste burning.',
    who24hGuideline: '4,000 µg/m³ / 4 mg/m³ (24-hour WHO 2021 AQG) · 2 mg/m³ (CPCB 8-hour)',
  },
  dust: {
    key: 'dust',
    symbol: 'Dust',
    name: 'Mineral & Desert Dust (Modelled)',
    unit: 'µg/m³',
    summary:
      'Suspended mineral dust mass simulated in Copernicus CAMS Global atmospheric composition grids.',
    indianSources:
      'Pre-monsoon winds across Rajasthan/Thar desert and dry alluvial plains.',
    who24hGuideline: 'Component of PM10 / PM2.5 particulate budgets',
  },
};

