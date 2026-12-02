import { useState, useEffect } from 'react';
import { MapPin, Navigation, RefreshCw } from 'lucide-react';
import offices, { Office } from '../lib/offices';

interface LocationState {
  latitude: number | null;
  longitude: number | null;
  city: string | null;
  loading: boolean;
  error: string | null;
}

export default function LocationAccess() {
  const [location, setLocation] = useState<LocationState>({
    latitude: null,
    longitude: null,
    city: null,
    loading: false,
    error: null,
  });
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    // Try to get location on mount
    requestLocation();
  }, []);

  const requestLocation = () => {
    setLocation((prev) => ({ ...prev, loading: true, error: null }));

    if (!navigator.geolocation) {
      setLocation((prev) => ({
        ...prev,
        loading: false,
        error: 'Geolocation is not supported by your browser',
      }));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;

        // Try to get city name using reverse geocoding
        let city = null;
        try {
          const response = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=10&addressdetails=1`
          );
          const data = await response.json();
          city = data.address?.city || data.address?.town || data.address?.district || null;
        } catch (e) {
          console.log('Reverse geocoding failed, using coordinates');
        }

        setLocation({
          latitude,
          longitude,
          city,
          loading: false,
          error: null,
        });
      },
      (error) => {
        let errorMessage = 'Unable to get your location';
        switch (error.code) {
          case error.PERMISSION_DENIED:
            errorMessage = 'Location permission denied. Click to enable.';
            break;
          case error.POSITION_UNAVAILABLE:
            errorMessage = 'Location information unavailable';
            break;
          case error.TIMEOUT:
            errorMessage = 'Location request timed out';
            break;
        }
        setLocation((prev) => ({
          ...prev,
          loading: false,
          error: errorMessage,
        }));
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 300000, // Cache for 5 minutes
      }
    );
  };

  const formatCoordinates = (lat: number, lon: number) => {
    const latDir = lat >= 0 ? 'N' : 'S';
    const lonDir = lon >= 0 ? 'E' : 'W';
    return `${Math.abs(lat).toFixed(4)}° ${latDir}, ${Math.abs(lon).toFixed(4)}° ${lonDir}`;
  };

  const haversine = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const toRad = (v: number) => (v * Math.PI) / 180;
    const R = 6371; // km
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  const nearestOffices = (lat: number, lon: number, limit = 5): (Office & { distance_km: number })[] => {
    return offices
      .map((o) => ({ ...o, distance_km: parseFloat(haversine(lat, lon, o.latitude, o.longitude).toFixed(2)) }))
      .sort((a, b) => a.distance_km - b.distance_km)
      .slice(0, limit);
  };

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`flex items-center gap-2 px-3 py-2 rounded-lg transition-all duration-300 ${
          location.error
            ? 'bg-warning-50 text-warning-700 hover:bg-warning-100 dark:bg-warning-900/20 dark:text-warning-400'
            : location.city
            ? 'bg-success-50 text-success-700 hover:bg-success-100 dark:bg-success-600/20 dark:text-success-400'
            : 'bg-secondary-100 text-secondary-700 hover:bg-secondary-200 dark:bg-secondary-800 dark:text-secondary-300'
        }`}
      >
        {location.loading ? (
          <RefreshCw className="w-4 h-4 animate-spin" />
        ) : location.error ? (
          <MapPin className="w-4 h-4" />
        ) : (
          <Navigation className="w-4 h-4" />
        )}
        <span className="text-sm font-medium hidden sm:inline">
          {location.loading
            ? 'Detecting...'
            : location.city
            ? location.city
            : location.error
            ? 'Enable Location'
            : 'Get Location'}
        </span>
        <span className="text-sm font-medium sm:hidden">
          {location.loading ? '...' : location.city?.substring(0, 3) || <MapPin className="w-4 h-4" />}
        </span>
      </button>

      {/* Dropdown */}
      {isOpen && (
        <div className="absolute right-0 top-full mt-2 w-72 bg-white dark:bg-secondary-900 rounded-xl shadow-xl border border-secondary-200 dark:border-secondary-700 p-4 z-50">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold text-secondary-900 dark:text-white">Your Location</h3>
            <button
              onClick={requestLocation}
              disabled={location.loading}
              className="p-1.5 rounded-lg hover:bg-secondary-100 dark:hover:bg-secondary-800 transition-colors"
            >
              <RefreshCw className={`w-4 h-4 text-secondary-500 ${location.loading ? 'animate-spin' : ''}`} />
            </button>
          </div>

          {location.error ? (
            <div className="text-center py-3">
              <MapPin className="w-8 h-8 text-warning-500 mx-auto mb-2" />
              <p className="text-sm text-secondary-600 dark:text-secondary-400">{location.error}</p>
              <button
                onClick={requestLocation}
                className="mt-3 text-sm text-primary-600 hover:text-primary-700 dark:text-primary-400 font-medium"
              >
                Try Again
              </button>
            </div>
          ) : location.latitude && location.longitude ? (
            <div className="space-y-3">
              {location.city && (
                <div className="flex items-center gap-2 p-3 rounded-lg bg-success-50 dark:bg-success-600/10">
                  <MapPin className="w-5 h-5 text-success-600 dark:text-success-400" />
                  <span className="font-medium text-success-700 dark:text-success-400">{location.city}</span>
                </div>
              )}
              <div className="text-center">
                <p className="text-xs text-secondary-500 dark:text-secondary-400 mb-1">Coordinates</p>
                <p className="text-sm font-mono text-secondary-700 dark:text-secondary-300">
                  {formatCoordinates(location.latitude, location.longitude)}
                </p>
              </div>
              <div className="p-3 rounded-lg bg-primary-50 dark:bg-primary-900/20">
                <p className="text-xs text-primary-700 dark:text-primary-400 text-center">
                  Showing nearest offices based on your location
                </p>
                </div>

                {/* Nearest offices list */}
                <div className="mt-3 space-y-2">
                  {location.latitude && location.longitude && (
                    nearestOffices(location.latitude, location.longitude).map((office) => (
                      <div key={office.id} className="flex items-start gap-3 p-3 rounded-lg border border-secondary-100 dark:border-secondary-800">
                        <div className="flex-1">
                          <div className="flex items-center justify-between">
                            <div>
                              <div className="font-medium text-sm">{office.name}</div>
                              <div className="text-xs text-secondary-500">{office.address}</div>
                            </div>
                            <div className="text-right">
                              <div className="text-sm font-semibold">{office.distance_km} km</div>
                              <div className="text-xs text-secondary-500">{office.district}</div>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
            </div>
          ) : (
            <div className="text-center py-3">
              <Navigation className="w-8 h-8 text-secondary-400 mx-auto mb-2" />
              <p className="text-sm text-secondary-600 dark:text-secondary-400 mb-3">
                Click to detect your location
              </p>
              <button
                onClick={requestLocation}
                className="btn-primary text-sm"
              >
                Detect Location
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
