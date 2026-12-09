/**
 * FitTracker Pro - Progress Tracking Module
 * Handles progress charts, measurements, and photo gallery
 */

let progressChart = null;
let chartData = {
    labels: [],
    datasets: []
};

/**
 * Initialize progress module
 */
function initializeProgress() {
    initializeProgressChart();
    updateMeasurementsList();
    updatePhotoGallery();
    setupProgressEventListeners();
}

/**
 * Setup progress-specific event listeners
 */
function setupProgressEventListeners() {
    // Photo gallery events
    document.addEventListener('click', function(e) {
        if (e.target.classList.contains('photo-item') || e.target.closest('.photo-item')) {
            const photoItem = e.target.closest('.photo-item') || e.target;
            const img = photoItem.querySelector('img');
            if (img) {
                showPhotoModal(img.src, photoItem.dataset.date || 'Progress Photo');
            }
        }
        
        // Delete measurement
        if (e.target.classList.contains('delete-measurement-btn')) {
            const measurementId = parseInt(e.target.dataset.measurementId);
            deleteMeasurement(measurementId);
        }
        
        // Delete photo
        if (e.target.classList.contains('delete-photo-btn')) {
            const photoId = parseInt(e.target.dataset.photoId);
            deletePhoto(photoId);
        }
    });
    
    // Chart type selector
    const chartTypeSelector = document.getElementById('chartTypeSelector');
    if (chartTypeSelector) {
        chartTypeSelector.addEventListener('change', function() {
            updateProgressChart(this.value);
        });
    }
}

/**
 * Initialize progress chart
 */
function initializeProgressChart() {
    const canvas = document.getElementById('progressChart');
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    
    // Destroy existing chart if it exists
    if (progressChart) {
        progressChart.destroy();
    }
    
    progressChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: [],
            datasets: []
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                title: {
                    display: true,
                    text: 'Progress Overview',
                    font: {
                        size: 16,
                        weight: 'bold'
                    }
                },
                legend: {
                    display: true,
                    position: 'bottom'
                }
            },
            scales: {
                x: {
                    display: true,
                    title: {
                        display: true,
                        text: 'Date'
                    }
                },
                y: {
                    display: true,
                    title: {
                        display: true,
                        text: 'Value'
                    }
                }
            },
            elements: {
                line: {
                    tension: 0.4
                },
                point: {
                    radius: 4,
                    hoverRadius: 6
                }
            }
        }
    });
    
    updateProgressChart();
}

/**
 * Update progress chart with latest data
 */
function updateProgressChart(selectedType = 'weight') {
    if (!progressChart) return;
    
    const measurements = getMeasurements();
    const workouts = getWorkoutHistory();
    
    // Prepare chart data based on selected type
    let chartData;
    
    if (selectedType === 'workouts') {
        chartData = prepareWorkoutChartData(workouts);
    } else {
        chartData = prepareMeasurementChartData(measurements, selectedType);
    }
    
    progressChart.data = chartData;
    progressChart.update();
}

/**
 * Prepare workout chart data
 */
function prepareWorkoutChartData(workouts) {
    // Group workouts by week
    const weeklyData = {};
    const now = new Date();
    
    // Get last 12 weeks
    for (let i = 11; i >= 0; i--) {
        const weekStart = new Date(now.getTime() - i * 7 * 24 * 60 * 60 * 1000);
        const weekKey = getWeekKey(weekStart);
        weeklyData[weekKey] = { workouts: 0, duration: 0, calories: 0 };
    }
    
    // Count workouts per week
    workouts.forEach(workout => {
        const workoutDate = new Date(workout.timestamp);
        const weekKey = getWeekKey(workoutDate);
        
        if (weeklyData[weekKey]) {
            weeklyData[weekKey].workouts++;
            weeklyData[weekKey].duration += workout.duration || 0;
            weeklyData[weekKey].calories += workout.calories || 0;
        }
    });
    
    const labels = Object.keys(weeklyData);
    
    return {
        labels: labels,
        datasets: [
            {
                label: 'Workouts per Week',
                data: labels.map(week => weeklyData[week].workouts),
                borderColor: '#007bff',
                backgroundColor: 'rgba(0, 123, 255, 0.1)',
                fill: true
            },
            {
                label: 'Weekly Duration (min)',
                data: labels.map(week => weeklyData[week].duration),
                borderColor: '#28a745',
                backgroundColor: 'rgba(40, 167, 69, 0.1)',
                fill: true,
                yAxisID: 'y1'
            }
        ]
    };
}

/**
 * Prepare measurement chart data
 */
