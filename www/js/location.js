/**
 * FitTracker Pro - Location Services Module
 * Handles GPS tracking, route recording, and gym location management
 */

// Location state
let locationState = {
    currentPosition: null,
    isTracking: false,
    routePoints: [],
    routeStartTime: null,
    routeDistance: 0,
    watchId: null,
    savedLocations: []
};

// Location tracking options
const locationOptions = {
    enableHighAccuracy: true,
    timeout: 10000,
    maximumAge: 300000 // 5 minutes
};

/**
 * Initialize location module
 */
function initializeLocationTab() {
    loadSavedLocations();
    updateLocationDisplay();
    setupLocationEventListeners();
    checkLocationPermissions();
}

/**
 * Setup location-specific event listeners
 */
function setupLocationEventListeners() {
    // Get current location button
    const getCurrentLocationBtn = document.getElementById('getCurrentLocationBtn');
    if (getCurrentLocationBtn) {
        getCurrentLocationBtn.addEventListener('click', getCurrentLocation);
    }
    
    // Route tracking buttons
    const startRouteBtn = document.getElementById('startRouteBtn');
    const stopRouteBtn = document.getElementById('stopRouteBtn');
    
    if (startRouteBtn) {
        startRouteBtn.addEventListener('click', startRouteTracking);
    }
    
    if (stopRouteBtn) {
        stopRouteBtn.addEventListener('click', stopRouteTracking);
    }
    
    // Save location events
    document.addEventListener('click', function(e) {
        if (e.target.classList.contains('save-location-btn')) {
            saveCurrentLocation();
        }
        
        if (e.target.classList.contains('delete-location-btn')) {
            const locationId = parseInt(e.target.dataset.locationId);
            deleteSavedLocation(locationId);
        }
        
        if (e.target.classList.contains('navigate-to-btn')) {
            const locationId = parseInt(e.target.dataset.locationId);
            navigateToLocation(locationId);
        }
    });
}

/**
 * Check location permissions
 */
function checkLocationPermissions() {
    if (!navigator.geolocation) {
        showLocationError('Geolocation is not supported by this device');
        return;
    }
    
    // Test location access
    navigator.geolocation.getCurrentPosition(
        function(position) {
            console.log('Location permissions granted');
            locationState.currentPosition = position;
            updateLocationDisplay();
        },
        function(error) {
            handleLocationError(error);
        },
        { timeout: 5000, maximumAge: 600000 }
    );
}

/**
 * Get current location
 */
function getCurrentLocation() {
    if (!navigator.geolocation) {
        showLocationError('Geolocation not supported');
        return;
    }
    
    // Show loading state
    const btn = document.getElementById('getCurrentLocationBtn');
    const originalText = btn.innerHTML;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Getting Location...';
    btn.disabled = true;
    
    navigator.geolocation.getCurrentPosition(
        function(position) {
            locationState.currentPosition = position;
            updateLocationDisplay();
            showMessage('Location updated successfully!', 'success');
            
            // Provide haptic feedback
            if (navigator.vibrate) {
                navigator.vibrate(100);
            }
            
            // Reset button
            btn.innerHTML = originalText;
            btn.disabled = false;
        },
        function(error) {
            handleLocationError(error);
            
            // Reset button
            btn.innerHTML = originalText;
            btn.disabled = false;
        },
        locationOptions
    );
}

/**
 * Update location display
 */
function updateLocationDisplay() {
    const locationInfo = document.getElementById('locationInfo');
    if (!locationInfo) return;
    
    if (!locationState.currentPosition) {
        locationInfo.innerHTML = `
            <div class="text-center">
                <i class="fas fa-map-marker-alt fa-2x text-muted mb-2"></i>
                <p class="text-muted">Location not available</p>
                <small class="text-muted">Tap "Get Location" to enable location services</small>
            </div>
        `;
        return;
    }
    
    const position = locationState.currentPosition;
    const lat = position.coords.latitude.toFixed(6);
    const lng = position.coords.longitude.toFixed(6);
    const accuracy = Math.round(position.coords.accuracy);
    const timestamp = new Date(position.timestamp).toLocaleTimeString();
    
    locationInfo.innerHTML = `
        <div class="location-details">
            <div class="location-status">
                <i class="fas fa-map-marker-alt text-success"></i>
                <strong>Location Found</strong>
            </div>
            <div class="location-coords">
                <small>Lat: ${lat}, Lng: ${lng}</small>
            </div>
            <div class="location-meta">
                <small class="text-muted">
                    Accuracy: ±${accuracy}m | Updated: ${timestamp}
                </small>
            </div>
            <div class="location-actions mt-3">
                <button class="btn btn-sm btn-primary save-location-btn">
                    <i class="fas fa-bookmark"></i> Save as Gym
                </button>
                <button class="btn btn-sm btn-outline-secondary" onclick="openInMaps()">
                    <i class="fas fa-external-link-alt"></i> Open in Maps
                </button>
            </div>
        </div>
    `;
}

