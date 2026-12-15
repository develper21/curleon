const { Menu, Tray, nativeImage } = require('electron');
const path = require('node:path');

let trayInstance = null;

function createTrayIcon() {
    const iconPath = path.join(__dirname, '../assets/Curleon.png');
    const icon = nativeImage.createFromPath(iconPath);
    if (icon.isEmpty()) {
        console.warn('Tray icon failed to load from:', iconPath);
        return icon;
    }
    return icon.resize({ width: 22, height: 22 });
}

/**
 * Create the system tray icon and context menu for quick access to window, settings, help, and quit.
 */
function createTray(mainWindow, { onQuit, revealWindow } = {}) {
    destroyTray();

    try {
        const icon = createTrayIcon();
        trayInstance = new Tray(icon);
        trayInstance.setToolTip('Curleon');
    } catch (error) {
        console.warn('Could not create system tray icon:', error.message);
        trayInstance = null;
        return null;
    }

    const navigateTo = view => {
        if (!mainWindow || mainWindow.isDestroyed()) return;
        if (revealWindow) {
            revealWindow(mainWindow);
        } else {
            if (!mainWindow.isVisible()) mainWindow.show();
            mainWindow.focus();
        }
        mainWindow.webContents.send('tray-navigate', view);
    };

    const toggleVisibility = () => {
        if (!mainWindow || mainWindow.isDestroyed()) return;
        if (mainWindow.isVisible() && !mainWindow.isMinimized()) {
            mainWindow.hide();
        } else if (revealWindow) {
            revealWindow(mainWindow);
        } else {
            if (mainWindow.isMinimized()) mainWindow.restore();
            mainWindow.show();
            mainWindow.focus();
        }
    };

    const updateContextMenu = () => {
        if (!trayInstance || trayInstance.isDestroyed()) return;
        const isVisible = Boolean(mainWindow && !mainWindow.isDestroyed() && mainWindow.isVisible() && !mainWindow.isMinimized());

        const contextMenu = Menu.buildFromTemplate([
            {
                label: isVisible ? 'Hide Window' : 'Show Window',
                click: toggleVisibility,
            },
            { type: 'separator' },
            {
                label: 'Settings',
                click: () => navigateTo('customize'),
            },
            {
                label: 'Help',
                click: () => navigateTo('help'),
            },
            { type: 'separator' },
            {
                label: 'Quit',
                click: () => {
                    if (onQuit) {
                        onQuit();
                    }
                },
            },
        ]);

        trayInstance.setContextMenu(contextMenu);
    };

    updateContextMenu();

    trayInstance.on('click', toggleVisibility);

    if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.on('show', updateContextMenu);
        mainWindow.on('hide', updateContextMenu);
        mainWindow.on('minimize', updateContextMenu);
        mainWindow.on('restore', updateContextMenu);
    }

    return trayInstance;
}

function destroyTray() {
    if (trayInstance && !trayInstance.isDestroyed()) {
        trayInstance.destroy();
    }
    trayInstance = null;
}

module.exports = {
    createTray,
    destroyTray,
};
