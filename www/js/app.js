/**
 * FitTracker Pro - Main Application JavaScript
 * Handles app initialization, navigation, and core functionality
 */

// Application state
let app = {
    deviceReady: false,
    currentTab: 'dashboard',
    stepCounter: 0,
    calories: 0,
    workoutTimer: null,
    timerSeconds: 0,
    isTimerRunning: false,
    isWorkoutActive: false
};

// Initialize the application
document.addEventListener('deviceready', onDeviceReady, false);
document.addEventListener('DOMContentLoaded', initializeApp, false);

/**
 * Device Ready Event Handler
 * Called when Cordova is fully loaded
 */
function onDeviceReady() {
    console.log('Device is ready');
    app.deviceReady = true;
    
    // Initialize device-specific features
    initializeDeviceFeatures();
    
    // Hide loading screen and show app
    setTimeout(() => {
        hideLoadingScreen();
    }, 2000);
}

/**
 * Initialize device-specific features
 */
function initializeDeviceFeatures() {
    // Initialize step counter if device motion is available
    if (navigator.accelerometer) {
        initializeStepCounter();
    }
    
    // Initialize vibration support
    if (navigator.vibrate) {
        console.log('Vibration supported');
    }
    
    // Initialize camera support
    if (navigator.camera) {
        console.log('Camera supported');
    }
    
    // Initialize geolocation support
    if (navigator.geolocation) {
        console.log('Geolocation supported');
    }
}

/**
 * Initialize step counter using device motion
 */
function initializeStepCounter() {
    let lastAcceleration = { x: 0, y: 0, z: 0 };
    let stepThreshold = 1.2;
    let stepCooldown = false;
    
    navigator.accelerometer.watchAcceleration(
        function(acceleration) {
            // Calculate movement magnitude
            let deltaX = Math.abs(acceleration.x - lastAcceleration.x);
            let deltaY = Math.abs(acceleration.y - lastAcceleration.y);
            let deltaZ = Math.abs(acceleration.z - lastAcceleration.z);
            let movement = deltaX + deltaY + deltaZ;
            
            // Detect step if movement exceeds threshold and cooldown has passed
            if (movement > stepThreshold && !stepCooldown) {
                app.stepCounter++;
                app.calories = Math.floor(app.stepCounter * 0.04); // Rough calorie estimation
                updateStepDisplay();
                
                // Provide haptic feedback
                if (navigator.vibrate && app.stepCounter % 100 === 0) {
                    navigator.vibrate(50);
                }
                
                // Set cooldown to prevent double counting
                stepCooldown = true;
                setTimeout(() => {
                    stepCooldown = false;
                }, 500);
            }
            
            lastAcceleration = acceleration;
        },
        function(error) {
            console.error('Accelerometer error:', error);
        },
        { frequency: 100 }
    );
}

/**
 * Update step display on dashboard
 */
function updateStepDisplay() {
    const stepsElement = document.getElementById('todaySteps');
    const caloriesElement = document.getElementById('caloriesBurned');
    
    if (stepsElement) {
        stepsElement.textContent = app.stepCounter.toLocaleString();
    }
    
    if (caloriesElement) {
        caloriesElement.textContent = app.calories.toLocaleString();
    }
}

/**
 * Initialize app when DOM is loaded
 */
function initializeApp() {
    console.log('Initializing FitTracker Pro');
    
    // Initialize navigation
    initializeNavigation();
    
    // Initialize modals
    initializeModals();
    
    // Initialize dashboard
    initializeDashboard();
    
    // Initialize event listeners
    initializeEventListeners();
    
    // Load saved data
    loadSavedData();
    
    // If device is not ready, show loading screen for longer
    if (!app.deviceReady) {
        setTimeout(() => {
            if (!app.deviceReady) {
                hideLoadingScreen();
                showMessage('Running in browser mode - some features may be limited', 'warning');
            }
        }, 5000);
    }
}

/**
 * Initialize navigation system
 */