/**
 * Start route tracking
 */
function startRouteTracking() {
    if (locationState.isTracking) return;
    
    if (!navigator.geolocation) {
        showLocationError('Geolocation not supported');
        return;
    }
    
    locationState.isTracking = true;
    locationState.routePoints = [];
    locationState.routeStartTime = Date.now();
    locationState.routeDistance = 0;
    
    // Start watching position
    locationState.watchId = navigator.geolocation.watchPosition(
        function(position) {
            addRoutePoint(position);
        },
        function(error) {
            console.error('Route tracking error:', error);
            stopRouteTracking();
            handleLocationError(error);
        },
        {
            enableHighAccuracy: true,
            timeout: 10000,
            maximumAge: 5000
        }
    );
    
    // Update UI
    document.getElementById('startRouteBtn').classList.add('d-none');
    document.getElementById('stopRouteBtn').classList.remove('d-none');
    
    updateRouteDisplay();
    showMessage('Route tracking started!', 'success');
    
    // Provide haptic feedback
    if (navigator.vibrate) {
        navigator.vibrate([100, 50, 100]);
    }
}

/**
 * Stop route tracking
 */
function stopRouteTracking() {
    if (!locationState.isTracking) return;
    
    locationState.isTracking = false;
    
    // Stop watching position
    if (locationState.watchId) {
        navigator.geolocation.clearWatch(locationState.watchId);
        locationState.watchId = null;
    }
    
    // Save route if significant
    if (locationState.routePoints.length > 5 && locationState.routeDistance > 100) {
        saveRoute();
    }
    
    // Update UI
    document.getElementById('startRouteBtn').classList.remove('d-none');
    document.getElementById('stopRouteBtn').classList.add('d-none');
    
    updateRouteDisplay();
    showMessage('Route tracking stopped!', 'info');
    
    // Provide haptic feedback
    if (navigator.vibrate) {
        navigator.vibrate([200, 100, 200]);
    }
}

/**
 * Add point to current route
 */
function addRoutePoint(position) {
    const newPoint = {
        lat: position.coords.latitude,
        lng: position.coords.longitude,
        timestamp: position.timestamp,
        accuracy: position.coords.accuracy
    };
    
    // Calculate distance from last point
    if (locationState.routePoints.length > 0) {
        const lastPoint = locationState.routePoints[locationState.routePoints.length - 1];
        const distance = calculateDistance(lastPoint, newPoint);
        
        // Only add point if moved significantly (more than 10 meters)
        if (distance > 10) {
            locationState.routeDistance += distance;
            locationState.routePoints.push(newPoint);
            updateRouteDisplay();
        }
    } else {
        locationState.routePoints.push(newPoint);
    }
}

/**
 * Calculate distance between two points using Haversine formula
 */
function calculateDistance(point1, point2) {
    const R = 6371000; // Earth's radius in meters
    const dLat = (point2.lat - point1.lat) * Math.PI / 180;
    const dLng = (point2.lng - point1.lng) * Math.PI / 180;
    
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
              Math.cos(point1.lat * Math.PI / 180) * Math.cos(point2.lat * Math.PI / 180) *
              Math.sin(dLng / 2) * Math.sin(dLng / 2);
    
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
}

/**
 * Update route display
 */
