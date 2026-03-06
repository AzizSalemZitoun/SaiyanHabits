# DBZ Gamification - Troubleshooting

## If you don't see the DBZ features:

### 1. Hard Refresh the App
- Close the app completely
- Delete the data file: `%APPDATA%/habit-tracker/data.json`
- Restart: `npm start`

### 2. Check Browser Console
- Open DevTools in the Electron window (Ctrl+Shift+I)
- Look for errors in the Console tab
- Check if `window.TRANSFORMATIONS` exists by typing it in console

### 3. Verify Files Exist
- `src/gamification.js` - Should exist
- `src/app.jsx` - Should have PowerLevelWidget component
- `src/styles.css` - Should have aura animations

### 4. Clear Electron Cache
```bash
npm start
```
Then in the app, press Ctrl+Shift+I and in console type:
```javascript
location.reload(true)
```

## What You Should See:

1. **Sidebar**: Power level widget with avatar and Ki bar
2. **Dashboard**: Aura animations around progress circle
3. **New Tab**: "Statistics" button in sidebar
4. **Onboarding**: Character selection (Goku, Vegeta, Gohan)

## Test the System:

1. Complete a habit → Power level should increase
2. Check Statistics page → See training log
3. Complete all habits in a day → Get "Perfect Day" bonus

## Debug Commands:

Open DevTools (Ctrl+Shift+I) and run:
```javascript
// Check if gamification loaded
console.log(window.TRANSFORMATIONS);
console.log(window.calculatePowerLevel);

// Check current data
window.electronAPI.loadData().then(data => console.log(data));
```