function initializeNavigation() {
    const navItems = document.querySelectorAll('.nav-item');
    
    navItems.forEach(item => {
        item.addEventListener('click', function() {
            const targetTab = this.getAttribute('data-tab');
            switchTab(targetTab);
        });
    });
}

/**
 * Switch between app tabs
 */
function switchTab(tabName) {
    // Hide all tab contents
    const tabContents = document.querySelectorAll('.tab-content');
    tabContents.forEach(tab => {
        tab.classList.remove('active');
    });
    
    // Show target tab
    const targetTab = document.getElementById(tabName + 'Tab');
    if (targetTab) {
        targetTab.classList.add('active');
    }
    
    // Update navigation
    const navItems = document.querySelectorAll('.nav-item');
    navItems.forEach(item => {
        item.classList.remove('active');
    });
    
    const activeNavItem = document.querySelector(`[data-tab="${tabName}"]`);
    if (activeNavItem) {
        activeNavItem.classList.add('active');
    }
    
    app.currentTab = tabName;
    
    // Trigger tab-specific initialization
    switch (tabName) {
        case 'progress':
            if (typeof updateProgressChart === 'function') {
                updateProgressChart();
            }
            break;
        case 'location':
            if (typeof initializeLocationTab === 'function') {
                initializeLocationTab();
            }
            break;
    }
}

/**
 * Initialize modals
 */
function initializeModals() {
    // Add Workout Modal
    const addWorkoutBtn = document.getElementById('addWorkoutBtn');
    const saveWorkoutBtn = document.getElementById('saveWorkoutBtn');
    
    if (addWorkoutBtn) {
        addWorkoutBtn.addEventListener('click', () => {
            const modal = new bootstrap.Modal(document.getElementById('addWorkoutModal'));
            modal.show();
        });
    }
    
    if (saveWorkoutBtn) {
        saveWorkoutBtn.addEventListener('click', saveWorkout);
    }
    
    // Add Measurement Modal
    const addMeasurementBtn = document.getElementById('addMeasurementBtn');
    const saveMeasurementBtn = document.getElementById('saveMeasurementBtn');
    
    if (addMeasurementBtn) {
        addMeasurementBtn.addEventListener('click', () => {
            const modal = new bootstrap.Modal(document.getElementById('addMeasurementModal'));
            modal.show();
        });
    }
    
    if (saveMeasurementBtn) {
        saveMeasurementBtn.addEventListener('click', saveMeasurement);
    }
}

/**
 * Initialize dashboard
 */
function initializeDashboard() {
    // Initialize recent activity
    updateRecentActivity();
    
    // Set current date for measurement form
    const measurementDate = document.getElementById('measurementDate');
    if (measurementDate) {
        measurementDate.value = new Date().toISOString().split('T')[0];
    }
}

/**
 * Initialize event listeners
 */
function initializeEventListeners() {
    // Start workout button
    const startWorkoutBtn = document.getElementById('startWorkoutBtn');
    if (startWorkoutBtn) {
        startWorkoutBtn.addEventListener('click', startQuickWorkout);
    }
    
    // Take photo button
    const takePhotoBtn = document.getElementById('takePhotoBtn');
    if (takePhotoBtn) {
        takePhotoBtn.addEventListener('click', takeProgressPhoto);
    }
    
    // Add photo button
    const addPhotoBtn = document.getElementById('addPhotoBtn');
    if (addPhotoBtn) {
        addPhotoBtn.addEventListener('click', takeProgressPhoto);
    }
    
    // Settings button
    const settingsBtn = document.getElementById('settingsBtn');
    if (settingsBtn) {
        settingsBtn.addEventListener('click', showSettings);
    }
    
    // Timer controls
    const startTimer = document.getElementById('startTimer');
    const pauseTimer = document.getElementById('pauseTimer');
    const stopTimer = document.getElementById('stopTimer');
    
    if (startTimer) {
        startTimer.addEventListener('click', startWorkoutTimer);
    }
    
    if (pauseTimer) {
        pauseTimer.addEventListener('click', pauseWorkoutTimer);
    }
    
    if (stopTimer) {
        stopTimer.addEventListener('click', stopWorkoutTimer);
    }
}

