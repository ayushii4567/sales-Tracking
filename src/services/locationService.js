// High-Precision Geolocation Service for Field Sales Verification
// Implements multi-sample GPS refinement, hardware GPS lock, accuracy filtering & progressive stabilization

export async function getCurrentBrowserLocation({
  targetAccuracy = 25, // meters: stop sampling once accuracy reaches <= 25m
  maxWaitTime = 7000,   // ms: sample up to 7 seconds to let device GPS triangulate
  onProgress = null     // optional callback for live accuracy updates: ({ currentAccuracy, bestAccuracy, isRefining })
} = {}) {
  if (!navigator.geolocation) {
    return {
      success: false,
      error: 'Geolocation is not supported by your browser.',
      code: 'UNSUPPORTED'
    };
  }

  return new Promise((resolve) => {
    let bestPosition = null;
    let watchId = null;
    let timerId = null;
    let hasResolved = false;

    const cleanup = () => {
      if (watchId !== null) {
        navigator.geolocation.clearWatch(watchId);
        watchId = null;
      }
      if (timerId !== null) {
        clearTimeout(timerId);
        timerId = null;
      }
    };

    const finish = () => {
      if (hasResolved) return;
      hasResolved = true;
      cleanup();

      if (bestPosition) {
        const accuracy = Math.round(bestPosition.coords.accuracy);
        resolve({
          success: true,
          latitude: bestPosition.coords.latitude,
          longitude: bestPosition.coords.longitude,
          accuracy,
          isSimulated: false,
          timestamp: new Date().toISOString(),
          statusText: accuracy <= 25 ? 'High-Precision GPS Lock' : 'GPS Coordinates Captured'
        });
      } else {
        resolve({
          success: false,
          error: 'Could not obtain a reliable GPS reading. Please ensure device location is on.',
          code: 'NO_POSITION'
        });
      }
    };

    const options = {
      enableHighAccuracy: true,
      timeout: maxWaitTime,
      maximumAge: 0 // Never use cached/stale Wi-Fi/IP location
    };

    // Watch position allows mobile and laptop GPS hardware to warm up and triangulate tighter fixes
    watchId = navigator.geolocation.watchPosition(
      (position) => {
        const currentAccuracy = position.coords.accuracy;

        if (!bestPosition || currentAccuracy < bestPosition.coords.accuracy) {
          bestPosition = position;
        }

        if (onProgress) {
          onProgress({
            currentAccuracy: Math.round(currentAccuracy),
            bestAccuracy: Math.round(bestPosition.coords.accuracy),
            isRefining: true
          });
        }

        // If we acquired high precision (under 25 meters), lock it immediately
        if (currentAccuracy <= targetAccuracy) {
          finish();
        }
      },
      (error) => {
        let errorMsg = 'Unable to retrieve location.';
        let code = 'ERROR';

        switch (error.code) {
          case error.PERMISSION_DENIED:
            errorMsg = 'GPS location permission denied. Please enable location permissions in browser/device settings.';
            code = 'PERMISSION_DENIED';
            break;
          case error.POSITION_UNAVAILABLE:
            errorMsg = 'GPS signal unavailable on this device. Please step near a window or check location settings.';
            code = 'POSITION_UNAVAILABLE';
            break;
          case error.TIMEOUT:
            errorMsg = 'Location request timed out. Please check device GPS/network.';
            code = 'TIMEOUT';
            break;
          default:
            errorMsg = error.message || 'Unknown location error.';
        }

        // If we already received at least one fix before timeout/error, accept the best one
        if (bestPosition) {
          finish();
        } else {
          hasResolved = true;
          cleanup();
          resolve({ success: false, error: errorMsg, code });
        }
      },
      options
    );

    // Timeout fallback: after maxWaitTime, resolve with the best reading obtained so far
    timerId = setTimeout(() => {
      finish();
    }, maxWaitTime);
  });
}
