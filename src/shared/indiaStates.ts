import type { GeocodeLocation } from './types.js';

export interface IndianStateOrUT {
  code: string;
  nameEn: string;
  nameHi: string;
  type: 'state' | 'ut';
  defaultSearchCity: string;
}

/**
 * Official list of 28 States and 8 Union Territories of India (india.gov.in).
 */
export const INDIA_STATES_AND_UTS: readonly IndianStateOrUT[] = [
  // 28 States
  { code: 'AP', nameEn: 'Andhra Pradesh', nameHi: 'आंध्र प्रदेश', type: 'state', defaultSearchCity: 'Visakhapatnam' },
  { code: 'AR', nameEn: 'Arunachal Pradesh', nameHi: 'अरुणाचल प्रदेश', type: 'state', defaultSearchCity: 'Tawang' },
  { code: 'AS', nameEn: 'Assam', nameHi: 'असम', type: 'state', defaultSearchCity: 'Guwahati' },
  { code: 'BR', nameEn: 'Bihar', nameHi: 'बिहार', type: 'state', defaultSearchCity: 'Patna' },
  { code: 'CT', nameEn: 'Chhattisgarh', nameHi: 'छत्तीसगढ़', type: 'state', defaultSearchCity: 'Raipur' },
  { code: 'GA', nameEn: 'Goa', nameHi: 'गोवा', type: 'state', defaultSearchCity: 'Panaji' },
  { code: 'GJ', nameEn: 'Gujarat', nameHi: 'गुजरात', type: 'state', defaultSearchCity: 'Ahmedabad' },
  { code: 'HR', nameEn: 'Haryana', nameHi: 'हरियाणा', type: 'state', defaultSearchCity: 'Gurugram' },
  { code: 'HP', nameEn: 'Himachal Pradesh', nameHi: 'हिमाचल प्रदेश', type: 'state', defaultSearchCity: 'Shimla' },
  { code: 'JH', nameEn: 'Jharkhand', nameHi: 'झारखंड', type: 'state', defaultSearchCity: 'Ranchi' },
  { code: 'KA', nameEn: 'Karnataka', nameHi: 'कर्नाटक', type: 'state', defaultSearchCity: 'Bengaluru' },
  { code: 'KL', nameEn: 'Kerala', nameHi: 'केरल', type: 'state', defaultSearchCity: 'Kochi' },
  { code: 'MP', nameEn: 'Madhya Pradesh', nameHi: 'मध्य प्रदेश', type: 'state', defaultSearchCity: 'Bhopal' },
  { code: 'MH', nameEn: 'Maharashtra', nameHi: 'महाराष्ट्र', type: 'state', defaultSearchCity: 'Mumbai' },
  { code: 'MN', nameEn: 'Manipur', nameHi: 'मणिपुर', type: 'state', defaultSearchCity: 'Imphal' },
  { code: 'ML', nameEn: 'Meghalaya', nameHi: 'मेघालय', type: 'state', defaultSearchCity: 'Shillong' },
  { code: 'MZ', nameEn: 'Mizoram', nameHi: 'मिज़ोरम', type: 'state', defaultSearchCity: 'Aizawl' },
  { code: 'NL', nameEn: 'Nagaland', nameHi: 'नागालैंड', type: 'state', defaultSearchCity: 'Kohima' },
  { code: 'OR', nameEn: 'Odisha', nameHi: 'ओडिशा', type: 'state', defaultSearchCity: 'Bhubaneswar' },
  { code: 'PB', nameEn: 'Punjab', nameHi: 'पंजाब', type: 'state', defaultSearchCity: 'Amritsar' },
  { code: 'RJ', nameEn: 'Rajasthan', nameHi: 'राजस्थान', type: 'state', defaultSearchCity: 'Jaipur' },
  { code: 'SK', nameEn: 'Sikkim', nameHi: 'सिक्किम', type: 'state', defaultSearchCity: 'Gangtok' },
  { code: 'TN', nameEn: 'Tamil Nadu', nameHi: 'तमिलनाडु', type: 'state', defaultSearchCity: 'Chennai' },
  { code: 'TG', nameEn: 'Telangana', nameHi: 'तेलंगाना', type: 'state', defaultSearchCity: 'Hyderabad' },
  { code: 'TR', nameEn: 'Tripura', nameHi: 'त्रिपुरा', type: 'state', defaultSearchCity: 'Agartala' },
  { code: 'UP', nameEn: 'Uttar Pradesh', nameHi: 'उत्तर प्रदेश', type: 'state', defaultSearchCity: 'Lucknow' },
  { code: 'UT', nameEn: 'Uttarakhand', nameHi: 'उत्तराखंड', type: 'state', defaultSearchCity: 'Dehradun' },
  { code: 'WB', nameEn: 'West Bengal', nameHi: 'पश्चिम बंगाल', type: 'state', defaultSearchCity: 'Kolkata' },
  // 8 Union Territories
  { code: 'AN', nameEn: 'Andaman and Nicobar Islands', nameHi: 'अंडमान और निकोबार द्वीप समूह', type: 'ut', defaultSearchCity: 'Port Blair' },
  { code: 'CH', nameEn: 'Chandigarh', nameHi: 'चंडीगढ़', type: 'ut', defaultSearchCity: 'Chandigarh' },
  { code: 'DN', nameEn: 'Dadra and Nagar Haveli and Daman and Diu', nameHi: 'दादरा और नगर हवेली और दमन और दीव', type: 'ut', defaultSearchCity: 'Daman' },
  { code: 'DL', nameEn: 'Delhi', nameHi: 'दिल्ली', type: 'ut', defaultSearchCity: 'Delhi' },
  { code: 'JK', nameEn: 'Jammu and Kashmir', nameHi: 'जम्मू और कश्मीर', type: 'ut', defaultSearchCity: 'Srinagar' },
  { code: 'LA', nameEn: 'Ladakh', nameHi: 'लद्दाख', type: 'ut', defaultSearchCity: 'Leh' },
  { code: 'LD', nameEn: 'Lakshadweep', nameHi: 'लक्षद्वीप', type: 'ut', defaultSearchCity: 'Kavaratti' },
  { code: 'PY', nameEn: 'Puducherry', nameHi: 'पुदुचेरी', type: 'ut', defaultSearchCity: 'Puducherry' },
] as const;

