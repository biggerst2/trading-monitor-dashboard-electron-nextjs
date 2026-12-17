const { app, BrowserWindow, Tray, Menu, nativeImage } = require('electron');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

let mainWindow;
let nextProcess;
let runnerProcess;
let tray;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      contextIsolation: true,
    },
  });
  mainWindow.loadURL('http://localhost:3000');
  mainWindow.on('close', (e) => {
    e.preventDefault();
    mainWindow.hide();
  });
}

function startNext() {
  const cwd = path.resolve(__dirname, '..');
  nextProcess = spawn('node', [path.join(cwd, 'node_modules', 'next', 'dist', 'bin', 'next'), 'start', '-p', '3000'], {
    cwd,
    stdio: 'inherit',
  });
}

function startRunner() {
  if (runnerProcess && !runnerProcess.killed) return;
  const cwd = path.resolve(__dirname, '..');
  // The trading runner is not part of this repository. Point RUNNER_PATH at
  // any process that writes sniper_state.json / sniper_events.jsonl.
  const runnerPath = process.env.RUNNER_PATH;
  if (!runnerPath || !fs.existsSync(runnerPath)) return;
  runnerProcess = spawn(runnerPath, [], { cwd, stdio: 'ignore' });
}

function createTray() {
  const iconPath = path.join(__dirname, 'icon.png');
  tray = new Tray(fs.existsSync(iconPath) ? iconPath : nativeImage.createEmpty());
  const menu = Menu.buildFromTemplate([
    { label: 'Show', click: () => mainWindow.show() },
    { label: 'Start Runner', click: () => startRunner() },
    { label: 'Quit', click: () => app.quit() },
  ]);
  tray.setToolTip('6E Sniper Dashboard');
  tray.setContextMenu(menu);
}

app.whenReady().then(() => {
  startNext();
  createWindow();
  createTray();
  startRunner();
});

app.on('window-all-closed', () => {
  // keep running in tray
});

app.on('before-quit', () => {
  if (nextProcess) nextProcess.kill();
  if (runnerProcess) runnerProcess.kill();
});
