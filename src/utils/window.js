const { BrowserWindow, globalShortcut, ipcMain, screen } = require('electron');
const path = require('node:path');
const storage = require('../storage');

let mouseEventsIgnored = false;

const DESKTOP_SIZE = { width: 960, height: 640 };
const MIN_DESKTOP_SIZE = { width: 720, height: 500 };
const MAX_DESKTOP_BOUND = 10000;

const ISLAND_CONTENT_WIDTH = 620;
// Keep horizontal/vertical stage padding in sync with .island-stage in CurleonApp.js.
const ISLAND_STAGE_PADDING_X = 18;
const ISLAND_STAGE_PADDING_TOP = 8;
const ISLAND_STAGE_PADDING_BOTTOM = 22;
const ISLAND_WINDOW_WIDTH = ISLAND_CONTENT_WIDTH + 2 * ISLAND_STAGE_PADDING_X;
const ISLAND_TOP_OFFSET = 4;
const ISLAND_MIN_HEIGHT = 60 + ISLAND_STAGE_PADDING_TOP + ISLAND_STAGE_PADDING_BOTTOM;
const MAX_ISLAND_HEIGHT = 480 + ISLAND_STAGE_PADDING_TOP + ISLAND_STAGE_PADDING_BOTTOM;

function getCenteredDesktopBounds(display) {
    const workArea = display.workArea || display.bounds;
    const width = Math.min(DESKTOP_SIZE.width, workArea.width);
    const height = Math.min(DESKTOP_SIZE.height, workArea.height);
    return {
        x: workArea.x + Math.round((workArea.width - width) / 2),
        y: workArea.y + Math.round((workArea.height - height) / 2),
        width,
        height,
    };
}

function createWindow(sendToRenderer, geminiSessionRef) {
    const display = screen.getPrimaryDisplay();
    const desktopBounds = getCenteredDesktopBounds(display);

    const mainWindow = new BrowserWindow({
        width: desktopBounds.width,
        height: desktopBounds.height,
        minWidth: Math.min(MIN_DESKTOP_SIZE.width, desktopBounds.width),
        minHeight: Math.min(MIN_DESKTOP_SIZE.height, desktopBounds.height),
        resizable: true,
        frame: false,
        transparent: true,
        hasShadow: false,
        alwaysOnTop: false,
        icon: path.join(__dirname, '../assets/Curleon.png'),
        webPreferences: {
            nodeIntegration: true,
            contextIsolation: false, // TODO: change to true
            backgroundThrottling: false,
            enableBlinkFeatures: 'GetDisplayMedia',
            webSecurity: true,
            allowRunningInsecureContent: false,
        },
        backgroundColor: '#00000000',
    });

    mainWindow.setBounds(desktopBounds, false);

    const { session, desktopCapturer } = require('electron');
    session.defaultSession.setDisplayMediaRequestHandler(
        (request, callback) => {
            desktopCapturer.getSources({ types: ['screen'] }).then(sources => {
                callback({ video: sources[0], audio: 'loopback' });
            });
        },
        { useSystemPicker: true }
    );

    mainWindow.setContentProtection(true);

    // Hide from Windows taskbar
    if (process.platform === 'win32') {
        try {
            mainWindow.setSkipTaskbar(true);
        } catch (error) {
            console.warn('Could not hide from taskbar:', error.message);
        }
    }

    // Hide from Mission Control on macOS
    if (process.platform === 'darwin') {
        try {
            mainWindow.setHiddenInMissionControl(true);
        } catch (error) {
            console.warn('Could not hide from Mission Control:', error.message);
        }
    }

    mainWindow.loadFile(path.join(__dirname, '../index.html'));

    // After window is created, initialize keybinds
    mainWindow.webContents.once('dom-ready', () => {
        setTimeout(() => {
            const defaultKeybinds = getDefaultKeybinds();
            let keybinds = defaultKeybinds;

            // Load keybinds from storage
            const savedKeybinds = storage.getKeybinds();
            if (savedKeybinds) {
                keybinds = { ...defaultKeybinds, ...savedKeybinds };
            }

            updateGlobalShortcuts(keybinds, mainWindow, sendToRenderer, geminiSessionRef);
        }, 150);
    });

    setupWindowIpcHandlers(mainWindow, sendToRenderer, geminiSessionRef);

    return mainWindow;
}

