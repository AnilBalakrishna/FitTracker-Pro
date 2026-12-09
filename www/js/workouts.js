/**
 * FitTracker Pro - Workouts Module
 * Handles workout management, tracking, and history
 */

// Workout types and exercises
const workoutTypes = {
    cardio: {
        name: 'Cardio',
        icon: 'fas fa-heartbeat',
        color: '#dc3545',
        exercises: ['Running', 'Cycling', 'Swimming', 'Jumping Jacks', 'Burpees']
    },
    strength: {
        name: 'Strength Training',
        icon: 'fas fa-dumbbell',
        color: '#007bff',
        exercises: ['Push-ups', 'Pull-ups', 'Squats', 'Deadlifts', 'Bench Press']
    },
    flexibility: {
        name: 'Flexibility',
        icon: 'fas fa-leaf',
        color: '#28a745',
        exercises: ['Yoga', 'Stretching', 'Pilates', 'Tai Chi', 'Meditation']
    },
    sports: {
        name: 'Sports',
        icon: 'fas fa-futbol',
        color: '#ffc107',
        exercises: ['Football', 'Basketball', 'Tennis', 'Volleyball', 'Soccer']
    }
};

// Workout state
let workoutState = {
    activeWorkout: null,
    currentExercise: null,
    exerciseStartTime: null,
    workoutStartTime: null,
    exercises: [],
    totalDuration: 0
};

/**
 * Initialize workouts module
 */
function initializeWorkouts() {
    updateWorkoutList();
    setupWorkoutEventListeners();
    loadActiveWorkout();
}

/**
 * Setup workout-specific event listeners
 */
function setupWorkoutEventListeners() {
    // Exercise selection
    document.addEventListener('click', function(e) {
        if (e.target.classList.contains('exercise-btn')) {
            selectExercise(e.target.dataset.exercise);
        }
        
        if (e.target.classList.contains('workout-item')) {
            const workoutId = e.target.dataset.workoutId;
            if (workoutId) {
                startSavedWorkout(parseInt(workoutId));
            }
        }
    });
    
    // Pre-defined workout buttons
    const quickWorkouts = document.querySelectorAll('.quick-workout-btn');
    quickWorkouts.forEach(btn => {
        btn.addEventListener('click', function() {
            startQuickWorkout(this.dataset.workoutType);
        });
    });
}

/**
 * Update workout list display
 */
