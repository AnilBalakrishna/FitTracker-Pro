# FitTracker Pro

A hybrid fitness tracking mobile app built with Apache Cordova, HTML5, CSS3, JavaScript, Bootstrap and Chart.js.

Built for the *Web and Mobile Technologies* coursework (MSc Information Systems, Dublin Business School).

## Features
- **Dashboard** with quick actions (start a workout, take a progress photo)
- **Workouts:** log workouts and use a built-in start / pause / stop timer
- **Progress tracking:** body measurements and progress photos (device camera), with charts of progress over time (Chart.js)
- **Location:** record the current position and track workout routes with GPS
- **Device feedback:** vibration cues and accelerometer input via Cordova device-motion
- **Local persistence:** data saved in `localStorage` (no backend)

## Tech stack
Apache Cordova (Android) · JavaScript · Bootstrap · Chart.js · Cordova plugins: camera, geolocation, device-motion, vibration, file, statusbar

## Project structure
```
www/
  index.html
  css/style.css
  js/app.js        app shell, dashboard, timer, camera
  js/workouts.js   workout logging
  js/progress.js   measurements and charts
  js/location.js   geolocation and route tracking
config.xml, package.json   Cordova configuration
```

## Run it
```bash
npm install
npx cordova platform add android
npx cordova plugin add cordova-plugin-camera cordova-plugin-geolocation cordova-plugin-device-motion cordova-plugin-vibration cordova-plugin-file cordova-plugin-statusbar
npx cordova run android
```
Requires the Android SDK. A debug APK can be built with `npx cordova build android`.

## Notes
Student project. Data is stored on the device only.