export const INDIA_DEFAULT_LOCATION: GeocodeLocation = {
  id: 1269515,
  name: 'Jaipur',
  latitude: 26.92,
  longitude: 75.79,
  elevation: 435,
  country_code: 'IN',
  country: 'India',
  admin1: 'Rajasthan',
  timezone: 'Asia/Kolkata',
};

export const INDIA_VERIFIED_PRESETS: Record<
  'jaipur' | 'delhi' | 'chennai' | 'tawang',
  GeocodeLocation
> = {
  jaipur: INDIA_DEFAULT_LOCATION,
  delhi: {
    id: 1273294,
    name: 'Delhi',
    latitude: 28.65,
    longitude: 77.23,
    elevation: 216,
    country_code: 'IN',
    country: 'India',
    admin1: 'Delhi',
    timezone: 'Asia/Kolkata',
  },
  chennai: {
    id: 1264527,
    name: 'Chennai',
    latitude: 13.09,
    longitude: 80.28,
    elevation: 14,
    country_code: 'IN',
    country: 'India',
    admin1: 'Tamil Nadu',
    timezone: 'Asia/Kolkata',
  },
  tawang: {
    id: 1254834,
    name: 'Tawang',
    latitude: 27.59,
    longitude: 91.87,
    elevation: 2925,
    country_code: 'IN',
    country: 'India',
    admin1: 'Arunachal Pradesh',
    timezone: 'Asia/Kolkata',
  },
};

export function isWithinIndiaBounds(lat: number, lon: number): boolean {
  return lat >= 6.5 && lat <= 37.6 && lon >= 68.0 && lon <= 97.5;
}

export function isCoastalIndianCity(lat: number, lon: number): boolean {
  // Approximate peninsular coastline zones for IMD heat threshold distinction
  return lat < 21.8 && (lon < 74.5 || lon > 79.2 || lat < 11.5);
}

export function isHillyIndianLocation(elevation?: number | null): boolean {
  return typeof elevation === 'number' && elevation >= 900;
}