function updateRouteDisplay() {
    const routeInfo = document.getElementById('routeInfo');
    if (!routeInfo) return;
    
    if (!locationState.isTracking && locationState.routePoints.length === 0) {
        routeInfo.innerHTML = '<p class="text-muted">No active route tracking</p>';
        return;
    }
    
    const duration = locationState.routeStartTime ? 
        Math.floor((Date.now() - locationState.routeStartTime) / 1000) : 0;
    
    const distance = locationState.routeDistance;
    const points = locationState.routePoints.length;
    const pace = duration > 0 && distance > 0 ? 
        (duration / 60) / (distance / 1000) : 0; // minutes per km
    
    routeInfo.innerHTML = `
        <div class="route-stats">
            <div class="route-stat">
                <span class="route-stat-label">Status</span>
                <span class="route-stat-value ${locationState.isTracking ? 'text-success' : 'text-muted'}">
                    ${locationState.isTracking ? 'Tracking' : 'Stopped'}
                </span>
            </div>
            <div class="route-stat">
                <span class="route-stat-label">Distance</span>
                <span class="route-stat-value">${(distance / 1000).toFixed(2)} km</span>
            </div>
            <div class="route-stat">
                <span class="route-stat-label">Duration</span>
                <span class="route-stat-value">${formatDuration(duration)}</span>
            </div>
            <div class="route-stat">
                <span class="route-stat-label">Points</span>
                <span class="route-stat-value">${points}</span>
            </div>
            ${pace > 0 ? `
                <div class="route-stat">
                    <span class="route-stat-label">Pace</span>
                    <span class="route-stat-value">${pace.toFixed(2)} min/km</span>
                </div>
            ` : ''}
        </div>
    `;
}

/**
 * Format duration in MM:SS format
 */
function formatDuration(seconds) {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`;
}

/**
 * Save current route
 */
function saveRoute() {
    const route = {
        id: Date.now(),
        points: locationState.routePoints,
        distance: locationState.routeDistance,
        duration: Math.floor((Date.now() - locationState.routeStartTime) / 1000),
        startTime: locationState.routeStartTime,
        endTime: Date.now(),
        date: new Date().toLocaleDateString()
    };
    
    const routes = getSavedRoutes();
    routes.push(route);
    localStorage.setItem('savedRoutes', JSON.stringify(routes));
    
    showMessage(`Route saved! Distance: ${(route.distance / 1000).toFixed(2)} km`, 'success');
}

/**
 * Get saved routes
 */
function getSavedRoutes() {
    const routes = localStorage.getItem('savedRoutes');
    return routes ? JSON.parse(routes) : [];
}

/**
 * Save current location as gym
 */
function saveCurrentLocation() {
    if (!locationState.currentPosition) {
        showMessage('No current location available', 'error');
        return;
    }
    
    const name = prompt('Enter gym name:');
    if (!name) return;
    
    const location = {
        id: Date.now(),
        name: name.trim(),
        lat: locationState.currentPosition.coords.latitude,
        lng: locationState.currentPosition.coords.longitude,
        address: 'Getting address...', // Could implement reverse geocoding
        savedAt: Date.now(),
        date: new Date().toLocaleDateString()
    };
    
    locationState.savedLocations.push(location);
    localStorage.setItem('savedLocations', JSON.stringify(locationState.savedLocations));
    
    updateSavedLocationsDisplay();
    showMessage('Gym location saved!', 'success');
    
    // Provide haptic feedback
    if (navigator.vibrate) {
        navigator.vibrate(100);
    }
}

/**
 * Load saved locations
 */
function loadSavedLocations() {
    const saved = localStorage.getItem('savedLocations');
    locationState.savedLocations = saved ? JSON.parse(saved) : [];
    updateSavedLocationsDisplay();
}

/**
 * Update saved locations display
 */
function updateSavedLocationsDisplay() {
    const container = document.getElementById('savedLocations');
    if (!container) return;
    
    if (locationState.savedLocations.length === 0) {
        container.innerHTML = `
            <div class="text-center py-4">
                <i class="fas fa-map-marked-alt fa-3x text-muted mb-3"></i>
                <h5 class="text-muted">No saved locations</h5>
                <p class="text-muted">Save your favorite gym locations for quick access!</p>
            </div>
        `;
        return;
    }
    
    container.innerHTML = locationState.savedLocations.map(location => `
        <div class="location-item">
            <i class="fas fa-dumbbell"></i>
            <div class="location-details">
                <h6>${location.name}</h6>
                <p>Saved on ${location.date}</p>
                <small class="text-muted">
                    ${location.lat.toFixed(4)}, ${location.lng.toFixed(4)}
                </small>
            </div>
            <div class="location-actions">
                <button class="btn btn-sm btn-primary navigate-to-btn" data-location-id="${location.id}">
                    <i class="fas fa-directions"></i>
                </button>
                <button class="btn btn-sm btn-outline-danger delete-location-btn" data-location-id="${location.id}">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        </div>
    `).join('');
}

/**
 * Delete saved location
 */
function deleteSavedLocation(locationId) {
    if (!confirm('Are you sure you want to delete this location?')) {
        return;
    }
    
    locationState.savedLocations = locationState.savedLocations.filter(loc => loc.id !== locationId);
    localStorage.setItem('savedLocations', JSON.stringify(locationState.savedLocations));
    
    updateSavedLocationsDisplay();
    showMessage('Location deleted', 'success');
    
    // Provide haptic feedback
    if (navigator.vibrate) {
        navigator.vibrate(100);
    }
}

/**
 * Navigate to saved location
 */
function navigateToLocation(locationId) {
    const location = locationState.savedLocations.find(loc => loc.id === locationId);
    if (!location) {
        showMessage('Location not found', 'error');
        return;
    }
    
    // Open in device's default maps app
    const url = `https://maps.google.com/maps?daddr=${location.lat},${location.lng}`;
    window.open(url, '_system');
    
    showMessage(`Opening directions to ${location.name}`, 'info');
}

