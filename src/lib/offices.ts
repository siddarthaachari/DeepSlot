export interface Office {
  id: string;
  name: string;
  code: string;
  address: string;
  district: string;
  state: string;
  pincode: string;
  phone?: string;
  email?: string;
  latitude: number;
  longitude: number;
}

// Small seeded list of offices with coordinates (approximate)
export const offices: Office[] = [
  {
    id: '1',
    name: 'Sub-Registrar Office - Vijayawada Central',
    code: 'SRO-BC',
    address: '123 MG Road, Vijayawada Central',
    district: 'Krishna',
    state: 'Andhra Pradesh',
    pincode: '520001',
    phone: '0866-1234567',
    email: 'vijayawada@sro.ap.gov.in',
    latitude: 16.5062,
    longitude: 80.6480,
  },
  {
    id: '2',
    name: 'Sub-Registrar Office - Visakhapatnam East',
    code: 'SRO-BE',
    address: '456 Beach Road, Visakhapatnam',
    district: 'Visakhapatnam',
    state: 'Andhra Pradesh',
    pincode: '530001',
    phone: '0891-2345678',
    email: 'vizag@sro.ap.gov.in',
    latitude: 17.6868,
    longitude: 83.2185,
  },
  {
    id: '3',
    name: 'Sub-Registrar Office - Guntur',
    code: 'SRO-BN',
    address: '789 Main Road, Guntur',
    district: 'Guntur',
    state: 'Andhra Pradesh',
    pincode: '522001',
    phone: '0863-3456789',
    email: 'guntur@sro.ap.gov.in',
    latitude: 16.3067,
    longitude: 80.4365,
  },
  {
    id: '4',
    name: 'Sub-Registrar Office - Tirupati',
    code: 'SRO-MY',
    address: '321 Temple Road, Tirupati',
    district: 'Chittoor',
    state: 'Andhra Pradesh',
    pincode: '517001',
    phone: '0877-4567890',
    email: 'tirupati@sro.ap.gov.in',
    latitude: 13.6288,
    longitude: 79.4192,
  },
  {
    id: '5',
    name: 'Sub-Registrar Office - Amaravati',
    code: 'SRO-AMR',
    address: '12 Capital Road, Amaravati',
    district: 'Guntur',
    state: 'Andhra Pradesh',
    pincode: '522001',
    phone: '0866-5678901',
    email: 'amaravati@sro.ap.gov.in',
    latitude: 16.5417,
    longitude: 80.5150,
  },
  {
    id: '6',
    name: 'Sub-Registrar Office - Kakinada',
    code: 'SRO-KKD',
    address: '45 Port Road, Kakinada',
    district: 'East Godavari',
    state: 'Andhra Pradesh',
    pincode: '533001',
    phone: '0884-6789012',
    email: 'kakinada@sro.ap.gov.in',
    latitude: 16.9891,
    longitude: 82.2475,
  },
];

export default offices;