/**
 * Start a quick workout
 */
function startQuickWorkout() {
    // Switch to workouts tab
    switchTab('workouts');
    
    // Show workout timer
    const timerCard = document.getElementById('workoutTimer');
    if (timerCard) {
        timerCard.classList.remove('d-none');
    }
    
    // Set default exercise
    const currentExercise = document.getElementById('currentExercise');
    if (currentExercise) {
        currentExercise.textContent = 'Quick Workout Session';
    }
    
    // Provide haptic feedback
    if (navigator.vibrate) {
        navigator.vibrate(100);
    }
}

/**
 * Take progress photo using camera
 */
function takeProgressPhoto() {
    if (!navigator.camera) {
        showMessage('Camera not available in browser mode', 'warning');
        return;
    }
    
    const options = {
        quality: 75,
        destinationType: Camera.DestinationType.FILE_URI,
        sourceType: Camera.PictureSourceType.CAMERA,
        encodingType: Camera.EncodingType.JPEG,
        targetWidth: 300,
        targetHeight: 300,
        mediaType: Camera.MediaType.PICTURE,
        correctOrientation: true,
        saveToPhotoAlbum: true
    };
    
    navigator.camera.getPicture(
        function(imageURI) {
            // Save photo to progress gallery
            saveProgressPhoto(imageURI);
            showMessage('Progress photo saved successfully!', 'success');
            
            // Provide haptic feedback
            if (navigator.vibrate) {
                navigator.vibrate([100, 50, 100]);
            }
        },
        function(error) {
            console.error('Camera error:', error);
            showMessage('Failed to take photo: ' + error, 'error');
        },
        options
    );
}

/**
 * Save progress photo
 */
function saveProgressPhoto(imageURI) {
    const photos = getProgressPhotos();
    const newPhoto = {
        id: Date.now(),
        uri: imageURI,
        date: new Date().toLocaleDateString(),
        timestamp: Date.now()
    };
    
    photos.push(newPhoto);
    localStorage.setItem('progressPhotos', JSON.stringify(photos));
    
    // Update progress tab if active
    if (app.currentTab === 'progress') {
        updatePhotoGallery();
    }
}

/**
 * Get progress photos from storage
 */
function getProgressPhotos() {
    const photos = localStorage.getItem('progressPhotos');
    return photos ? JSON.parse(photos) : [];
}

/**
 * Update photo gallery display
 */
function updatePhotoGallery() {
    const gallery = document.getElementById('photoGallery');
    if (!gallery) return;
    
    const photos = getProgressPhotos();
    
    if (photos.length === 0) {
        gallery.innerHTML = '<p class="text-muted text-center">No progress photos yet. Take your first photo!</p>';
        return;
    }
    
    gallery.innerHTML = photos.map(photo => `
        <div class="photo-item">
            <img src="${photo.uri}" alt="Progress photo">
            <div class="photo-overlay">
                ${photo.date}
            </div>
        </div>
    `).join('');
}

/**
 * Start workout timer
 */
function startWorkoutTimer() {
    if (app.isTimerRunning) return;
    
    app.isTimerRunning = true;
    app.isWorkoutActive = true;
    
    // Update UI
    document.getElementById('startTimer').classList.add('d-none');
    document.getElementById('pauseTimer').classList.remove('d-none');
    
    // Start timer
    app.workoutTimer = setInterval(() => {
        app.timerSeconds++;
        updateTimerDisplay();
        
        // Vibrate every minute
        if (app.timerSeconds % 60 === 0 && navigator.vibrate) {
            navigator.vibrate(200);
        }
    }, 1000);
    
    showMessage('Workout started!', 'success');
}

/**
 * Pause workout timer
 */
function pauseWorkoutTimer() {
    if (!app.isTimerRunning) return;
    
    app.isTimerRunning = false;
    
    // Clear timer
    if (app.workoutTimer) {
        clearInterval(app.workoutTimer);
        app.workoutTimer = null;
    }
    
    // Update UI
    document.getElementById('startTimer').classList.remove('d-none');
    document.getElementById('pauseTimer').classList.add('d-none');
    
    showMessage('Workout paused', 'warning');
}