function updateWorkoutList() {
    const container = document.getElementById('workoutList');
    if (!container) return;
    
    const workouts = getWorkoutHistory();
    
    if (workouts.length === 0) {
        container.innerHTML = `
            <div class="text-center py-4">
                <i class="fas fa-dumbbell fa-3x text-muted mb-3"></i>
                <h5 class="text-muted">No workouts yet</h5>
                <p class="text-muted">Start your fitness journey by adding your first workout!</p>
                <div class="quick-workouts mt-3">
                    <h6>Quick Start:</h6>
                    <div class="row">
                        <div class="col-6">
                            <button class="btn btn-outline-primary btn-sm w-100 quick-workout-btn" data-workout-type="cardio">
                                <i class="fas fa-heartbeat"></i> Cardio
                            </button>
                        </div>
                        <div class="col-6">
                            <button class="btn btn-outline-primary btn-sm w-100 quick-workout-btn" data-workout-type="strength">
                                <i class="fas fa-dumbbell"></i> Strength
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;
        return;
    }
    
    // Sort workouts by most recent
    const sortedWorkouts = workouts.sort((a, b) => b.timestamp - a.timestamp);
    
    container.innerHTML = sortedWorkouts.map(workout => `
        <div class="workout-item" data-workout-id="${workout.id}">
            <div class="workout-header">
                <h6 class="workout-title">${workout.name}</h6>
                <span class="workout-type" style="background-color: ${getWorkoutTypeColor(workout.type)}">
                    ${getWorkoutTypeName(workout.type)}
                </span>
            </div>
            <div class="workout-details">
                <span><i class="fas fa-clock"></i> ${workout.duration} min</span>
                <span><i class="fas fa-calendar"></i> ${workout.date}</span>
                ${workout.calories ? `<span><i class="fas fa-fire"></i> ${workout.calories} cal</span>` : ''}
            </div>
            ${workout.notes ? `<div class="workout-notes">${workout.notes}</div>` : ''}
            <div class="workout-actions mt-2">
                <button class="btn btn-sm btn-primary" onclick="repeatWorkout(${workout.id})">
                    <i class="fas fa-redo"></i> Repeat
                </button>
                <button class="btn btn-sm btn-outline-danger" onclick="deleteWorkout(${workout.id})">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        </div>
    `).join('');
}

/**
 * Get workout type color
 */
function getWorkoutTypeColor(type) {
    return workoutTypes[type]?.color || '#6c757d';
}

/**
 * Get workout type name
 */
function getWorkoutTypeName(type) {
    return workoutTypes[type]?.name || type;
}

/**
 * Start a quick workout based on type
 */
function startQuickWorkout(type) {
    const workoutType = workoutTypes[type];
    if (!workoutType) {
        showMessage('Unknown workout type', 'error');
        return;
    }
    
    // Create quick workout
    const workout = {
        id: Date.now(),
        name: `Quick ${workoutType.name}`,
        type: type,
        exercises: workoutType.exercises.slice(0, 3), // First 3 exercises
        isQuick: true,
        startTime: Date.now()
    };
    
    startWorkout(workout);
}

/**
 * Start a saved workout
 */
function startSavedWorkout(workoutId) {
    const workouts = getWorkoutHistory();
    const workout = workouts.find(w => w.id === workoutId);
    
    if (!workout) {
        showMessage('Workout not found', 'error');
        return;
    }
    
    // Create new workout session based on saved workout
    const newWorkout = {
        ...workout,
        id: Date.now(),
        startTime: Date.now(),
        isRepeat: true
    };
    
    startWorkout(newWorkout);
}

/**
 * Start a workout session
 */
function startWorkout(workout) {
    workoutState.activeWorkout = workout;
    workoutState.workoutStartTime = Date.now();
    workoutState.exercises = workout.exercises || [];
    workoutState.currentExercise = null;
    
    // Show workout timer
    const timerCard = document.getElementById('workoutTimer');
    if (timerCard) {
        timerCard.classList.remove('d-none');
    }
    
    // Update current exercise display
    const currentExercise = document.getElementById('currentExercise');
    if (currentExercise) {
        if (workoutState.exercises.length > 0) {
            currentExercise.textContent = `Ready: ${workout.name}`;
            showExerciseSelection();
        } else {
            currentExercise.textContent = workout.name;
        }
    }
    
    // Provide haptic feedback
    if (navigator.vibrate) {
        navigator.vibrate([100, 50, 100]);
    }
    
    showMessage(`Started: ${workout.name}`, 'success');
}

/**
 * Show exercise selection for current workout
 */
function showExerciseSelection() {
    if (!workoutState.exercises.length) return;
    
    const currentExercise = document.getElementById('currentExercise');
    if (!currentExercise) return;
    
    // Create exercise buttons
    const exerciseButtons = workoutState.exercises.map(exercise => 
        `<button class="btn btn-outline-primary btn-sm me-2 mb-2 exercise-btn" data-exercise="${exercise}">
            ${exercise}
        </button>`
    ).join('');
    
    currentExercise.innerHTML = `
        <div class="exercise-selection">
            <p class="mb-2">Select exercise:</p>
            <div class="exercise-buttons">
                ${exerciseButtons}
            </div>
        </div>
    `;
}

/**
 * Select an exercise during workout
 */
function selectExercise(exerciseName) {
    if (!workoutState.activeWorkout) return;
    
    workoutState.currentExercise = exerciseName;
    workoutState.exerciseStartTime = Date.now();
    
    const currentExercise = document.getElementById('currentExercise');
    if (currentExercise) {
        currentExercise.textContent = `Current: ${exerciseName}`;
    }
    
    // Auto-start timer if not running
    if (!app.isTimerRunning) {
        startWorkoutTimer();
    }
    
    // Provide haptic feedback
    if (navigator.vibrate) {
        navigator.vibrate(50);
    }
    
    showMessage(`Started: ${exerciseName}`, 'info');
}

/**
 * Complete current workout
 */
function completeWorkout() {
    if (!workoutState.activeWorkout) return;
    
    const duration = Math.floor((Date.now() - workoutState.workoutStartTime) / 1000 / 60);
    const calories = estimateCalories(workoutState.activeWorkout.type, duration);
    
    const completedWorkout = {
        ...workoutState.activeWorkout,
        duration: duration,
        calories: calories,
        completedAt: Date.now(),
        date: new Date().toLocaleDateString()
    };
    
    // Save to history if it's a new workout or significant duration
    if (duration >= 1) {
        saveWorkoutToHistory(completedWorkout);
    }
    
    // Reset workout state
    resetWorkoutState();
    
    showMessage(`Workout completed! Duration: ${duration} min, Calories: ${calories}`, 'success');
    
    // Provide completion feedback
    if (navigator.vibrate) {
        navigator.vibrate([200, 100, 200, 100, 200]);
    }
}

/**
 * Estimate calories burned based on workout type and duration
 */
function estimateCalories(workoutType, durationMinutes) {
    const calorieRates = {
        cardio: 8, // calories per minute
        strength: 6,
        flexibility: 3,
        sports: 7,
        general: 5
    };
    
    const rate = calorieRates[workoutType] || calorieRates.general;
    return Math.round(rate * durationMinutes);
}

/**
 * Reset workout state
 */
function resetWorkoutState() {
    workoutState.activeWorkout = null;
    workoutState.currentExercise = null;
    workoutState.exerciseStartTime = null;
    workoutState.workoutStartTime = null;
    workoutState.exercises = [];
    
    // Hide workout timer
    const timerCard = document.getElementById('workoutTimer');
    if (timerCard) {
        timerCard.classList.add('d-none');
    }
    
    // Update lists
    updateWorkoutList();
    updateRecentActivity();
}

/**
 * Repeat a workout
 */
function repeatWorkout(workoutId) {
    const workouts = getWorkoutHistory();
    const workout = workouts.find(w => w.id === workoutId);
    
    if (!workout) {
        showMessage('Workout not found', 'error');
        return;
    }
    
    // Pre-fill workout form with existing data
    document.getElementById('workoutName').value = workout.name + ' (Repeat)';
    document.getElementById('workoutType').value = workout.type;
    document.getElementById('workoutDuration').value = workout.duration;
    document.getElementById('workoutNotes').value = workout.notes || '';
    
    // Show modal
    const modal = new bootstrap.Modal(document.getElementById('addWorkoutModal'));
    modal.show();
}

/**
 * Delete a workout
 */
function deleteWorkout(workoutId) {
    if (!confirm('Are you sure you want to delete this workout?')) {
        return;
    }
    
    const workouts = getWorkoutHistory();
    const filteredWorkouts = workouts.filter(w => w.id !== workoutId);
    
    localStorage.setItem('workoutHistory', JSON.stringify(filteredWorkouts));
    
    updateWorkoutList();
    updateRecentActivity();
    
    showMessage('Workout deleted', 'success');
    
    // Provide haptic feedback
    if (navigator.vibrate) {
        navigator.vibrate(100);
    }
}

/**
 * Load active workout on app start
 */
function loadActiveWorkout() {
    const savedWorkout = localStorage.getItem('activeWorkout');
    if (savedWorkout) {
        try {
            workoutState.activeWorkout = JSON.parse(savedWorkout);
            
            // Check if workout is still recent (within 6 hours)
            const sixHoursAgo = Date.now() - (6 * 60 * 60 * 1000);
            if (workoutState.activeWorkout.startTime > sixHoursAgo) {
                // Resume workout
                const timerCard = document.getElementById('workoutTimer');
                if (timerCard) {
                    timerCard.classList.remove('d-none');
                }
                
                const currentExercise = document.getElementById('currentExercise');
                if (currentExercise) {
                    currentExercise.textContent = `Resumed: ${workoutState.activeWorkout.name}`;
                }
            } else {
                // Clear old workout
                resetWorkoutState();
                localStorage.removeItem('activeWorkout');
            }
        } catch (error) {
            console.error('Error loading active workout:', error);
            localStorage.removeItem('activeWorkout');
        }
    }
}

/**
 * Save active workout state
 */
function saveActiveWorkout() {
    if (workoutState.activeWorkout) {
        localStorage.setItem('activeWorkout', JSON.stringify(workoutState.activeWorkout));
    }
}

/**
 * Get workout statistics
 */
function getWorkoutStats() {
    const workouts = getWorkoutHistory();
    const now = new Date();
    const thisWeek = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const thisMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    
    const weeklyWorkouts = workouts.filter(w => new Date(w.timestamp) >= thisWeek);
    const monthlyWorkouts = workouts.filter(w => new Date(w.timestamp) >= thisMonth);
    
    return {
        total: workouts.length,
        weekly: weeklyWorkouts.length,
        monthly: monthlyWorkouts.length,
        totalDuration: workouts.reduce((sum, w) => sum + (w.duration || 0), 0),
        totalCalories: workouts.reduce((sum, w) => sum + (w.calories || 0), 0),
        favoriteType: getMostFrequentWorkoutType(workouts)
    };
}

/**
 * Get most frequent workout type
 */
function getMostFrequentWorkoutType(workouts) {
    const typeCount = {};
    workouts.forEach(workout => {
        typeCount[workout.type] = (typeCount[workout.type] || 0) + 1;
    });
    
    let maxCount = 0;
    let favoriteType = 'general';
    
    for (const [type, count] of Object.entries(typeCount)) {
        if (count > maxCount) {
            maxCount = count;
            favoriteType = type;
        }
    }
    
    return favoriteType;
}

// Save active workout periodically
setInterval(saveActiveWorkout, 30000);

// Initialize workouts when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    if (typeof initializeWorkouts === 'function') {
        setTimeout(initializeWorkouts, 100);
    }
});

console.log('FitTracker Pro workouts.js loaded');
