const { app, BrowserWindow, ipcMain, session, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');
const { exec } = require('child_process');

let autoUpdater = null;
try {
  ({ autoUpdater } = require('electron-updater'));
} catch {
  // Fallback to manifest-based updater if electron-updater is unavailable
}

const CHROME_USER_AGENT =
  process.platform === 'darwin'
    ? 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/133.0.0.0 Safari/537.36'
    : 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/133.0.0.0 Safari/537.36';

const ACCOUNT_COLORS = [
  '#6366f1',
  '#8b5cf6',
  '#ec4899',
  '#f43f5e',
  '#f97316',
  '#eab308',
  '#22c55e',
  '#14b8a6',
  '#06b6d4',
  '#3b82f6',
  '#a855f7',
  '#10b981',
];

function getDefaultConfig() {
  return {
    targetUrl: 'https://muse.ai',
    layoutMode: 'tabs', // 'tabs' | 'grid'
    gridPreset: '2x2', // '2x2' | '3x2' | '4x2' | '5x2'
    vpnGuard: false,
    homeIp: null,
    autoLoadAll: false,
    nextAccountId: 11,
    accounts: Array.from({ length: 10 }, (_, idx) => ({
      id: idx + 1,
      name: `Akun ${idx + 1}`,
      color: ACCOUNT_COLORS[idx % ACCOUNT_COLORS.length],
      customUrl: '',
    })),
  };
}

function getConfigPath() {
  return path.join(app.getPath('userData'), 'vic-muse-config.json');
}

function loadConfig() {
  const configPath = getConfigPath();
  const defaults = getDefaultConfig();
  try {
    if (fs.existsSync(configPath)) {
      const parsed = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
      const rawAccounts =
        Array.isArray(parsed.accounts) && parsed.accounts.length > 0
          ? parsed.accounts
          : defaults.accounts;

      const normalizedAccounts = rawAccounts.map((acc, idx) => ({
        id: Number(acc.id) || idx + 1,
        name: acc.name || `Akun ${idx + 1}`,
        color: acc.color || ACCOUNT_COLORS[idx % ACCOUNT_COLORS.length],
        customUrl: acc.customUrl || '',
      }));

      const maxId = normalizedAccounts.reduce((max, a) => Math.max(max, a.id), 0);
      const nextAccountId = Math.max(Number(parsed.nextAccountId) || 0, maxId + 1);

      return {
        ...defaults,
        ...parsed,
        nextAccountId,
        accounts: normalizedAccounts,
      };
    }
  } catch (err) {
    console.error('Failed to read config:', err);
  }
  return defaults;
}

function saveConfig(config) {
  const configPath = getConfigPath();
  try {
    fs.mkdirSync(path.dirname(configPath), { recursive: true });
    fs.writeFileSync(configPath, JSON.stringify(config, null, 2), 'utf-8');
    return { ok: true };
  } catch (err) {
    console.error('Failed to save config:', err);
    return { ok: false, error: err.message };
  }
}

function configureAccountSession(accountId) {
  const partitionName = `persist:vic-muse-${accountId}`;
  const ses = session.fromPartition(partitionName);
  ses.setUserAgent(CHROME_USER_AGENT);
}

function configureAllAccountSessions() {
  const cfg = loadConfig();
  cfg.accounts.forEach((acc) => configureAccountSession(acc.id));
}

// --- System & Electron Process Performance Monitor ---
let prevCpuSnapshot = null;

function readCpuTimes() {
  const cpus = os.cpus();
  let idle = 0;
  let total = 0;
  for (const cpu of cpus) {
    idle += cpu.times.idle;
    total +=
      cpu.times.user +
      cpu.times.nice +
      cpu.times.sys +
      cpu.times.idle +
      cpu.times.irq;
  }
  return { idle, total, count: cpus.length, model: cpus[0]?.model || 'CPU' };
}

function getSystemPerformance() {
  const current = readCpuTimes();
  let cpuPercent = 0;
  if (prevCpuSnapshot) {
    const idleDiff = current.idle - prevCpuSnapshot.idle;
    const totalDiff = current.total - prevCpuSnapshot.total;
    if (totalDiff > 0) {
      cpuPercent = Math.max(0, Math.min(100, Math.round((1 - idleDiff / totalDiff) * 100)));
    }
  }
  prevCpuSnapshot = current;

  const totalMemBytes = os.totalmem();
  const freeMemBytes = os.freemem();
  const usedMemBytes = Math.max(0, totalMemBytes - freeMemBytes);
  const ramPercent = totalMemBytes > 0 ? Math.round((usedMemBytes / totalMemBytes) * 100) : 0;

  const metrics = app.getAppMetrics();
  let appMemoryKB = 0;
  let appCpuPercent = 0;
  let rendererCount = 0;

  for (const m of metrics) {
    appMemoryKB += m.memory?.workingSetSize || 0;
    appCpuPercent += m.cpu?.percentCPUUsage || 0;
    if (m.type === 'Tab' || m.type === 'Renderer') {
      rendererCount++;
    }
  }

  const totalMemGB = totalMemBytes / (1024 ** 3);
  const usedMemGB = usedMemBytes / (1024 ** 3);
  const freeMemGB = freeMemBytes / (1024 ** 3);
  const appMemMB = Math.round(appMemoryKB / 1024);

  // Conservative estimate: keep ~2.5 GB for OS, ~320 MB per active Chromium webview
  const usableForTabsGB = Math.max(1, totalMemGB - 2.5);
  const estimatedMaxActiveTabs = Math.max(2, Math.floor((usableForTabsGB * 1024) / 320));

  let health = 'good'; // 'good' | 'warn' | 'critical'
  let advice = 'Kinerja device aman. Kamu masih bisa menambah dan membuka akun bersamaan.';
  if (cpuPercent >= 85 || ramPercent >= 88) {
    health = 'critical';
    advice = 'Mendekati batas device! Klik "Tidurkan Tab Lain" untuk menghemat RAM sebelum membuka akun baru.';
  } else if (cpuPercent >= 70 || ramPercent >= 75) {
    health = 'warn';
    advice = 'Beban CPU/RAM mulai tinggi. Pertimbangkan menidurkan tab yang tidak sedang dipakai.';
  }

  return {
    cpuPercent,
    cpuCores: current.count,
    cpuModel: current.model.trim(),
    totalMemGB: Number(totalMemGB.toFixed(1)),
    usedMemGB: Number(usedMemGB.toFixed(1)),
    freeMemGB: Number(freeMemGB.toFixed(1)),
    ramPercent,
    appMemMB,
    appCpuPercent: Math.round(appCpuPercent),
    processCount: metrics.length,
    rendererCount,
    estimatedMaxActiveTabs,
    health,
    advice,
  };
}

// --- Urban VPN Helpers ---
function detectUrbanProcess() {
  return new Promise((resolve) => {
    if (process.platform === 'win32') {
      const cmd =
        'powershell -NoProfile -NonInteractive -Command "Get-Process -ErrorAction SilentlyContinue | Where-Object { $_.ProcessName -match \'urban\' -or ($_.Path -and $_.Path -match \'Urban\') } | Select-Object -First 1 -ExpandProperty ProcessName"';
      exec(cmd, { timeout: 4000, windowsHide: true }, (err, stdout) => {
        resolve(!err && Boolean((stdout || '').trim()));
      });
      return;
    }

    const cmd = 'pgrep -ifl "urban"';
    exec(cmd, { timeout: 3000 }, (err, stdout) => {
      if (err || !stdout) {
        resolve(false);
        return;
      }
      const lines = stdout
        .trim()
        .split('\n')
        .filter((l) => l.toLowerCase().includes('urban') && !l.toLowerCase().includes('pgrep'));
      resolve(lines.length > 0);
    });
  });
}

async function fetchIpInfo() {
  const providers = [
    async () => {
      const res = await fetch('https://ipwho.is/', {
        signal: AbortSignal.timeout(6000),
        headers: { 'User-Agent': 'VIC-MUSE/1.0' },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (data.success === false) throw new Error(data.message || 'ipwho.is failed');
      return {
        ip: data.ip,
        country: data.country || 'Unknown',
        countryCode: data.country_code || '',
        city: data.city || '',
        isp: data.connection?.isp || data.connection?.org || 'Unknown ISP',
      };
    },
    async () => {
      const res = await fetch('https://ipapi.co/json/', {
        signal: AbortSignal.timeout(6000),
        headers: { 'User-Agent': 'VIC-MUSE/1.0' },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (data.error) throw new Error(data.reason || 'ipapi.co failed');
      return {
        ip: data.ip,
        country: data.country_name || 'Unknown',
        countryCode: data.country_code || '',
        city: data.city || '',
        isp: data.org || 'Unknown ISP',
      };
    },
  ];

  for (const provider of providers) {
    try {
      return await provider();
    } catch {
      // Try next provider
    }
  }
  return null;
}

function launchUrbanApp() {
  return new Promise((resolve) => {
    if (process.platform === 'darwin') {
      // Auto-discover any Urban VPN .app in /Applications first
      const candidates = ['Urban VPN', 'UrbanVPN', 'Urban VPN Desktop', 'UrbanVPNDesktop'];
      try {
        const apps = fs.readdirSync('/Applications');
        for (const entry of apps) {
          if (entry.toLowerCase().includes('urban') && entry.endsWith('.app')) {
            const name = entry.replace(/\.app$/i, '');
            if (!candidates.includes(name)) candidates.unshift(name);
          }
        }
      } catch {
        // ignore if /Applications cannot be listed
      }

      const tryNext = (idx) => {
        if (idx >= candidates.length) {
          resolve({
            ok: false,
            error: 'Aplikasi Urban VPN tidak ditemukan di /Applications. Pastikan Urban VPN sudah terinstall.',
          });
          return;
        }
        exec(`open -a "${candidates[idx]}"`, (err) => {
          if (!err) {
            resolve({ ok: true, launched: candidates[idx] });
          } else {
            tryNext(idx + 1);
          }
        });
      };
      tryNext(0);
    } else if (process.platform === 'win32') {
      const localAppData = process.env.LOCALAPPDATA || '';
      const programData = process.env.ProgramData || 'C:\\ProgramData';
      const paths = [
        'C:\\Program Files\\UrbanVPN\\bin\\urbanvpn-gui.exe',
        'C:\\Program Files\\UrbanVPN\\UrbanVPN.exe',
        'C:\\Program Files (x86)\\UrbanVPN\\bin\\urbanvpn-gui.exe',
        'C:\\Program Files (x86)\\UrbanVPN\\UrbanVPN.exe',
        'C:\\Program Files\\Urban VPN\\Urban VPN.exe',
        'C:\\Program Files (x86)\\Urban VPN\\Urban VPN.exe',
        localAppData ? path.join(localAppData, 'Programs', 'UrbanVPN', 'UrbanVPN.exe') : '',
        path.join(programData, 'Microsoft', 'Windows', 'Start Menu', 'Programs', 'UrbanVPN', 'UrbanVPN.lnk'),
        path.join(programData, 'Microsoft', 'Windows', 'Start Menu', 'Programs', 'Urban VPN.lnk'),
      ].filter(Boolean);
      const found = paths.find((p) => fs.existsSync(p));
      if (found) {
        shell.openPath(found).then((errMsg) => {
          if (errMsg) resolve({ ok: false, error: errMsg });
          else resolve({ ok: true, launched: found });
        });
      } else {
        resolve({
          ok: false,
          error: 'Aplikasi Urban VPN tidak ditemukan di Program Files. Silakan buka Urban VPN secara manual.',
        });
      }
    } else {
      resolve({
        ok: false,
        error: 'Silakan buka Urban VPN dari menu sistem operasi Anda.',
      });
    }
  });
}

let mainWindow = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1024,
    minHeight: 680,
    title: 'VIC MUSE — Multi-Account Muse AI + Urban VPN',
    icon: path.join(__dirname, 'renderer', 'assets', 'logo.png'),
    backgroundColor: '#0b0f19',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      webviewTag: true,
    },
  });

  mainWindow.loadFile(path.join(__dirname, 'renderer', 'index.html'));

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// Keep OAuth popups (Google, Apple, SSO) inside the same isolated account partition
app.on('web-contents-created', (_, contents) => {
  if (contents.getType() === 'webview') {
    contents.setWindowOpenHandler(({ url }) => {
      const popupWin = new BrowserWindow({
        width: 520,
        height: 680,
        parent: mainWindow || undefined,
        title: 'Login — VIC MUSE',
        backgroundColor: '#0b0f19',
        autoHideMenuBar: true,
        webPreferences: {
          session: contents.session,
          contextIsolation: true,
          nodeIntegration: false,
        },
      });
      popupWin.webContents.setUserAgent(CHROME_USER_AGENT);
      popupWin.loadURL(url);
      return { action: 'deny' };
    });
  }
});

app.whenReady().then(() => {
  prevCpuSnapshot = readCpuTimes();
  configureAllAccountSessions();
  initAutoUpdater();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// IPC Handlers
ipcMain.handle('config:get', () => loadConfig());

ipcMain.handle('config:save', (_, newConfig) => {
  if (Array.isArray(newConfig?.accounts)) {
    newConfig.accounts.forEach((acc) => configureAccountSession(acc.id));
  }
  return saveConfig(newConfig);
});

ipcMain.handle('session:configure', (_, accountId) => {
  configureAccountSession(accountId);
  return { ok: true };
});

ipcMain.handle('perf:get', () => getSystemPerformance());

ipcMain.handle('vpn:check', async () => {
  const [ipInfo, vpnRunning] = await Promise.all([fetchIpInfo(), detectUrbanProcess()]);
  const cfg = loadConfig();

  if (!ipInfo) {
    return {
      ok: false,
      vpnRunning,
      error: 'Gagal mengecek IP publik. Periksa koneksi internet atau Urban VPN Anda.',
    };
  }

  const ispLower = (ipInfo.isp || '').toLowerCase();
  const isKnownVpnIsp =
    ispLower.includes('urban') ||
    ispLower.includes('m247') ||
    ispLower.includes('datacamp') ||
    ispLower.includes('vpn');

  const ipChangedFromHome = Boolean(cfg.homeIp && ipInfo.ip && cfg.homeIp !== ipInfo.ip);
  const vpnLikelyActive = Boolean(ipChangedFromHome || isKnownVpnIsp);

  return {
    ok: true,
    ...ipInfo,
    vpnRunning,
    homeIp: cfg.homeIp,
    ipChangedFromHome,
    vpnLikelyActive,
    checkedAt: new Date().toISOString(),
  };
});

ipcMain.handle('vpn:open-app', async () => launchUrbanApp());

ipcMain.handle('vpn:set-home-ip', (_, ip) => {
  const cfg = loadConfig();
  cfg.homeIp = ip || null;
  return saveConfig(cfg);
});

ipcMain.handle('session:clear', async (_, accountId) => {
  const partitionName = `persist:vic-muse-${accountId}`;
  const ses = session.fromPartition(partitionName);
  await ses.clearStorageData();
  await ses.clearCache();
  return { ok: true };
});

ipcMain.handle('session:clear-all', async (_, accountIds) => {
  const ids =
    Array.isArray(accountIds) && accountIds.length > 0
      ? accountIds
      : loadConfig().accounts.map((a) => a.id);

  for (const id of ids) {
    const ses = session.fromPartition(`persist:vic-muse-${id}`);
    await ses.clearStorageData();
    await ses.clearCache();
  }
  return { ok: true };
});

ipcMain.handle('external:open', (_, url) => {
  if (typeof url === 'string' && (url.startsWith('https://') || url.startsWith('http://'))) {
    shell.openExternal(url);
  }
});

const UPDATE_BASE_URL = 'https://viccry.id/vic-muse/';
const UPDATE_MANIFEST_URL = `${UPDATE_BASE_URL}version.json`;

let activeUpdateMode = 'manifest'; // 'electron-updater' | 'manifest'
let pendingManifestUpdate = null;
let downloadedInstallerPath = null;
let isDownloadingUpdate = false;

function sendUpdateStatus(payload) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('update:status', payload);
  }
}

function canUseNativeWindowsUpdater() {
  if (!app.isPackaged || process.platform !== 'win32' || !autoUpdater) return false;
  const appUpdateYml = path.join(process.resourcesPath, 'app-update.yml');
  return fs.existsSync(appUpdateYml);
}

function initAutoUpdater() {
  if (!canUseNativeWindowsUpdater()) return;
  autoUpdater.autoDownload = false;
  autoUpdater.autoInstallOnAppQuit = true;

  autoUpdater.on('update-available', (info) => {
    activeUpdateMode = 'electron-updater';
    sendUpdateStatus({
      state: 'available',
      mode: 'electron-updater',
      currentVersion: app.getVersion(),
      latestVersion: info.version,
      notes: typeof info.releaseNotes === 'string' ? info.releaseNotes : '',
      downloadPage: UPDATE_BASE_URL,
    });
  });

  autoUpdater.on('download-progress', (progress) => {
    sendUpdateStatus({
      state: 'downloading',
      mode: 'electron-updater',
      percent: Math.round(progress.percent || 0),
      transferredMB: Number(((progress.transferred || 0) / (1024 * 1024)).toFixed(1)),
      totalMB: Number(((progress.total || 0) / (1024 * 1024)).toFixed(1)),
    });
  });

  autoUpdater.on('update-downloaded', (info) => {
    isDownloadingUpdate = false;
    sendUpdateStatus({
      state: 'downloaded',
      mode: 'electron-updater',
      latestVersion: info.version,
    });
  });

  autoUpdater.on('error', (err) => {
    isDownloadingUpdate = false;
    sendUpdateStatus({
      state: 'error',
      mode: 'electron-updater',
      error: err?.message || 'Gagal mengunduh update.',
    });
  });
}

function compareSemver(a, b) {
  const pa = String(a || '0.0.0').replace(/^v/, '').split('.').map((n) => parseInt(n, 10) || 0);
  const pb = String(b || '0.0.0').replace(/^v/, '').split('.').map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < 3; i++) {
    if ((pa[i] || 0) > (pb[i] || 0)) return 1;
    if ((pa[i] || 0) < (pb[i] || 0)) return -1;
  }
  return 0;
}

async function checkManifestUpdate() {
  const currentVersion = app.getVersion();
  const res = await fetch(`${UPDATE_MANIFEST_URL}?t=${Date.now()}`, {
    signal: AbortSignal.timeout(6000),
    headers: { 'User-Agent': `VIC-MUSE/${currentVersion}` },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  const latestVersion = String(data.version || currentVersion);
  const hasUpdate = compareSemver(latestVersion, currentVersion) > 0;

  const relPath =
    process.platform === 'darwin'
      ? data.macDmg || data.macZip
      : process.platform === 'win32'
        ? data.winExe || data.winZip
        : '';

  const downloadPage = data.downloadPage || UPDATE_BASE_URL;
  const downloadUrl = relPath ? new URL(relPath, downloadPage).toString() : downloadPage;

  const result = {
    ok: true,
    mode: 'manifest',
    currentVersion,
    latestVersion,
    hasUpdate,
    downloadUrl,
    downloadPage,
    notes: data.notes || '',
  };

  if (hasUpdate) {
    activeUpdateMode = 'manifest';
    pendingManifestUpdate = result;
  }
  return result;
}

async function checkForAppUpdate() {
  const currentVersion = app.getVersion();
  try {
    if (canUseNativeWindowsUpdater()) {
      try {
        const result = await autoUpdater.checkForUpdates();
        const latestVersion = result?.updateInfo?.version || currentVersion;
        const hasUpdate = compareSemver(latestVersion, currentVersion) > 0;
        if (hasUpdate) {
          activeUpdateMode = 'electron-updater';
          return {
            ok: true,
            mode: 'electron-updater',
            currentVersion,
            latestVersion,
            hasUpdate: true,
            downloadPage: UPDATE_BASE_URL,
            notes: '',
          };
        }
        return {
          ok: true,
          mode: 'electron-updater',
          currentVersion,
          latestVersion,
          hasUpdate: false,
          downloadPage: UPDATE_BASE_URL,
          notes: '',
        };
      } catch {
        // Fallback cleanly to version.json check
      }
    }
    return await checkManifestUpdate();
  } catch (err) {
    return {
      ok: false,
      currentVersion,
      error: err.message || 'Gagal mengecek update.',
    };
  }
}

async function downloadManifestInstaller() {
  if (!pendingManifestUpdate?.downloadUrl) {
    throw new Error('URL installer update tidak ditemukan.');
  }
  const urlObj = new URL(pendingManifestUpdate.downloadUrl);
  const fileName = decodeURIComponent(path.basename(urlObj.pathname)) || `VIC-MUSE-${pendingManifestUpdate.latestVersion}.dmg`;
  const destPath = path.join(app.getPath('downloads'), fileName);

  const res = await fetch(pendingManifestUpdate.downloadUrl, {
    headers: { 'User-Agent': `VIC-MUSE/${app.getVersion()}` },
  });
  if (!res.ok || !res.body) {
    throw new Error(`Gagal mengunduh file update (HTTP ${res.status}).`);
  }

  const totalBytes = Number(res.headers.get('content-length') || 0);
  const writeStream = fs.createWriteStream(destPath);
  const reader = res.body.getReader();
  let receivedBytes = 0;
  let lastEmit = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      writeStream.write(Buffer.from(value));
      receivedBytes += value.byteLength;

      const now = Date.now();
      if (now - lastEmit >= 200 || (totalBytes > 0 && receivedBytes >= totalBytes)) {
        lastEmit = now;
        const percent = totalBytes > 0 ? Math.min(100, Math.round((receivedBytes / totalBytes) * 100)) : 0;
        sendUpdateStatus({
          state: 'downloading',
          mode: 'manifest',
          percent,
          transferredMB: Number((receivedBytes / (1024 * 1024)).toFixed(1)),
          totalMB: Number((totalBytes / (1024 * 1024)).toFixed(1)),
        });
      }
    }
  } finally {
    await new Promise((resolve) => writeStream.end(resolve));
  }

  downloadedInstallerPath = destPath;
  sendUpdateStatus({
    state: 'downloaded',
    mode: 'manifest',
    latestVersion: pendingManifestUpdate.latestVersion,
    filePath: destPath,
    fileName,
  });
  return { ok: true, filePath: destPath, fileName };
}

ipcMain.handle('app:check-update', () => checkForAppUpdate());

ipcMain.handle('app:start-update-download', async () => {
  if (isDownloadingUpdate) return { ok: true, alreadyDownloading: true };
  isDownloadingUpdate = true;
  try {
    if (activeUpdateMode === 'electron-updater' && canUseNativeWindowsUpdater()) {
      await autoUpdater.downloadUpdate();
      return { ok: true, mode: 'electron-updater' };
    }
    return await downloadManifestInstaller();
  } catch (err) {
    isDownloadingUpdate = false;
    sendUpdateStatus({
      state: 'error',
      mode: activeUpdateMode,
      error: err.message || 'Gagal mengunduh update.',
    });
    return { ok: false, error: err.message };
  }
});

ipcMain.handle('app:install-update', async () => {
  if (activeUpdateMode === 'electron-updater' && canUseNativeWindowsUpdater()) {
    autoUpdater.quitAndInstall(false, true);
    return { ok: true };
  }
  if (downloadedInstallerPath && fs.existsSync(downloadedInstallerPath)) {
    const errMsg = await shell.openPath(downloadedInstallerPath);
    if (errMsg) return { ok: false, error: errMsg };
    return { ok: true };
  }
  return { ok: false, error: 'File installer belum tersedia.' };
});

ipcMain.handle('app:info', () => ({
  version: app.getVersion(),
  platform: process.platform,
  userAgent: CHROME_USER_AGENT,
}));