/**
 * Stop workout timer
 */
function stopWorkoutTimer() {
    // Stop timer
    if (app.workoutTimer) {
        clearInterval(app.workoutTimer);
        app.workoutTimer = null;
    }
    
    app.isTimerRunning = false;
    
    // Save workout if it was significant
    if (app.timerSeconds > 60) {
        const workout = {
            id: Date.now(),
            name: 'Quick Workout',
            type: 'general',
            duration: Math.floor(app.timerSeconds / 60),
            date: new Date().toLocaleDateString(),
            timestamp: Date.now(),
            notes: `Workout lasted ${formatTime(app.timerSeconds)}`
        };
        
        saveWorkoutToHistory(workout);
        showMessage('Workout saved!', 'success');
    }
    
    // Reset timer
    app.timerSeconds = 0;
    app.isWorkoutActive = false;
    updateTimerDisplay();
    
    // Update UI
    document.getElementById('startTimer').classList.remove('d-none');
    document.getElementById('pauseTimer').classList.add('d-none');
    document.getElementById('workoutTimer').classList.add('d-none');
    
    // Provide completion feedback
    if (navigator.vibrate) {
        navigator.vibrate([200, 100, 200, 100, 200]);
    }
}

/**
 * Update timer display
 */
function updateTimerDisplay() {
    const display = document.getElementById('timerDisplay');
    if (display) {
        display.textContent = formatTime(app.timerSeconds);
    }
}

/**
 * Format time in HH:MM:SS format
 */
