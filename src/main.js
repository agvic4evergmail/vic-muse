const { app, BrowserWindow, ipcMain, session, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');
const { exec } = require('child_process');

// Chromium flags for lightweight 10+ simultaneous webviews
app.commandLine.appendSwitch('disk-cache-size', '33554432'); // Cap 32MB disk cache per partition
app.commandLine.appendSwitch('disable-features', 'CalculateNativeWinOcclusion');
app.commandLine.appendSwitch('enable-features', 'BackForwardCache');

const TRACKER_BLOCK_PATTERNS = [
  '*://*.google-analytics.com/*',
  '*://*.googletagmanager.com/*',
  '*://*.doubleclick.net/*',
  '*://*.hotjar.com/*',
  '*://*.hotjar.io/*',
  '*://*.sentry.io/*',
  '*://*.mixpanel.com/*',
  '*://*.segment.io/*',
  '*://*.segment.com/*',
  '*://*.intercom.io/*',
  '*://*.intercomcdn.com/*',
  '*://*.facebook.net/*',
  '*://connect.facebook.net/*',
  '*://*.clarity.ms/*',
  '*://*.amplitude.com/*',
];
const configuredSessionPartitions = new Set();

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

const MAX_ACCOUNTS_PER_CATEGORY = 10;

function getDefaultConfig() {
  return {
    targetUrl: 'https://muse.ai',
    layoutMode: 'tabs', // 'tabs' | 'grid'
    gridPreset: '2x2', // '2x2' | '3x2' | '4x2' | '5x2'
    vpnGuard: false,
    homeIp: null,
    autoLoadAll: false,
    maxActiveTabs: 4, // Strictly keep max 4 active accounts simultaneously for smooth performance
    poolDefaultVersion: 4,
    autoSleepEnabled: true, // Auto-sleep oldest idle tab when exceeding maxActiveTabs
    liteMode: true, // Block heavy 3rd-party trackers & throttle hidden tabs
    sidebarOpen: true,
    activeCategoryId: 'cat-1',
    nextCategoryId: 2,
    categories: [
      { id: 'cat-1', name: 'Kategori 1' },
    ],
    nextAccountId: 11,
    accounts: Array.from({ length: 10 }, (_, idx) => ({
      id: idx + 1,
      name: `Akun ${idx + 1}`,
      color: ACCOUNT_COLORS[idx % ACCOUNT_COLORS.length],
      categoryId: 'cat-1',
      customUrl: '',
      tokenText: '',
      limitText: '',
      limitStatus: 'unknown', // 'ok' | 'low' | 'limit' | 'unknown'
      weeklyUsedPercent: null, // 0..100 or null
      weeklyLimitUntil: '', // YYYY-MM-DD or readable date string
      manualBusy: false,
      lastActiveAt: null,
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

      // Ensure categories exist & enforce max 10 accounts per category on migration
      let categories =
        Array.isArray(parsed.categories) && parsed.categories.length > 0
          ? parsed.categories.map((c, idx) => ({
              id: String(c.id || `cat-${idx + 1}`),
              name: String(c.name || `Kategori ${idx + 1}`),
            }))
          : [];

      let nextCategoryId = Math.max(Number(parsed.nextCategoryId) || 1, categories.length + 1);
      const catCounts = new Map();
      categories.forEach((c) => catCounts.set(c.id, 0));

      const ensureCategoryWithSlot = (preferredId) => {
        if (preferredId && catCounts.has(preferredId) && catCounts.get(preferredId) < MAX_ACCOUNTS_PER_CATEGORY) {
          return preferredId;
        }
        for (const c of categories) {
          if ((catCounts.get(c.id) || 0) < MAX_ACCOUNTS_PER_CATEGORY) {
            return c.id;
          }
        }
        const newId = `cat-${nextCategoryId++}`;
        categories.push({ id: newId, name: `Kategori ${categories.length + 1}` });
        catCounts.set(newId, 0);
        return newId;
      };

      const normalizedAccounts = rawAccounts.map((acc, idx) => {
        const catId = ensureCategoryWithSlot(acc.categoryId);
        catCounts.set(catId, (catCounts.get(catId) || 0) + 1);
        return {
          id: Number(acc.id) || idx + 1,
          name: acc.name || `Akun ${idx + 1}`,
          color: acc.color || ACCOUNT_COLORS[idx % ACCOUNT_COLORS.length],
          categoryId: catId,
          customUrl: acc.customUrl || '',
          tokenText: acc.tokenText || '',
          limitText: acc.limitText || '',
          limitStatus: acc.limitStatus || 'unknown',
          weeklyUsedPercent:
            acc.weeklyUsedPercent === null || acc.weeklyUsedPercent === undefined || acc.weeklyUsedPercent === ''
              ? null
              : Math.max(0, Math.min(100, Number(acc.weeklyUsedPercent) || 0)),
          weeklyLimitUntil: acc.weeklyLimitUntil || '',
          manualBusy: Boolean(acc.manualBusy),
          lastActiveAt: acc.lastActiveAt || null,
        };
      });

      if (categories.length === 0) {
        categories = [{ id: 'cat-1', name: 'Kategori 1' }];
        nextCategoryId = 2;
      }

      const activeCategoryId =
        parsed.activeCategoryId === 'all' || categories.some((c) => c.id === parsed.activeCategoryId)
          ? parsed.activeCategoryId
          : categories[0].id;

      const maxId = normalizedAccounts.reduce((max, a) => Math.max(max, a.id), 0);
      const nextAccountId = Math.max(Number(parsed.nextAccountId) || 0, maxId + 1);
      const migratedMaxActiveTabs =
        parsed.poolDefaultVersion === 4 && parsed.maxActiveTabs !== undefined
          ? parsed.maxActiveTabs
          : 4;

      return {
        ...defaults,
        ...parsed,
        maxActiveTabs: migratedMaxActiveTabs,
        poolDefaultVersion: 4,
        categories,
        activeCategoryId,
        nextCategoryId,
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

  if (!configuredSessionPartitions.has(partitionName)) {
    configuredSessionPartitions.add(partitionName);
    const cfg = loadConfig();
    if (cfg.liteMode !== false) {
      ses.webRequest.onBeforeRequest({ urls: TRACKER_BLOCK_PATTERNS }, (_, callback) => {
        callback({ cancel: true });
      });
    }
  }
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

// --- HMA VPN Helpers ---
function detectHmaProcess() {
  return new Promise((resolve) => {
    if (process.platform === 'win32') {
      const cmd =
        'powershell -NoProfile -NonInteractive -Command "Get-Process -ErrorAction SilentlyContinue | Where-Object { $_.ProcessName -match \'hma\' -or ($_.Path -and $_.Path -match \'HMA|Privax\') } | Select-Object -First 1 -ExpandProperty ProcessName"';
      exec(cmd, { timeout: 4000, windowsHide: true }, (err, stdout) => {
        resolve(!err && Boolean((stdout || '').trim()));
      });
      return;
    }

    const cmd = 'pgrep -ifl "hma"';
    exec(cmd, { timeout: 3000 }, (err, stdout) => {
      if (err || !stdout) {
        resolve(false);
        return;
      }
      const lines = stdout
        .trim()
        .split('\n')
        .filter((l) => l.toLowerCase().includes('hma') && !l.toLowerCase().includes('pgrep'));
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

function launchHmaApp() {
  return new Promise((resolve) => {
    if (process.platform === 'darwin') {
      const candidates = ['HMA VPN', 'HMA! Pro VPN', 'HideMyAss'];
      const tryNext = (idx) => {
        if (idx >= candidates.length) {
          resolve({
            ok: false,
            error: 'Aplikasi HMA VPN tidak ditemukan di /Applications. Pastikan HMA VPN sudah terinstall.',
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
        'C:\\Program Files\\Privax\\HMA VPN\\Vpn.exe',
        'C:\\Program Files (x86)\\Privax\\HMA VPN\\Vpn.exe',
        'C:\\Program Files\\AVAST Software\\HMA VPN\\Vpn.exe',
        'C:\\Program Files (x86)\\AVAST Software\\HMA VPN\\Vpn.exe',
        'C:\\Program Files\\HMA! Pro VPN\\HMA! Pro VPN.exe',
        localAppData ? path.join(localAppData, 'Programs', 'HMA VPN', 'Vpn.exe') : '',
        path.join(programData, 'Microsoft', 'Windows', 'Start Menu', 'Programs', 'HMA VPN.lnk'),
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
          error: 'Aplikasi HMA VPN tidak ditemukan di Program Files. Silakan buka HMA VPN secara manual.',
        });
      }
    } else {
      resolve({
        ok: false,
        error: 'Silakan buka HMA VPN dari menu sistem operasi Anda.',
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
    title: 'VIC MUSE — Multi-Account Muse AI + HMA VPN',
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

// Keep OAuth popups inside the same isolated account partition & enable background throttling
app.on('web-contents-created', (_, contents) => {
  if (contents.getType() === 'webview') {
    try {
      contents.setBackgroundThrottling(true);
    } catch {
      // ignore if unsupported
    }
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
  const [ipInfo, hmaRunning] = await Promise.all([fetchIpInfo(), detectHmaProcess()]);
  const cfg = loadConfig();

  if (!ipInfo) {
    return {
      ok: false,
      hmaRunning,
      error: 'Gagal mengecek IP publik. Periksa koneksi internet atau VPN Anda.',
    };
  }

  const ispLower = (ipInfo.isp || '').toLowerCase();
  const isKnownVpnIsp =
    ispLower.includes('privax') ||
    ispLower.includes('hma') ||
    ispLower.includes('hidemyass') ||
    ispLower.includes('m247') ||
    ispLower.includes('datacamp') ||
    ispLower.includes('vpn');

  const ipChangedFromHome = Boolean(cfg.homeIp && ipInfo.ip && cfg.homeIp !== ipInfo.ip);
  const vpnLikelyActive = Boolean(ipChangedFromHome || isKnownVpnIsp);

  return {
    ok: true,
    ...ipInfo,
    hmaRunning,
    homeIp: cfg.homeIp,
    ipChangedFromHome,
    vpnLikelyActive,
    checkedAt: new Date().toISOString(),
  };
});

ipcMain.handle('vpn:open-hma', async () => launchHmaApp());

ipcMain.handle('vpn:set-home-ip', (_, ip) => {
  const cfg = loadConfig();
  cfg.homeIp = ip || null;
  return saveConfig(cfg);
});

ipcMain.handle('session:clear-cache', async (_, accountIds) => {
  const ids =
    Array.isArray(accountIds) && accountIds.length > 0
      ? accountIds
      : loadConfig().accounts.map((a) => a.id);

  for (const id of ids) {
    const ses = session.fromPartition(`persist:vic-muse-${id}`);
    await ses.clearCache();
    try {
      await ses.clearCodeCaches({});
    } catch {
      // ignore
    }
  }
  return { ok: true, count: ids.length };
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

const GITHUB_REPO = 'agvic4evergmail/vic-muse';
const GITHUB_LATEST_RELEASE_API = `https://api.github.com/repos/${GITHUB_REPO}/releases/latest`;
const GITHUB_RELEASES_PAGE = `https://github.com/${GITHUB_REPO}/releases/latest`;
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

async function checkGitHubReleaseUpdate() {
  const currentVersion = app.getVersion();
  const res = await fetch(GITHUB_LATEST_RELEASE_API, {
    signal: AbortSignal.timeout(6000),
    headers: {
      'User-Agent': `VIC-MUSE/${currentVersion}`,
      Accept: 'application/vnd.github+json',
    },
  });
  if (!res.ok) throw new Error(`GitHub API HTTP ${res.status}`);
  const data = await res.json();
  const latestVersion = String(data.tag_name || currentVersion).replace(/^v/i, '');
  const hasUpdate = compareSemver(latestVersion, currentVersion) > 0;
  const assets = Array.isArray(data.assets) ? data.assets : [];

  const pickAsset = (re) => assets.find((a) => re.test(a.name || ''))?.browser_download_url || '';
  const downloadUrl =
    process.platform === 'darwin'
      ? pickAsset(/-mac-.*\.dmg$/i) || pickAsset(/\.dmg$/i)
      : process.platform === 'win32'
        ? pickAsset(/-win-.*\.exe$/i) || pickAsset(/\.exe$/i) || pickAsset(/-win-.*\.zip$/i)
        : '';

  const notes = String(data.body || data.name || '')
    .replace(/[#*`]/g, '')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)[0] || `Rilis terbaru v${latestVersion} di GitHub.`;

  const result = {
    ok: true,
    mode: 'manifest',
    source: 'github',
    currentVersion,
    latestVersion,
    hasUpdate,
    downloadUrl: downloadUrl || data.html_url || GITHUB_RELEASES_PAGE,
    downloadPage: data.html_url || GITHUB_RELEASES_PAGE,
    notes,
  };

  if (hasUpdate) {
    activeUpdateMode = 'manifest';
    pendingManifestUpdate = result;
  }
  return result;
}

async function checkManifestUpdate() {
  try {
    return await checkGitHubReleaseUpdate();
  } catch {
    // Fallback to viccry.id/vic-muse/version.json if GitHub API is rate-limited
  }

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

  const downloadPage = data.githubReleaseUrl || data.downloadPage || UPDATE_BASE_URL;
  const downloadUrl = relPath ? new URL(relPath, UPDATE_BASE_URL).toString() : downloadPage;

  const result = {
    ok: true,
    mode: 'manifest',
    source: 'github-via-manifest',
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