function prepareMeasurementChartData(measurements, measurementType) {
    // Filter measurements by type
    const filteredMeasurements = measurements
        .filter(m => m.type === measurementType)
        .sort((a, b) => new Date(a.date) - new Date(b.date));
    
    if (filteredMeasurements.length === 0) {
        return {
            labels: ['No data'],
            datasets: [{
                label: 'No measurements recorded',
                data: [0],
                borderColor: '#6c757d',
                backgroundColor: 'rgba(108, 117, 125, 0.1)'
            }]
        };
    }
    
    const labels = filteredMeasurements.map(m => 
        new Date(m.date).toLocaleDateString('en-US', { 
            month: 'short', 
            day: 'numeric' 
        })
    );
    
    const data = filteredMeasurements.map(m => m.value);
    
    return {
        labels: labels,
        datasets: [{
            label: getMeasurementLabel(measurementType),
            data: data,
            borderColor: getMeasurementColor(measurementType),
            backgroundColor: getMeasurementColor(measurementType, 0.1),
            fill: true
        }]
    };
}

/**
 * Get week key for grouping
 */
function getWeekKey(date) {
    const weekStart = new Date(date);
    weekStart.setDate(date.getDate() - date.getDay()); // Start of week
    return weekStart.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

/**
 * Get measurement label
 */
function getMeasurementLabel(type) {
    const labels = {
        weight: 'Weight (kg)',
        body_fat: 'Body Fat (%)',
        muscle_mass: 'Muscle Mass (kg)',
        waist: 'Waist (cm)',
        chest: 'Chest (cm)',
        arms: 'Arms (cm)'
    };
    return labels[type] || type;
}

/**
 * Get measurement color
 */
function getMeasurementColor(type, alpha = 1) {
    const colors = {
        weight: `rgba(0, 123, 255, ${alpha})`,
        body_fat: `rgba(220, 53, 69, ${alpha})`,
        muscle_mass: `rgba(40, 167, 69, ${alpha})`,
        waist: `rgba(255, 193, 7, ${alpha})`,
        chest: `rgba(102, 16, 242, ${alpha})`,
        arms: `rgba(255, 108, 108, ${alpha})`
    };
    return colors[type] || `rgba(108, 117, 125, ${alpha})`;
}

/**
 * Update measurements list
 */
function updateMeasurementsList() {
    const container = document.getElementById('measurementsList');
    if (!container) return;
    
    const measurements = getMeasurements();
    
    if (measurements.length === 0) {
        container.innerHTML = `
            <div class="text-center py-4">
                <i class="fas fa-ruler fa-3x text-muted mb-3"></i>
                <h5 class="text-muted">No measurements yet</h5>
                <p class="text-muted">Start tracking your progress by adding your first measurement!</p>
            </div>
        `;
        return;
    }
    
    // Group measurements by type
    const groupedMeasurements = {};
    measurements.forEach(measurement => {
        if (!groupedMeasurements[measurement.type]) {
            groupedMeasurements[measurement.type] = [];
        }
        groupedMeasurements[measurement.type].push(measurement);
    });
    
    // Sort each group by date (most recent first)
    Object.keys(groupedMeasurements).forEach(type => {
        groupedMeasurements[type].sort((a, b) => new Date(b.date) - new Date(a.date));
    });
    
    container.innerHTML = Object.keys(groupedMeasurements).map(type => {
        const measurements = groupedMeasurements[type];
        const latest = measurements[0];
        const previous = measurements[1];
        
        let changeIndicator = '';
        if (previous) {
            const change = latest.value - previous.value;
            const changePercent = ((change / previous.value) * 100).toFixed(1);
            const changeClass = change > 0 ? 'text-danger' : change < 0 ? 'text-success' : 'text-muted';
            const changeIcon = change > 0 ? 'fa-arrow-up' : change < 0 ? 'fa-arrow-down' : 'fa-minus';
            
            changeIndicator = `
                <small class="${changeClass}">
                    <i class="fas ${changeIcon}"></i> ${Math.abs(changePercent)}%
                </small>
            `;
        }
        
        return `
            <div class="measurement-item">
                <div class="measurement-info">
                    <div class="measurement-type">${getMeasurementLabel(type)}</div>
                    <div class="measurement-date">Latest: ${new Date(latest.date).toLocaleDateString()}</div>
                </div>
                <div class="measurement-value-container">
                    <div class="measurement-value">${latest.value}</div>
                    ${changeIndicator}
                </div>
                <button class="btn btn-sm btn-outline-danger delete-measurement-btn" data-measurement-id="${latest.id}">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        `;
    }).join('');
}

/**
 * Update photo gallery
 */
function updatePhotoGallery() {
    const gallery = document.getElementById('photoGallery');
    if (!gallery) return;
    
    const photos = getProgressPhotos();
    
    if (photos.length === 0) {
        gallery.innerHTML = `
            <div class="col-12 text-center py-4">
                <i class="fas fa-camera fa-3x text-muted mb-3"></i>
                <h5 class="text-muted">No progress photos yet</h5>
                <p class="text-muted">Capture your fitness journey with progress photos!</p>
            </div>
        `;
        return;
    }
    
    // Sort photos by date (most recent first)
    const sortedPhotos = photos.sort((a, b) => b.timestamp - a.timestamp);
    
    gallery.innerHTML = sortedPhotos.map(photo => `
        <div class="photo-item" data-date="${photo.date}" data-photo-id="${photo.id}">
            <img src="${photo.uri}" alt="Progress photo from ${photo.date}" loading="lazy">
            <div class="photo-overlay">
                <div class="photo-date">${photo.date}</div>
                <button class="btn btn-sm btn-outline-danger delete-photo-btn" data-photo-id="${photo.id}">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        </div>
    `).join('');
}

/**
 * Show photo in modal
 */
function showPhotoModal(imageSrc, title) {
    // Create modal if it doesn't exist
    let photoModal = document.getElementById('photoModal');
    if (!photoModal) {
        photoModal = document.createElement('div');
        photoModal.innerHTML = `
            <div class="modal fade" id="photoModal" tabindex="-1">
                <div class="modal-dialog modal-dialog-centered">
                    <div class="modal-content">
                        <div class="modal-header">
                            <h5 class="modal-title" id="photoModalTitle">Progress Photo</h5>
                            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                        </div>
                        <div class="modal-body text-center">
                            <img id="photoModalImage" class="img-fluid" alt="Progress photo">
                        </div>
                    </div>
                </div>
            </div>
        `;
        document.body.appendChild(photoModal);
    }
    
    // Update modal content
    document.getElementById('photoModalTitle').textContent = title;
    document.getElementById('photoModalImage').src = imageSrc;
    
    // Show modal
    const modal = new bootstrap.Modal(document.getElementById('photoModal'));
    modal.show();
}

/**
 * Delete measurement
 */
function deleteMeasurement(measurementId) {
    if (!confirm('Are you sure you want to delete this measurement?')) {
        return;
    }
    
    const measurements = getMeasurements();
    const filteredMeasurements = measurements.filter(m => m.id !== measurementId);
    
    localStorage.setItem('measurements', JSON.stringify(filteredMeasurements));
    
    updateMeasurementsList();
    updateProgressChart();
    
    showMessage('Measurement deleted', 'success');
    
    // Provide haptic feedback
    if (navigator.vibrate) {
        navigator.vibrate(100);
    }
}

/**
 * Delete photo
 */
function deletePhoto(photoId) {
    if (!confirm('Are you sure you want to delete this photo?')) {
        return;
    }
    
    const photos = getProgressPhotos();
    const filteredPhotos = photos.filter(p => p.id !== photoId);
    
    localStorage.setItem('progressPhotos', JSON.stringify(filteredPhotos));
    
    updatePhotoGallery();
    
    showMessage('Photo deleted', 'success');
    
    // Provide haptic feedback
    if (navigator.vibrate) {
        navigator.vibrate(100);
    }
}

/**
 * Get progress statistics
 */
function getProgressStats() {
    const measurements = getMeasurements();
    const photos = getProgressPhotos();
    const workouts = getWorkoutHistory();
    
    // Calculate trends
    const weightMeasurements = measurements
        .filter(m => m.type === 'weight')
        .sort((a, b) => new Date(a.date) - new Date(b.date));
    
    let weightTrend = 'stable';
    if (weightMeasurements.length >= 2) {
        const latest = weightMeasurements[weightMeasurements.length - 1];
        const previous = weightMeasurements[weightMeasurements.length - 2];
        const change = latest.value - previous.value;
        
        if (change > 0.5) weightTrend = 'increasing';
        else if (change < -0.5) weightTrend = 'decreasing';
    }
    
    return {
        totalMeasurements: measurements.length,
        totalPhotos: photos.length,
        weightTrend: weightTrend,
        measurementTypes: [...new Set(measurements.map(m => m.type))].length,
        firstMeasurementDate: measurements.length > 0 ? 
            Math.min(...measurements.map(m => new Date(m.date).getTime())) : null,
        latestMeasurementDate: measurements.length > 0 ? 
            Math.max(...measurements.map(m => new Date(m.date).getTime())) : null
    };
}

/**
 * Export progress data
 */
function exportProgressData() {
    const measurements = getMeasurements();
    const workouts = getWorkoutHistory();
    const photos = getProgressPhotos().map(p => ({
        ...p,
        uri: 'Photo data not exported for privacy'
    }));
    
    const exportData = {
        measurements: measurements,
        workouts: workouts,
        photos: photos,
        exportDate: new Date().toISOString(),
        appVersion: '1.0.0'
    };
    
    const dataStr = JSON.stringify(exportData, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    
    const link = document.createElement('a');
    link.href = URL.createObjectURL(dataBlob);
    link.download = `fittracker-progress-${new Date().toISOString().split('T')[0]}.json`;
    link.click();
    
    showMessage('Progress data exported successfully!', 'success');
}

// Initialize progress when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    if (typeof initializeProgress === 'function') {
        setTimeout(initializeProgress, 200);
    }
});

// Initialize progress when switching to progress tab
document.addEventListener('click', function(e) {
    if (e.target.getAttribute('data-tab') === 'progress') {
        setTimeout(() => {
            if (typeof updateProgressChart === 'function') {
                updateProgressChart();
            }
        }, 100);
    }
});

console.log('FitTracker Pro progress.js loaded');
