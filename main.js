const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');

let mainWindow;
let detailWindow;
let itineraryWindow;

const dataDir = path.join(__dirname, 'data');
const itineraryFile = path.join(dataDir, 'itineraries.json');
const recentFile = path.join(dataDir, 'recent.json');

if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir);
}
if (!fs.existsSync(itineraryFile)) {
    fs.writeFileSync(itineraryFile, '[]');
}
if (!fs.existsSync(recentFile)) {
    fs.writeFileSync(recentFile, '[]');
}

function createMainWindow() {
    mainWindow = new BrowserWindow({
        width: 1000,
        height: 800,
        webPreferences: {
            nodeIntegration: true,
            contextIsolation: false,
        },
    });
    mainWindow.loadFile('renderer/index.html'); 
}

function createDetailWindow(countryData) {
    if (detailWindow) {
        detailWindow.close();
    }
    
    detailWindow = new BrowserWindow({
        width: 900,
        height: 800,
        title: `Details for ${countryData.officialName}`,
        webPreferences: {
            nodeIntegration: true,
            contextIsolation: false,
        },
    });

    detailWindow.loadFile('renderer/detail.html');

    detailWindow.webContents.on('did-finish-load', () => {
        detailWindow.webContents.send('country-data-loaded', countryData);
    });

    detailWindow.on('closed', () => {
        detailWindow = null;
    });
}

function createItineraryWindow(countryName) {
    if (itineraryWindow) {
        itineraryWindow.focus();
        return;
    }

    itineraryWindow = new BrowserWindow({
        width: 750,
        height: 700,
        title: `Itineraries for ${countryName}`,
        webPreferences: {
            nodeIntegration: true,
            contextIsolation: false,
        },
    });

    itineraryWindow.loadFile('renderer/itinerary.html');

    itineraryWindow.webContents.on('did-finish-load', () => {
        itineraryWindow.webContents.send('country-selected', countryName);
    });

    itineraryWindow.on('closed', () => {
        itineraryWindow = null;
    });
}

ipcMain.on('open-detail-window', (event, countryData) => {
    createDetailWindow(countryData);
});

ipcMain.on('open-itinerary-window', (event, countryName) => {
    createItineraryWindow(countryName);
});

function readAllItineraries() {
    const data = fs.readFileSync(itineraryFile, 'utf8');
    return data ? JSON.parse(data) : [];
}

ipcMain.handle('read-itineraries', async (event, country) => {
    const itineraries = readAllItineraries();
    return itineraries.filter(item => item.country === country);
});

ipcMain.on('save-itinerary', (event, itinerary) => {
    let itineraries = readAllItineraries();

    if (itinerary.id) {
        const index = itineraries.findIndex(i => i.id === itinerary.id);
        if (index !== -1) {
            itineraries[index] = itinerary;
        }
    } else {
        itinerary.id = Date.now().toString(); 
        itineraries.push(itinerary);
    }

    fs.writeFileSync(itineraryFile, JSON.stringify(itineraries, null, 2));
    event.reply('itinerary-saved', itinerary.id);
});

ipcMain.on('delete-itinerary', (event, id) => {
    let itineraries = readAllItineraries();
    const updatedItineraries = itineraries.filter(i => i.id !== id);

    fs.writeFileSync(itineraryFile, JSON.stringify(updatedItineraries, null, 2));
    event.reply('itinerary-deleted', id);
});

function readRecentSearches() {
    const data = fs.readFileSync(recentFile, 'utf8');
    return data ? JSON.parse(data) : [];
}

ipcMain.handle('read-recent-searches', async () => {
    return readRecentSearches();
});

ipcMain.on('add-recent-search', (event, country) => {
    let searches = readRecentSearches();
    
    const newEntry = {
        name: country.officialName,
        flag: country.flagSvg,
        data: country 
    };

    searches = searches.filter(s => s.name !== newEntry.name);

    searches.unshift(newEntry);

    if (searches.length > 5) {
        searches.pop();
    }

    fs.writeFileSync(recentFile, JSON.stringify(searches, null, 2));
});

ipcMain.on('delete-recent-search', (event, countryName) => {
    let searches = readRecentSearches();
    const updatedSearches = searches.filter(s => s.name !== countryName);
    fs.writeFileSync(recentFile, JSON.stringify(updatedSearches, null, 2));
    event.reply('recent-search-deleted');
});

app.whenReady().then(createMainWindow);

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit();
    }
});

app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
        createMainWindow();
    }
});