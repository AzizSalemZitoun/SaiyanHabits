const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');

let DATA_PATH;
let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    },
    backgroundColor: '#0a0a0a'
  });

  mainWindow.loadFile('src/index.html');
}

function initializeData() {
  if (!fs.existsSync(DATA_PATH)) {
    const initialData = {
      habits: [],
      dailyTracking: [],
      tasks: [],
      journal: [],
      gamification: {
        powerLevel: 0,
        achievements: [],
        selectedCharacter: 'goku',
        lastTransformation: 'base'
      }
    };
    fs.writeFileSync(DATA_PATH, JSON.stringify(initialData, null, 2));
  }
}

function loadData() {
  try {
    const data = fs.readFileSync(DATA_PATH, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    return { 
      habits: [], 
      dailyTracking: [], 
      tasks: [], 
      journal: [],
      gamification: {
        powerLevel: 0,
        achievements: [],
        selectedCharacter: 'goku',
        lastTransformation: 'base'
      }
    };
  }
}

function saveData(data) {
  fs.writeFileSync(DATA_PATH, JSON.stringify(data, null, 2));
}

app.whenReady().then(() => {
  DATA_PATH = path.join(app.getPath('userData'), 'data.json');
  initializeData();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

ipcMain.handle('load-data', () => loadData());
ipcMain.handle('save-data', (event, data) => {
  saveData(data);
  return { success: true };
});