function formatTime(seconds) {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

/**
 * Save workout
 */
function saveWorkout() {
    const form = document.getElementById('workoutForm');
    const formData = new FormData(form);
    
    const workout = {
        id: Date.now(),
        name: formData.get('workoutName') || document.getElementById('workoutName').value,
        type: formData.get('workoutType') || document.getElementById('workoutType').value,
        duration: parseInt(formData.get('workoutDuration') || document.getElementById('workoutDuration').value),
        notes: formData.get('workoutNotes') || document.getElementById('workoutNotes').value,
        date: new Date().toLocaleDateString(),
        timestamp: Date.now()
    };
    
    // Validate required fields
    if (!workout.name || !workout.type || !workout.duration) {
        showMessage('Please fill in all required fields', 'error');
        return;
    }
    
    saveWorkoutToHistory(workout);
    
    // Close modal
    const modal = bootstrap.Modal.getInstance(document.getElementById('addWorkoutModal'));
    if (modal) {
        modal.hide();
    }
    
    // Reset form
    form.reset();
    
    // Update workout list
    if (typeof updateWorkoutList === 'function') {
        updateWorkoutList();
    }
    
    showMessage('Workout saved successfully!', 'success');
}

/**
 * Save workout to history
 */
function saveWorkoutToHistory(workout) {
    const workouts = getWorkoutHistory();
    workouts.push(workout);
    localStorage.setItem('workoutHistory', JSON.stringify(workouts));
    
    // Update recent activity
    updateRecentActivity();
}

/**
 * Get workout history
 */
function getWorkoutHistory() {
    const workouts = localStorage.getItem('workoutHistory');
    return workouts ? JSON.parse(workouts) : [];
}

/**
 * Save measurement
 */
function saveMeasurement() {
    const type = document.getElementById('measurementType').value;
    const value = parseFloat(document.getElementById('measurementValue').value);
    const date = document.getElementById('measurementDate').value;
    
    if (!type || !value || !date) {
        showMessage('Please fill in all fields', 'error');
        return;
    }
    
    const measurement = {
        id: Date.now(),
        type: type,
        value: value,
        date: date,
        timestamp: Date.now()
    };
    
    const measurements = getMeasurements();
    measurements.push(measurement);
    localStorage.setItem('measurements', JSON.stringify(measurements));
    
    // Close modal
    const modal = bootstrap.Modal.getInstance(document.getElementById('addMeasurementModal'));
    if (modal) {
        modal.hide();
    }
    
    // Reset form
    document.getElementById('measurementForm').reset();
    document.getElementById('measurementDate').value = new Date().toISOString().split('T')[0];
    
    // Update measurements list
    if (typeof updateMeasurementsList === 'function') {
        updateMeasurementsList();
    }
    
    // Update progress chart
    if (typeof updateProgressChart === 'function') {
        updateProgressChart();
    }
    
    showMessage('Measurement saved successfully!', 'success');
}

/**
 * Get measurements from storage
 */
function getMeasurements() {
    const measurements = localStorage.getItem('measurements');
    return measurements ? JSON.parse(measurements) : [];
}

/**
 * Update recent activity display
 */
function updateRecentActivity() {
    const container = document.getElementById('recentActivity');
    if (!container) return;
    
    const workouts = getWorkoutHistory();
    const recentWorkouts = workouts.slice(-5).reverse(); // Last 5 workouts
    
    if (recentWorkouts.length === 0) {
        container.innerHTML = '<p class="text-muted text-center">No recent activity. Start your first workout!</p>';
        return;
    }
    
    container.innerHTML = recentWorkouts.map(workout => `
        <div class="activity-item">
            <div class="activity-icon">
                <i class="fas fa-dumbbell text-primary"></i>
            </div>
            <div class="activity-info">
                <h6>${workout.name}</h6>
                <p>${workout.type} • ${workout.duration} min</p>
            </div>
            <div class="activity-time">
                ${workout.date}
            </div>
        </div>
    `).join('');
}

/**
 * Show settings (placeholder)
 */
function showSettings() {
    showMessage('Settings feature coming soon!', 'info');
}

/**
 * Show message to user
 */
function showMessage(message, type = 'info') {
    // Create toast element
    const toast = document.createElement('div');
    toast.className = `alert alert-${type === 'error' ? 'danger' : type} alert-dismissible fade show position-fixed`;
    toast.style.cssText = 'top: 90px; right: 16px; z-index: 9999; max-width: 300px;';
    toast.innerHTML = `
        ${message}
        <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
    `;
    
    document.body.appendChild(toast);
    
    // Auto remove after 3 seconds
    setTimeout(() => {
        if (toast.parentNode) {
            toast.parentNode.removeChild(toast);
        }
    }, 3000);
}

/**
 * Hide loading screen
 */
function hideLoadingScreen() {
    const loadingScreen = document.getElementById('loadingScreen');
    const app = document.getElementById('app');
    
    if (loadingScreen) {
        loadingScreen.style.opacity = '0';
        setTimeout(() => {
            loadingScreen.style.display = 'none';
        }, 300);
    }
    
    if (app) {
        app.classList.remove('d-none');
    }
}

/**
 * Load saved data on app start
 */
function loadSavedData() {
    // Load step counter from storage
    const savedSteps = localStorage.getItem('todaySteps');
    if (savedSteps) {
        app.stepCounter = parseInt(savedSteps);
        app.calories = Math.floor(app.stepCounter * 0.04);
        updateStepDisplay();
    }
    
    // Reset daily data if new day
    const lastDate = localStorage.getItem('lastActiveDate');
    const today = new Date().toDateString();
    
    if (lastDate !== today) {
        app.stepCounter = 0;
        app.calories = 0;
        localStorage.setItem('todaySteps', '0');
        localStorage.setItem('lastActiveDate', today);
        updateStepDisplay();
    }
}

/**
 * Save data periodically
 */
setInterval(() => {
    localStorage.setItem('todaySteps', app.stepCounter.toString());
    localStorage.setItem('lastActiveDate', new Date().toDateString());
}, 30000); // Save every 30 seconds

// Prevent context menu on touch devices
document.addEventListener('contextmenu', function(e) {
    e.preventDefault();
});

// Handle back button on Android
document.addEventListener('backbutton', function(e) {
    e.preventDefault();
    
    if (app.currentTab !== 'dashboard') {
        switchTab('dashboard');
    } else {
        navigator.app.exitApp();
    }
}, false);

console.log('FitTracker Pro app.js loaded');