/**
 * Open current location in maps
 */
function openInMaps() {
    if (!locationState.currentPosition) {
        showMessage('No current location available', 'error');
        return;
    }
    
    const lat = locationState.currentPosition.coords.latitude;
    const lng = locationState.currentPosition.coords.longitude;
    const url = `https://maps.google.com/maps?q=${lat},${lng}`;
    
    window.open(url, '_system');
}

/**
 * Handle location errors
 */
function handleLocationError(error) {
    let message = 'Location error occurred';
    
    switch (error.code) {
        case error.PERMISSION_DENIED:
            message = 'Location access denied. Please enable location permissions in settings.';
            break;
        case error.POSITION_UNAVAILABLE:
            message = 'Location information unavailable. Check your GPS signal.';
            break;
        case error.TIMEOUT:
            message = 'Location request timed out. Please try again.';
            break;
        default:
            message = `Location error: ${error.message}`;
            break;
    }
    
    showLocationError(message);
}

/**
 * Show location error
 */
function showLocationError(message) {
    const locationInfo = document.getElementById('locationInfo');
    if (locationInfo) {
        locationInfo.innerHTML = `
            <div class="text-center">
                <i class="fas fa-exclamation-triangle fa-2x text-warning mb-2"></i>
                <p class="text-warning">${message}</p>
                <small class="text-muted">Location services are required for route tracking and gym location features.</small>
            </div>
        `;
    }
    
    showMessage(message, 'warning');
}

/**
 * Get location statistics
 */
function getLocationStats() {
    const routes = getSavedRoutes();
    const locations = locationState.savedLocations;
    
    const totalDistance = routes.reduce((sum, route) => sum + route.distance, 0);
    const totalDuration = routes.reduce((sum, route) => sum + route.duration, 0);
    const avgPace = totalDuration > 0 && totalDistance > 0 ? 
        (totalDuration / 60) / (totalDistance / 1000) : 0;
    
    return {
        totalRoutes: routes.length,
        totalDistance: totalDistance / 1000, // in km
        totalDuration: totalDuration / 60, // in minutes
        averagePace: avgPace,
        savedLocations: locations.length,
        lastRoute: routes.length > 0 ? 
            Math.max(...routes.map(r => r.endTime)) : null
    };
}

// Initialize location module when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    // Initialize when switching to location tab
    document.addEventListener('click', function(e) {
        if (e.target.getAttribute('data-tab') === 'location') {
            setTimeout(initializeLocationTab, 100);
        }
    });
});

console.log('FitTracker Pro location.js loaded');
