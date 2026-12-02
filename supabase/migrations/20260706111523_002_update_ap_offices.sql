/*
# Update Offices for Andhra Pradesh

## Changes
- Update all existing offices to Andhra Pradesh locations
- Change state from Karnataka to Andhra Pradesh
- Update office addresses to AP cities
*/

-- Update existing offices to Andhra Pradesh locations
UPDATE offices SET
  name = 'Sub-Registrar Office - Vijayawada Central',
  address = '123 MG Road, Vijayawada Central',
  district = 'Krishna',
  state = 'Andhra Pradesh',
  pincode = '520001',
  phone = '0866-1234567',
  email = 'vijayawada@sro.ap.gov.in'
WHERE code = 'SRO-BC';

UPDATE offices SET
  name = 'Sub-Registrar Office - Visakhapatnam East',
  address = '456 Beach Road, Visakhapatnam',
  district = 'Visakhapatnam',
  state = 'Andhra Pradesh',
  pincode = '530001',
  phone = '0891-2345678',
  email = 'vizag@sro.ap.gov.in'
WHERE code = 'SRO-BE';

UPDATE offices SET
  name = 'Sub-Registrar Office - Guntur',
  address = '789 Main Road, Guntur',
  district = 'Guntur',
  state = 'Andhra Pradesh',
  pincode = '522001',
  phone = '0863-3456789',
  email = 'guntur@sro.ap.gov.in'
WHERE code = 'SRO-BN';

UPDATE offices SET
  name = 'Sub-Registrar Office - Tirupati',
  address = '321 Temple Road, Tirupati',
  district = 'Chittoor',
  state = 'Andhra Pradesh',
  pincode = '517001',
  phone = '0877-4567890',
  email = 'tirupati@sro.ap.gov.in'
WHERE code = 'SRO-MY';

-- Insert additional AP offices
INSERT INTO offices (name, code, address, district, state, pincode, phone, email)
VALUES
  ('Sub-Registrar Office - Amaravati', 'SRO-AMR', '12 Capital Road, Amaravati', 'Guntur', 'Andhra Pradesh', '522001', '0866-5678901', 'amaravati@sro.ap.gov.in'),
  ('Sub-Registrar Office - Kakinada', 'SRO-KKD', '45 Port Road, Kakinada', 'East Godavari', 'Andhra Pradesh', '533001', '0884-6789012', 'kakinada@sro.ap.gov.in')
ON CONFLICT (code) DO NOTHING;