function getDefaultKeybinds() {
    const isMac = process.platform === 'darwin';
    return {
        moveUp: isMac ? 'Alt+Up' : 'Ctrl+Up',
        moveDown: isMac ? 'Alt+Down' : 'Ctrl+Down',
        moveLeft: isMac ? 'Alt+Left' : 'Ctrl+Left',
        moveRight: isMac ? 'Alt+Right' : 'Ctrl+Right',
        toggleVisibility: isMac ? 'Cmd+\\' : 'Ctrl+\\',
        toggleClickThrough: isMac ? 'Cmd+M' : 'Ctrl+M',
        nextStep: isMac ? 'Cmd+Enter' : 'Ctrl+Enter',
        previousResponse: isMac ? 'Cmd+[' : 'Ctrl+[',
        nextResponse: isMac ? 'Cmd+]' : 'Ctrl+]',
        scrollUp: isMac ? 'Cmd+Shift+Up' : 'Ctrl+Shift+Up',
        scrollDown: isMac ? 'Cmd+Shift+Down' : 'Ctrl+Shift+Down',
        emergencyErase: isMac ? 'Cmd+Shift+E' : 'Ctrl+Shift+E',
    };
}

function updateGlobalShortcuts(keybinds, mainWindow, sendToRenderer, geminiSessionRef) {
    console.log('Updating global shortcuts with:', keybinds);

    // Unregister all existing shortcuts
    globalShortcut.unregisterAll();

    const primaryDisplay = screen.getPrimaryDisplay();
    const { width, height } = primaryDisplay.workAreaSize;
    const moveIncrement = Math.floor(Math.min(width, height) * 0.1);

    const movementActions = {
        moveUp: () => {
            if (!mainWindow.isVisible()) return;
            const [currentX, currentY] = mainWindow.getPosition();
            mainWindow.setPosition(currentX, currentY - moveIncrement);
        },
        moveDown: () => {
            if (!mainWindow.isVisible()) return;
            const [currentX, currentY] = mainWindow.getPosition();
            mainWindow.setPosition(currentX, currentY + moveIncrement);
        },
        moveLeft: () => {
            if (!mainWindow.isVisible()) return;
            const [currentX, currentY] = mainWindow.getPosition();
            mainWindow.setPosition(currentX - moveIncrement, currentY);
        },
        moveRight: () => {
            if (!mainWindow.isVisible()) return;
            const [currentX, currentY] = mainWindow.getPosition();
            mainWindow.setPosition(currentX + moveIncrement, currentY);
        },
    };

    Object.keys(movementActions).forEach(action => {
        const keybind = keybinds[action];
        if (keybind) {
            try {
                globalShortcut.register(keybind, movementActions[action]);
                console.log(`Registered ${action}: ${keybind}`);
            } catch (error) {
                console.error(`Failed to register ${action} (${keybind}):`, error);
            }
        }
    });

    // Register toggle visibility shortcut
    if (keybinds.toggleVisibility) {
        try {
            globalShortcut.register(keybinds.toggleVisibility, () => {
                toggleWindowVisibility(mainWindow);
            });
            console.log(`Registered toggleVisibility: ${keybinds.toggleVisibility}`);
        } catch (error) {
            console.error(`Failed to register toggleVisibility (${keybinds.toggleVisibility}):`, error);
        }
    }

    // Register toggle click-through shortcut
    if (keybinds.toggleClickThrough) {
        try {
            globalShortcut.register(keybinds.toggleClickThrough, () => {
                setClickThrough(mainWindow, !mouseEventsIgnored);
            });
            console.log(`Registered toggleClickThrough: ${keybinds.toggleClickThrough}`);
        } catch (error) {
            console.error(`Failed to register toggleClickThrough (${keybinds.toggleClickThrough}):`, error);
        }
    }

    // Register next step shortcut (either starts session or takes screenshot based on view)
    if (keybinds.nextStep) {
        try {
            globalShortcut.register(keybinds.nextStep, async () => {
                console.log('Next step shortcut triggered');
                try {
                    // Determine the shortcut key format
                    const isMac = process.platform === 'darwin';
                    const shortcutKey = isMac ? 'cmd+enter' : 'ctrl+enter';

                    // Use the new handleShortcut function
                    mainWindow.webContents.executeJavaScript(`
                        curleon.handleShortcut('${shortcutKey}');
                    `);
                } catch (error) {
                    console.error('Error handling next step shortcut:', error);
                }
            });
            console.log(`Registered nextStep: ${keybinds.nextStep}`);
        } catch (error) {
            console.error(`Failed to register nextStep (${keybinds.nextStep}):`, error);
        }
    }

    // Register previous response shortcut
    if (keybinds.previousResponse) {
        try {
            globalShortcut.register(keybinds.previousResponse, () => {
                console.log('Previous response shortcut triggered');
                sendToRenderer('navigate-previous-response');
            });
            console.log(`Registered previousResponse: ${keybinds.previousResponse}`);
        } catch (error) {
            console.error(`Failed to register previousResponse (${keybinds.previousResponse}):`, error);
        }
    }

    // Register next response shortcut
    if (keybinds.nextResponse) {
        try {
            globalShortcut.register(keybinds.nextResponse, () => {
                console.log('Next response shortcut triggered');
                sendToRenderer('navigate-next-response');
            });
            console.log(`Registered nextResponse: ${keybinds.nextResponse}`);
        } catch (error) {
            console.error(`Failed to register nextResponse (${keybinds.nextResponse}):`, error);
        }
    }

    // Register scroll up shortcut
    if (keybinds.scrollUp) {
        try {
            globalShortcut.register(keybinds.scrollUp, () => {
                console.log('Scroll up shortcut triggered');
                sendToRenderer('scroll-response-up');
            });
            console.log(`Registered scrollUp: ${keybinds.scrollUp}`);
        } catch (error) {
            console.error(`Failed to register scrollUp (${keybinds.scrollUp}):`, error);
        }
    }

    // Register scroll down shortcut
    if (keybinds.scrollDown) {
        try {
            globalShortcut.register(keybinds.scrollDown, () => {
                console.log('Scroll down shortcut triggered');
                sendToRenderer('scroll-response-down');
            });
            console.log(`Registered scrollDown: ${keybinds.scrollDown}`);
        } catch (error) {
            console.error(`Failed to register scrollDown (${keybinds.scrollDown}):`, error);
        }
    }

    // Register emergency erase shortcut
    if (keybinds.emergencyErase) {
        try {
            globalShortcut.register(keybinds.emergencyErase, () => {
                console.log('Emergency Erase triggered!');
                if (mainWindow && !mainWindow.isDestroyed()) {
                    mainWindow.hide();

                    if (geminiSessionRef.current) {
                        geminiSessionRef.current.close();
                        geminiSessionRef.current = null;
                    }

                    sendToRenderer('clear-sensitive-data');

                    setTimeout(() => {
                        const { app } = require('electron');
                        app.quit();
                    }, 300);
                }
            });
            console.log(`Registered emergencyErase: ${keybinds.emergencyErase}`);
        } catch (error) {
            console.error(`Failed to register emergencyErase (${keybinds.emergencyErase}):`, error);
        }
    }
}

function setupWindowIpcHandlers(mainWindow, sendToRenderer, geminiSessionRef) {
    let sessionActive = false;
    let islandHeight = ISLAND_MIN_HEIGHT;
    let desktopBounds = null;

    function setDesktopBounds(savedBounds) {
        const targetBounds = savedBounds || getCenteredDesktopBounds(screen.getDisplayMatching(mainWindow.getBounds()));
        const display = screen.getDisplayMatching(targetBounds);
        const workArea = display.workArea || display.bounds;

        const width = Math.max(Math.min(MIN_DESKTOP_SIZE.width, workArea.width), Math.min(targetBounds.width, workArea.width));
        const height = Math.max(Math.min(MIN_DESKTOP_SIZE.height, workArea.height), Math.min(targetBounds.height, workArea.height));
        const x = Math.max(workArea.x, Math.min(targetBounds.x, workArea.x + workArea.width - width));
        const y = Math.max(workArea.y, Math.min(targetBounds.y, workArea.y + workArea.height - height));

        mainWindow.setResizable(true);
        mainWindow.setMinimumSize(Math.min(MIN_DESKTOP_SIZE.width, workArea.width), Math.min(MIN_DESKTOP_SIZE.height, workArea.height));
        mainWindow.setMaximumSize(MAX_DESKTOP_BOUND, MAX_DESKTOP_BOUND);
        mainWindow.setBounds({ x, y, width, height }, false);
    }

    function setIslandBounds(height = islandHeight, { recenter = false } = {}) {
        const currentBounds = mainWindow.getBounds();
        const display = screen.getDisplayMatching(currentBounds);
        const workArea = display.workArea || display.bounds;
        const width = Math.min(ISLAND_WINDOW_WIDTH, workArea.width);

        islandHeight = Math.max(ISLAND_MIN_HEIGHT, Math.min(MAX_ISLAND_HEIGHT, Math.round(height)));

        const x = recenter
            ? workArea.x + Math.round((workArea.width - width) / 2)
            : Math.max(workArea.x, Math.min(currentBounds.x, workArea.x + workArea.width - width));
        const y = recenter
            ? workArea.y + ISLAND_TOP_OFFSET
            : Math.max(workArea.y, Math.min(currentBounds.y, workArea.y + workArea.height - islandHeight));

        mainWindow.setResizable(true);
        mainWindow.setMinimumSize(width, ISLAND_MIN_HEIGHT);
        mainWindow.setMaximumSize(width, MAX_ISLAND_HEIGHT);
        mainWindow.setBounds({ x, y, width, height: islandHeight }, false);
        mainWindow.setResizable(false);
    }

    function setSessionAlwaysOnTop(enabled) {
        if (process.platform === 'win32') {
            mainWindow.setAlwaysOnTop(enabled, enabled ? 'screen-saver' : 'normal', enabled ? 1 : 0);
        } else {
            mainWindow.setAlwaysOnTop(enabled);
        }
        mainWindow.setVisibleOnAllWorkspaces(enabled, { visibleOnFullScreen: enabled });
    }

    ipcMain.on('view-changed', (event, view) => {
        if (!mainWindow.isDestroyed()) {
            setSessionAlwaysOnTop(sessionActive);
        }
    });

    ipcMain.handle('session-notch:enter', event => {
        if (event.sender !== mainWindow.webContents || mainWindow.isDestroyed()) {
            return { success: false, error: 'Main window is unavailable' };
        }

        try {
            if (!sessionActive) {
                desktopBounds = mainWindow.getBounds();
            }
            sessionActive = true;
            setSessionAlwaysOnTop(true);
            setIslandBounds(ISLAND_MIN_HEIGHT, { recenter: true });
            mainWindow.show();
            return { success: true };
        } catch (error) {
            sessionActive = false;
            console.error('Error entering session island:', error);
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('app-notch:resize', (event, size) => {
        if (event.sender !== mainWindow.webContents || mainWindow.isDestroyed()) {
            return { success: false, error: 'Main window is unavailable' };
        }

        if (!sessionActive) {
            return { success: true };
        }

        if (!size || !Number.isFinite(size.height)) {
            return { success: false, error: 'Invalid island dimensions' };
        }

        try {
            setIslandBounds(size.height, { recenter: false });
            return { success: true };
        } catch (error) {
            console.error('Error resizing session island:', error);
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('session-notch:exit', event => {
        if (event.sender !== mainWindow.webContents || mainWindow.isDestroyed()) {
            return { success: false, error: 'Main window is unavailable' };
        }

        try {
            sessionActive = false;
            setSessionAlwaysOnTop(false);
            setDesktopBounds(desktopBounds);
            desktopBounds = null;
            mainWindow.show();
            mainWindow.focus();
            return { success: true };
        } catch (error) {
            console.error('Error exiting session island:', error);
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('window-minimize', () => {
        if (!mainWindow.isDestroyed()) {
            mainWindow.minimize();
        }
    });

    ipcMain.on('update-keybinds', (event, newKeybinds) => {
        if (!mainWindow.isDestroyed()) {
            updateGlobalShortcuts(newKeybinds, mainWindow, sendToRenderer, geminiSessionRef);
        }
    });

    ipcMain.handle('toggle-window-visibility', async event => {
        try {
            if (!toggleWindowVisibility(mainWindow)) {
                return { success: false, error: 'Window has been destroyed' };
            }
            return { success: true };
        } catch (error) {
            console.error('Error toggling window visibility:', error);
            return { success: false, error: error.message };
        }
    });
}

function setClickThrough(mainWindow, enabled) {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    mouseEventsIgnored = enabled;
    if (mouseEventsIgnored) {
        mainWindow.setIgnoreMouseEvents(true, { forward: true });
        console.log('Mouse events ignored');
    } else {
        mainWindow.setIgnoreMouseEvents(false);
        console.log('Mouse events enabled');
    }
    mainWindow.webContents.send('click-through-toggled', mouseEventsIgnored);
}

function toggleWindowVisibility(mainWindow) {
    if (!mainWindow || mainWindow.isDestroyed()) return false;
    if (mainWindow.isVisible()) {
        mainWindow.hide();
    } else {
        if (mainWindow.isMinimized()) {
            mainWindow.restore();
        }
        mainWindow.showInactive();
    }
    return true;
}

function revealWindowForInteraction(mainWindow) {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    if (mouseEventsIgnored) {
        setClickThrough(mainWindow, false);
    }
    if (mainWindow.isMinimized()) {
        mainWindow.restore();
    }
    if (!mainWindow.isVisible()) {
        mainWindow.show();
    }
    mainWindow.focus();
}

module.exports = {
    createWindow,
    getDefaultKeybinds,
    updateGlobalShortcuts,
    setupWindowIpcHandlers,
    toggleWindowVisibility,
    revealWindowForInteraction,
};
