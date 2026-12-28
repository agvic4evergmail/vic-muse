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

const WA_ORDER_URL =
  'https://wa.me/6281225317800?text=' +
  encodeURIComponent('saya pengguna VIC MUSE mau beli key hma atau akun muse mas bro');

let config = null;
let appInfo = { userAgent: '' };
let activeAccountId = 1;
let gridPage = 0;
let lastVpnStatus = null;
let lastPerf = null;
let lastUpdateInfo = null;
let vpnGuardBypassed = false;
let toastTimer = null;

// Tracks runtime state per account.id
const slots = new Map();

const el = {
  accountCountSub: document.getElementById('accountCountSub'),
  tabStrip: document.getElementById('tabStrip'),
  workspace: document.getElementById('workspace'),
  gridPager: document.getElementById('gridPager'),
  gridPageLabel: document.getElementById('gridPageLabel'),
  prevPageBtn: document.getElementById('prevPageBtn'),
  nextPageBtn: document.getElementById('nextPageBtn'),
  perfWidget: document.getElementById('perfWidget'),
  perfPrimaryText: document.getElementById('perfPrimaryText'),
  perfMetaText: document.getElementById('perfMetaText'),
  perfPanel: document.getElementById('perfPanel'),
  closePerfBtn: document.getElementById('closePerfBtn'),
  perfCpuModel: document.getElementById('perfCpuModel'),
  perfCpuVal: document.getElementById('perfCpuVal'),
  perfCpuBar: document.getElementById('perfCpuBar'),
  perfCpuSub: document.getElementById('perfCpuSub'),
  perfRamVal: document.getElementById('perfRamVal'),
  perfRamBar: document.getElementById('perfRamBar'),
  perfRamSub: document.getElementById('perfRamSub'),
  perfAppMemVal: document.getElementById('perfAppMemVal'),
  perfActiveTabsVal: document.getElementById('perfActiveTabsVal'),
  perfProcVal: document.getElementById('perfProcVal'),
  perfEstLimitVal: document.getElementById('perfEstLimitVal'),
  perfAdviceBox: document.getElementById('perfAdviceBox'),
  sleepInactiveBtn: document.getElementById('sleepInactiveBtn'),
  addAccountFromPerfBtn: document.getElementById('addAccountFromPerfBtn'),
  vpnWidget: document.getElementById('vpnWidget'),
  vpnStatusText: document.getElementById('vpnStatusText'),
  vpnMetaText: document.getElementById('vpnMetaText'),
  refreshVpnBtn: document.getElementById('refreshVpnBtn'),
  openHmaBtn: document.getElementById('openHmaBtn'),
  loadAllBtn: document.getElementById('loadAllBtn'),
  waOfferBtn: document.getElementById('waOfferBtn'),
  settingsWaBtn: document.getElementById('settingsWaBtn'),
  settingsBtn: document.getElementById('settingsBtn'),
  vpnGuardBanner: document.getElementById('vpnGuardBanner'),
  updateBanner: document.getElementById('updateBanner'),
  updateBannerMsg: document.getElementById('updateBannerMsg'),
  updateProgressWrap: document.getElementById('updateProgressWrap'),
  updateProgressBar: document.getElementById('updateProgressBar'),
  updateProgressText: document.getElementById('updateProgressText'),
  downloadUpdateBtn: document.getElementById('downloadUpdateBtn'),
  installUpdateBtn: document.getElementById('installUpdateBtn'),
  openUpdatePageBtn: document.getElementById('openUpdatePageBtn'),
  dismissUpdateBtn: document.getElementById('dismissUpdateBtn'),
  appVersionDisplay: document.getElementById('appVersionDisplay'),
  checkUpdateBtn: document.getElementById('checkUpdateBtn'),
  bannerOpenHmaBtn: document.getElementById('bannerOpenHmaBtn'),
  bannerRecheckBtn: document.getElementById('bannerRecheckBtn'),
  bannerBypassBtn: document.getElementById('bannerBypassBtn'),
  toast: document.getElementById('toast'),
  settingsModal: document.getElementById('settingsModal'),
  closeSettingsBtn: document.getElementById('closeSettingsBtn'),
  cancelSettingsBtn: document.getElementById('cancelSettingsBtn'),
  saveSettingsBtn: document.getElementById('saveSettingsBtn'),
  targetUrlInput: document.getElementById('targetUrlInput'),
  vpnGuardToggle: document.getElementById('vpnGuardToggle'),
  homeIpDisplay: document.getElementById('homeIpDisplay'),
  setHomeIpBtn: document.getElementById('setHomeIpBtn'),
  clearHomeIpBtn: document.getElementById('clearHomeIpBtn'),
  autoLoadAllToggle: document.getElementById('autoLoadAllToggle'),
  accountSettingsHeading: document.getElementById('accountSettingsHeading'),
  accountSettingsList: document.getElementById('accountSettingsList'),
  add1AccBtn: document.getElementById('add1AccBtn'),
  add5AccBtn: document.getElementById('add5AccBtn'),
  add10AccBtn: document.getElementById('add10AccBtn'),
  clearAllSessionsBtn: document.getElementById('clearAllSessionsBtn'),
};

function showToast(message, durationMs = 3000) {
  el.toast.textContent = message;
  el.toast.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.toast.classList.add('hidden');
  }, durationMs);
}

function getAccountById(id) {
  return config.accounts.find((a) => a.id === id) || null;
}

function getAccountIndexById(id) {
  return config.accounts.findIndex((a) => a.id === id);
}

function normalizeUrl(raw) {
  const trimmed = (raw || '').trim();
  if (!trimmed) return config.targetUrl || 'https://muse.ai';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

function getAccountStartUrl(account) {
  return normalizeUrl(account.customUrl || config.targetUrl || 'https://muse.ai');
}

function getGridPageSize() {
  if (config.gridPreset === '5x2') return 10;
  if (config.gridPreset === '4x2') return 8;
  if (config.gridPreset === '3x2') return 6;
  return 4; // 2x2
}

function getActiveLoadedCount() {
  let count = 0;
  slots.forEach((s) => {
    if (s.webview) count++;
  });
  return count;
}

function getVisibleAccountIds() {
  if (config.accounts.length === 0) return [];
  if (config.layoutMode === 'tabs') {
    if (!getAccountById(activeAccountId)) {
      activeAccountId = config.accounts[0].id;
    }
    return [activeAccountId];
  }
  const pageSize = getGridPageSize();
  const total = config.accounts.length;
  const maxPage = Math.max(0, Math.ceil(total / pageSize) - 1);
  if (gridPage > maxPage) gridPage = maxPage;
  const startIdx = gridPage * pageSize;
  return config.accounts.slice(startIdx, startIdx + pageSize).map((a) => a.id);
}

function isVpnBlocked() {
  if (!config.vpnGuard || vpnGuardBypassed) return false;
  if (!lastVpnStatus || !lastVpnStatus.ok) return true;
  return !lastVpnStatus.vpnLikelyActive;
}

function updateVpnGuardBanner() {
  if (isVpnBlocked()) {
    el.vpnGuardBanner.classList.remove('hidden');
  } else {
    el.vpnGuardBanner.classList.add('hidden');
  }
}

function updateAccountCountLabels() {
  const total = config.accounts.length;
  el.accountCountSub.textContent = `${total} Akun`;
  el.loadAllBtn.textContent = `Muat Semua (${total})`;
}

function updateTabStateDot(accountId, state) {
  const dot = document.querySelector(`.account-tab[data-id="${accountId}"] .tab-state-dot`);
  if (!dot) return;
  dot.classList.remove('loaded', 'loading');
  if (state === 'loaded') dot.classList.add('loaded');
  if (state === 'loading') dot.classList.add('loading');
}

function sleepSlotWebview(accountId, silent = false) {
  const slot = slots.get(accountId);
  if (!slot || !slot.webview) return false;
  slot.webview.remove();
  slot.webview = null;
  slot.state = 'idle';
  slot.placeholder.classList.remove('hidden');
  updateTabStateDot(accountId, 'idle');
  if (!silent) {
    const acc = getAccountById(accountId);
    showToast(`${acc?.name || 'Akun'} ditidurkan (RAM dibebaskan, login tetap tersimpan).`);
  }
  return true;
}

function loadSlotWebview(accountId, forceReload = false) {
  const slot = slots.get(accountId);
  const account = getAccountById(accountId);
  if (!slot || !account) return;

  if (isVpnBlocked()) {
    showToast('VPN Guard aktif: nyalakan HMA VPN dulu atau klik "Lanjutkan Saja".');
    return;
  }

  const targetUrl = getAccountStartUrl(account);

  if (!slot.webview) {
    const wv = document.createElement('webview');
    wv.className = 'slot-webview';
    wv.setAttribute('partition', `persist:vic-muse-${accountId}`);
    wv.setAttribute('allowpopups', '');
    if (appInfo.userAgent) {
      wv.setAttribute('useragent', appInfo.userAgent);
    }
    wv.src = targetUrl;

    wv.addEventListener('did-start-loading', () => {
      slot.state = 'loading';
      updateTabStateDot(accountId, 'loading');
    });

    wv.addEventListener('did-stop-loading', () => {
      slot.state = 'loaded';
      updateTabStateDot(accountId, 'loaded');
      try {
        slot.urlInput.value = wv.getURL();
      } catch {
        // ignore
      }
    });

    wv.addEventListener('did-navigate', (e) => {
      slot.urlInput.value = e.url;
    });

    wv.addEventListener('did-navigate-in-page', (e) => {
      if (e.isMainFrame) slot.urlInput.value = e.url;
    });

    slot.placeholder.classList.add('hidden');
    slot.body.appendChild(wv);
    slot.webview = wv;
    slot.state = 'loading';
    updateTabStateDot(accountId, 'loading');
    updatePerfSummaryCounts();
  } else if (forceReload) {
    slot.webview.reload();
  }
}

function createSlotElement(account, displayIndex) {
  const slotEl = document.createElement('section');
  slotEl.className = 'account-slot';
  slotEl.dataset.id = String(account.id);

  const toolbar = document.createElement('div');
  toolbar.className = 'slot-toolbar';

  const badge = document.createElement('span');
  badge.className = 'slot-badge';
  badge.style.background = account.color;
  badge.textContent = String(displayIndex);

  const title = document.createElement('span');
  title.className = 'slot-title';
  title.textContent = account.name;

  const backBtn = document.createElement('button');
  backBtn.className = 'slot-btn';
  backBtn.title = 'Kembali';
  backBtn.textContent = '←';
  backBtn.addEventListener('click', () => {
    const s = slots.get(account.id);
    if (s?.webview?.canGoBack()) s.webview.goBack();
  });

  const reloadBtn = document.createElement('button');
  reloadBtn.className = 'slot-btn';
  reloadBtn.title = 'Reload halaman';
  reloadBtn.textContent = '↻';
  reloadBtn.addEventListener('click', () => loadSlotWebview(account.id, true));

  const homeBtn = document.createElement('button');
  homeBtn.className = 'slot-btn';
  homeBtn.title = 'Ke halaman utama Muse AI';
  homeBtn.textContent = '⌂';
  homeBtn.addEventListener('click', () => {
    const s = slots.get(account.id);
    const acc = getAccountById(account.id);
    if (!acc) return;
    const url = getAccountStartUrl(acc);
    if (s?.webview) s.webview.loadURL(url);
    else loadSlotWebview(account.id);
  });

  const urlInput = document.createElement('input');
  urlInput.className = 'slot-url-input';
  urlInput.type = 'text';
  urlInput.value = getAccountStartUrl(account);
  urlInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      const nextUrl = normalizeUrl(urlInput.value);
      const s = slots.get(account.id);
      const acc = getAccountById(account.id);
      if (s?.webview) {
        s.webview.loadURL(nextUrl);
      } else if (acc) {
        acc.customUrl = nextUrl;
        loadSlotWebview(account.id);
      }
    }
  });

  const sleepBtn = document.createElement('button');
  sleepBtn.className = 'slot-btn';
  sleepBtn.title = 'Tidurkan tab ini untuk hemat RAM (tanpa logout)';
  sleepBtn.textContent = '💤';
  sleepBtn.addEventListener('click', () => {
    if (!sleepSlotWebview(account.id)) {
      showToast('Tab ini sudah dalam keadaan tidur.');
    } else {
      updatePerfSummaryCounts();
    }
  });

  const maxBtn = document.createElement('button');
  maxBtn.className = 'slot-btn';
  maxBtn.title = 'Fokus penuh (Mode Tab)';
  maxBtn.textContent = '⤢';
  maxBtn.addEventListener('click', () => {
    activeAccountId = account.id;
    config.layoutMode = 'tabs';
    window.vicMuse.saveConfig(config);
    renderLayout();
  });

  const clearBtn = document.createElement('button');
  clearBtn.className = 'slot-btn danger';
  clearBtn.title = `Logout & hapus sesi ${account.name}`;
  clearBtn.textContent = '⏻';
  clearBtn.addEventListener('click', async () => {
    const acc = getAccountById(account.id);
    const ok = window.confirm(`Logout dan hapus cookies untuk ${acc?.name || 'akun ini'}?`);
    if (!ok) return;
    await window.vicMuse.clearSession(account.id);
    const s = slots.get(account.id);
    if (s?.webview && acc) {
      s.webview.loadURL(getAccountStartUrl(acc));
    }
    showToast(`Sesi ${acc?.name || 'akun'} berhasil direset.`);
  });

  toolbar.append(badge, title, backBtn, reloadBtn, homeBtn, urlInput, sleepBtn, maxBtn, clearBtn);

  const body = document.createElement('div');
  body.className = 'slot-body';

  const placeholder = document.createElement('div');
  placeholder.className = 'slot-placeholder';
  placeholder.innerHTML = `
    <div class="brand-logo" style="background:${account.color}; width:40px; height:40px; font-size:15px;">${displayIndex}</div>
    <strong class="placeholder-name">${account.name}</strong>
    <p>Sesi terisolasi (<code>persist:vic-muse-${account.id}</code>). Klik tombol di bawah untuk memuat Muse AI.</p>
  `;

  const loadNowBtn = document.createElement('button');
  loadNowBtn.className = 'btn-primary';
  loadNowBtn.textContent = `Buka ${account.name}`;
  loadNowBtn.addEventListener('click', () => loadSlotWebview(account.id));
  placeholder.appendChild(loadNowBtn);

  body.appendChild(placeholder);
  slotEl.append(toolbar, body);
  el.workspace.appendChild(slotEl);

  slots.set(account.id, {
    id: account.id,
    slotEl,
    badgeEl: badge,
    titleEl: title,
    placeholderNameEl: placeholder.querySelector('.placeholder-name'),
    loadNowBtn,
    urlInput,
    body,
    placeholder,
    webview: null,
    state: 'idle',
  });
}

function syncSlotsWithAccounts() {
  const validIds = new Set(config.accounts.map((a) => a.id));

  // Remove deleted slots
  for (const [id, slot] of slots.entries()) {
    if (!validIds.has(id)) {
      if (slot.webview) slot.webview.remove();
      slot.slotEl.remove();
      slots.delete(id);
    }
  }

  // Create missing slots & update labels/badges
  config.accounts.forEach((account, idx) => {
    const displayIndex = idx + 1;
    if (!slots.has(account.id)) {
      createSlotElement(account, displayIndex);
    } else {
      const slot = slots.get(account.id);
      slot.badgeEl.textContent = String(displayIndex);
      slot.badgeEl.style.background = account.color;
      slot.titleEl.textContent = account.name;
      if (slot.placeholderNameEl) slot.placeholderNameEl.textContent = account.name;
      if (slot.loadNowBtn) slot.loadNowBtn.textContent = `Buka ${account.name}`;
    }
  });

  updateAccountCountLabels();
}

async function addAccounts(count = 1, focusNew = true) {
  let lastAdded = null;
  for (let i = 0; i < count; i++) {
    const id = config.nextAccountId++;
    const idx = config.accounts.length;
    const acc = {
      id,
      name: `Akun ${idx + 1}`,
      color: ACCOUNT_COLORS[idx % ACCOUNT_COLORS.length],
      customUrl: '',
    };
    config.accounts.push(acc);
    await window.vicMuse.configureSession(id);
    lastAdded = acc;
  }

  await window.vicMuse.saveConfig(config);
  syncSlotsWithAccounts();

  if (focusNew && lastAdded) {
    activeAccountId = lastAdded.id;
    if (config.layoutMode === 'grid') {
      const idx = getAccountIndexById(lastAdded.id);
      gridPage = Math.floor(idx / getGridPageSize());
    }
  }

  renderLayout();
  updatePerfSummaryCounts();

  if (lastPerf && lastPerf.health === 'critical') {
    showToast(`+${count} akun ditambahkan. Peringatan: RAM/CPU hampir penuh, tidurkan tab idle jika terasa berat.`, 4500);
  } else {
    showToast(`+${count} akun berhasil ditambahkan (Total: ${config.accounts.length} akun).`);
  }
}

async function removeAccount(accountId) {
  if (config.accounts.length <= 1) {
    showToast('Minimal harus ada 1 akun.');
    return false;
  }
  const acc = getAccountById(accountId);
  if (!acc) return false;

  const ok = window.confirm(`Hapus ${acc.name} beserta sesi loginnya?`);
  if (!ok) return false;

  await window.vicMuse.clearSession(accountId);
  config.accounts = config.accounts.filter((a) => a.id !== accountId);
  await window.vicMuse.saveConfig(config);

  if (activeAccountId === accountId) {
    activeAccountId = config.accounts[0].id;
  }

  syncSlotsWithAccounts();
  renderLayout();
  updatePerfSummaryCounts();
  showToast(`${acc.name} dihapus.`);
  return true;
}

function renderTabs() {
  el.tabStrip.innerHTML = '';
  const visibleIds = new Set(getVisibleAccountIds());

  config.accounts.forEach((account, idx) => {
    const slot = slots.get(account.id);
    const btn = document.createElement('button');
    btn.className = 'account-tab';
    btn.dataset.id = String(account.id);

    if (config.layoutMode === 'tabs' && account.id === activeAccountId) {
      btn.classList.add('active');
    } else if (config.layoutMode === 'grid' && visibleIds.has(account.id)) {
      btn.classList.add('in-grid');
    }

    const stateClass = slot?.state === 'loaded' ? 'loaded' : slot?.state === 'loading' ? 'loading' : '';
    btn.innerHTML = `
      <span class="tab-badge" style="background:${account.color}">${idx + 1}</span>
      <span class="tab-name">${account.name}</span>
      <span class="tab-state-dot ${stateClass}"></span>
    `;

    btn.addEventListener('click', () => {
      activeAccountId = account.id;
      if (config.layoutMode === 'grid') {
        gridPage = Math.floor(idx / getGridPageSize());
      }
      renderLayout();
    });

    btn.addEventListener('dblclick', () => {
      openSettingsModal();
    });

    el.tabStrip.appendChild(btn);
  });

  // "+ Tambah Akun" button at the end of the tab strip
  const addBtn = document.createElement('button');
  addBtn.className = 'add-account-tab';
  addBtn.title = 'Tambah slot akun Muse AI baru';
  addBtn.textContent = '+ Tambah Akun';
  addBtn.addEventListener('click', () => addAccounts(1, true));
  el.tabStrip.appendChild(addBtn);
}

function renderLayout() {
  document.querySelectorAll('.btn-seg').forEach((b) => {
    const mode = b.dataset.mode;
    const preset = b.dataset.preset;
    const isActive =
      mode === config.layoutMode && (mode === 'tabs' || preset === config.gridPreset);
    b.classList.toggle('active', isActive);
  });

  el.workspace.className = 'workspace';
  const total = config.accounts.length;

  if (config.layoutMode === 'tabs') {
    el.workspace.classList.add('mode-tabs');
    el.gridPager.classList.add('hidden');
  } else {
    el.workspace.classList.add(`mode-grid-${config.gridPreset}`);
    const pageSize = getGridPageSize();
    if (total > pageSize) {
      el.gridPager.classList.remove('hidden');
      const start = gridPage * pageSize + 1;
      const end = Math.min(total, start + pageSize - 1);
      el.gridPageLabel.textContent = `${start}–${end} / ${total}`;
    } else {
      el.gridPager.classList.add('hidden');
    }
  }

  const visibleIds = new Set(getVisibleAccountIds());
  slots.forEach((slot, id) => {
    const isVisible = visibleIds.has(id);
    slot.slotEl.classList.toggle('is-visible', isVisible);
    if (isVisible && !isVpnBlocked()) {
      loadSlotWebview(id);
    }
  });

  renderTabs();
}

// --- Real-Time Device Performance Monitor ---
function formatMemory(mb) {
  if (mb >= 1024) return `${(mb / 1024).toFixed(2)} GB`;
  return `${mb} MB`;
}

function updatePerfSummaryCounts() {
  const activeCount = getActiveLoadedCount();
  const totalCount = config ? config.accounts.length : 0;
  el.perfActiveTabsVal.textContent = `${activeCount} / ${totalCount}`;
  if (lastPerf) {
    el.perfMetaText.textContent = `App ${formatMemory(lastPerf.appMemMB)} · Aktif ${activeCount}/${totalCount}`;
  }
}

async function refreshPerformance() {
  try {
    const perf = await window.vicMuse.getPerf();
    lastPerf = perf;

    const activeCount = getActiveLoadedCount();
    const totalCount = config.accounts.length;

    // Header pill
    el.perfWidget.className = `perf-widget health-${perf.health}`;
    el.perfPrimaryText.textContent = `CPU ${perf.cpuPercent}% · RAM ${perf.ramPercent}%`;
    el.perfMetaText.textContent = `App ${formatMemory(perf.appMemMB)} · Aktif ${activeCount}/${totalCount}`;

    // Popover details
    el.perfCpuModel.textContent = `${perf.cpuModel} (${perf.cpuCores} core)`;
    el.perfCpuVal.textContent = `${perf.cpuPercent}%`;
    el.perfCpuBar.style.width = `${perf.cpuPercent}%`;
    el.perfCpuBar.className = `progress-fill ${perf.cpuPercent >= 85 ? 'critical' : perf.cpuPercent >= 70 ? 'warn' : ''}`;
    el.perfCpuSub.textContent = `${perf.cpuCores} Core · VIC MUSE ~${perf.appCpuPercent}%`;

    el.perfRamVal.textContent = `${perf.ramPercent}%`;
    el.perfRamBar.style.width = `${perf.ramPercent}%`;
    el.perfRamBar.className = `progress-fill ${perf.ramPercent >= 88 ? 'critical' : perf.ramPercent >= 75 ? 'warn' : ''}`;
    el.perfRamSub.textContent = `${perf.usedMemGB} / ${perf.totalMemGB} GB (Sisa ${perf.freeMemGB} GB)`;

    el.perfAppMemVal.textContent = formatMemory(perf.appMemMB);
    el.perfActiveTabsVal.textContent = `${activeCount} / ${totalCount}`;
    el.perfProcVal.textContent = `${perf.processCount}`;
    el.perfEstLimitVal.textContent = `~${perf.estimatedMaxActiveTabs} akun`;

    el.perfAdviceBox.className = `perf-advice health-${perf.health}`;
    el.perfAdviceBox.textContent = perf.advice;
  } catch {
    // ignore transient errors
  }
}

function sleepInactiveTabs() {
  const visible = new Set(getVisibleAccountIds());
  let slept = 0;
  slots.forEach((slot, id) => {
    if (!visible.has(id) && slot.webview) {
      if (sleepSlotWebview(id, true)) slept++;
    }
  });
  updatePerfSummaryCounts();
  refreshPerformance();
  if (slept > 0) {
    showToast(`${slept} tab non-aktif ditidurkan untuk menghemat RAM (login tetap tersimpan).`);
  } else {
    showToast('Tidak ada tab non-aktif yang sedang memakai RAM.');
  }
}

// --- HMA VPN Check ---
async function checkVpnStatus(silent = false) {
  if (!silent) {
    el.vpnWidget.className = 'vpn-widget status-checking';
    el.vpnStatusText.textContent = 'Mengecek HMA VPN...';
  }

  const res = await window.vicMuse.checkVpn();
  lastVpnStatus = res;

  if (!res.ok) {
    el.vpnWidget.className = 'vpn-widget status-error';
    el.vpnStatusText.textContent = 'Gagal Cek IP';
    el.vpnMetaText.textContent = res.hmaRunning ? 'HMA berjalan (offline)' : 'Periksa internet';
    updateVpnGuardBanner();
    return;
  }

  const locationStr = [res.countryCode || res.country, res.city].filter(Boolean).join(' · ');
  el.vpnMetaText.textContent = `${res.ip} (${locationStr})`;
  el.vpnWidget.title = `IP: ${res.ip}\nLokasi: ${res.city ? res.city + ', ' : ''}${res.country}\nISP: ${res.isp}\nProses HMA: ${res.hmaRunning ? 'Aktif' : 'Tidak terdeteksi'}`;

  if (res.vpnLikelyActive) {
    el.vpnWidget.className = 'vpn-widget status-active';
    el.vpnStatusText.textContent = res.hmaRunning ? 'HMA VPN Aktif' : 'VPN Aktif';
  } else if (res.hmaRunning) {
    el.vpnWidget.className = 'vpn-widget status-warning';
    el.vpnStatusText.textContent = 'HMA Terbuka (Cek Koneksi)';
  } else {
    el.vpnWidget.className = 'vpn-widget status-warning';
    el.vpnStatusText.textContent = config.homeIp ? 'IP Asli (VPN Mati)' : 'VPN Belum Terdeteksi';
  }

  updateVpnGuardBanner();
  if (!isVpnBlocked()) {
    getVisibleAccountIds().forEach((id) => loadSlotWebview(id));
  }
}

async function handleOpenHma() {
  const res = await window.vicMuse.openHmaApp();
  if (res.ok) {
    showToast(`Membuka ${res.launched}... Setelah tersambung, klik tombol refresh IP.`);
  } else {
    showToast(res.error || 'Gagal membuka HMA VPN.', 4500);
  }
}

function handleUpdateStatusEvent(payload) {
  if (!payload) return;
  if (payload.state === 'available') {
    lastUpdateInfo = { ...(lastUpdateInfo || {}), ...payload, hasUpdate: true };
    const notesPart = payload.notes ? ` — ${payload.notes}` : '';
    el.updateBannerMsg.innerHTML = `<strong>🚀 Update v${payload.latestVersion} Tersedia</strong> (saat ini v${payload.currentVersion})${notesPart}`;
    el.updateProgressWrap.classList.add('hidden');
    el.downloadUpdateBtn.classList.remove('hidden');
    el.downloadUpdateBtn.disabled = false;
    el.downloadUpdateBtn.textContent =
      payload.mode === 'electron-updater' ? 'Download & Install' : 'Download Update';
    el.installUpdateBtn.classList.add('hidden');
    el.updateBanner.classList.remove('hidden');
  } else if (payload.state === 'downloading') {
    el.updateBanner.classList.remove('hidden');
    el.updateProgressWrap.classList.remove('hidden');
    el.updateProgressBar.style.width = `${payload.percent || 0}%`;
    const sizeText = payload.totalMB > 0 ? ` (${payload.transferredMB}/${payload.totalMB} MB)` : '';
    el.updateProgressText.textContent = `${payload.percent || 0}%${sizeText}`;
    el.downloadUpdateBtn.disabled = true;
    el.downloadUpdateBtn.textContent = 'Mengunduh...';
  } else if (payload.state === 'downloaded') {
    el.updateBanner.classList.remove('hidden');
    el.updateProgressWrap.classList.add('hidden');
    el.downloadUpdateBtn.classList.add('hidden');
    el.installUpdateBtn.classList.remove('hidden');
    if (payload.mode === 'electron-updater') {
      el.updateBannerMsg.innerHTML = `<strong>✅ Update v${payload.latestVersion} Siap Dipasang!</strong> Klik tombol di kanan untuk restart &amp; install otomatis.`;
      el.installUpdateBtn.textContent = 'Restart & Install Sekarang';
    } else {
      el.updateBannerMsg.innerHTML = `<strong>✅ Update v${payload.latestVersion} Selesai Diunduh</strong> (${payload.fileName || 'Downloads'}). Klik untuk membuka installer.`;
      el.installUpdateBtn.textContent = appInfo.platform === 'darwin' ? 'Buka Installer (.dmg)' : 'Buka Installer';
    }
    showToast(`Update v${payload.latestVersion} selesai diunduh!`);
  } else if (payload.state === 'error') {
    el.updateProgressWrap.classList.add('hidden');
    el.downloadUpdateBtn.disabled = false;
    el.downloadUpdateBtn.textContent = 'Coba Lagi';
    showToast(payload.error || 'Gagal mengunduh update.', 4500);
  }
}

async function checkAppUpdate(manual = false) {
  const res = await window.vicMuse.checkUpdate();
  lastUpdateInfo = res;
  if (!res.ok) {
    if (manual) showToast(res.error || 'Gagal mengecek update dari viccry.id/vic-muse.');
    return;
  }
  if (res.hasUpdate) {
    handleUpdateStatusEvent({ state: 'available', ...res });
    if (manual) showToast(`Update baru v${res.latestVersion} tersedia!`);
  } else if (manual) {
    showToast(`VIC MUSE sudah versi terbaru (v${res.currentVersion}).`);
  }
}

// --- Settings Modal ---
function renderAccountSettingsList() {
  el.accountSettingsHeading.textContent = `Daftar Akun (${config.accounts.length} Akun)`;
  el.accountSettingsList.innerHTML = '';

  config.accounts.forEach((acc, idx) => {
    const row = document.createElement('div');
    row.className = 'account-setting-row';
    row.innerHTML = `
      <span class="tab-badge" style="background:${acc.color}">${idx + 1}</span>
      <input type="text" class="text-input acc-name-input" data-id="${acc.id}" value="${acc.name}" placeholder="Nama Akun ${idx + 1}" />
      <input type="url" class="text-input acc-url-input" data-id="${acc.id}" value="${acc.customUrl || ''}" placeholder="URL khusus (kosongkan = ikuti default)" />
      <button class="slot-btn danger acc-delete-btn" data-id="${acc.id}" title="Hapus akun ini">✕</button>
    `;

    row.querySelector('.acc-delete-btn').addEventListener('click', async () => {
      const removed = await removeAccount(acc.id);
      if (removed) renderAccountSettingsList();
    });

    el.accountSettingsList.appendChild(row);
  });
}

function openSettingsModal() {
  el.targetUrlInput.value = config.targetUrl || 'https://muse.ai';
  el.appVersionDisplay.textContent = `v${appInfo.version || '1.0.0'} • Sumber update: viccry.id/vic-muse/version.json`;
  el.vpnGuardToggle.checked = Boolean(config.vpnGuard);
  el.autoLoadAllToggle.checked = Boolean(config.autoLoadAll);
  el.homeIpDisplay.textContent = config.homeIp
    ? `IP Asli tersimpan: ${config.homeIp}`
    : 'Belum disetel (setel saat HMA VPN mati agar deteksi 100% akurat)';

  renderAccountSettingsList();
  el.settingsModal.classList.remove('hidden');
}

function closeSettingsModal() {
  el.settingsModal.classList.add('hidden');
}

async function saveSettingsFromModal() {
  config.targetUrl = normalizeUrl(el.targetUrlInput.value);
  config.vpnGuard = el.vpnGuardToggle.checked;
  config.autoLoadAll = el.autoLoadAllToggle.checked;

  document.querySelectorAll('.acc-name-input').forEach((input) => {
    const acc = getAccountById(Number(input.dataset.id));
    if (acc) acc.name = input.value.trim() || `Akun ${acc.id}`;
  });

  document.querySelectorAll('.acc-url-input').forEach((input) => {
    const acc = getAccountById(Number(input.dataset.id));
    if (acc) acc.customUrl = input.value.trim();
  });

  await window.vicMuse.saveConfig(config);
  syncSlotsWithAccounts();
  closeSettingsModal();
  updateVpnGuardBanner();
  renderLayout();
  showToast('Pengaturan berhasil disimpan.');
}

function bindEvents() {
  // Layout switcher
  document.querySelectorAll('.btn-seg').forEach((btn) => {
    btn.addEventListener('click', () => {
      config.layoutMode = btn.dataset.mode;
      if (btn.dataset.preset) {
        config.gridPreset = btn.dataset.preset;
        gridPage = 0;
      }
      window.vicMuse.saveConfig(config);
      renderLayout();
    });
  });

  el.prevPageBtn.addEventListener('click', () => {
    if (gridPage > 0) {
      gridPage--;
      renderLayout();
    }
  });

  el.nextPageBtn.addEventListener('click', () => {
    const maxPage = Math.ceil(config.accounts.length / getGridPageSize()) - 1;
    if (gridPage < maxPage) {
      gridPage++;
      renderLayout();
    }
  });

  // Performance Monitor Popover
  el.perfWidget.addEventListener('click', () => {
    el.perfPanel.classList.toggle('hidden');
    if (!el.perfPanel.classList.contains('hidden')) {
      refreshPerformance();
    }
  });

  el.closePerfBtn.addEventListener('click', () => {
    el.perfPanel.classList.add('hidden');
  });

  el.sleepInactiveBtn.addEventListener('click', sleepInactiveTabs);
  el.addAccountFromPerfBtn.addEventListener('click', () => addAccounts(1, true));

  // Auto-Update buttons
  window.vicMuse.onUpdateStatus(handleUpdateStatusEvent);

  el.downloadUpdateBtn.addEventListener('click', async () => {
    el.downloadUpdateBtn.disabled = true;
    el.downloadUpdateBtn.textContent = 'Menyiapkan...';
    el.updateProgressWrap.classList.remove('hidden');
    el.updateProgressBar.style.width = '0%';
    el.updateProgressText.textContent = '0%';
    const res = await window.vicMuse.startUpdateDownload();
    if (!res?.ok) {
      el.downloadUpdateBtn.disabled = false;
      el.downloadUpdateBtn.textContent = 'Coba Lagi';
      showToast(res?.error || 'Gagal memulai download update.');
    }
  });
  el.installUpdateBtn.addEventListener('click', async () => {
    const res = await window.vicMuse.installUpdate();
    if (!res?.ok) {
      showToast(res?.error || 'Gagal membuka installer.');
    }
  });
  el.openUpdatePageBtn.addEventListener('click', () => {
    window.vicMuse.openExternal(lastUpdateInfo?.downloadPage || 'https://viccry.id/vic-muse/');
  });
  el.dismissUpdateBtn.addEventListener('click', () => {
    el.updateBanner.classList.add('hidden');
  });
  el.checkUpdateBtn.addEventListener('click', () => checkAppUpdate(true));

  // VPN controls
  el.refreshVpnBtn.addEventListener('click', () => checkVpnStatus(false));
  el.openHmaBtn.addEventListener('click', handleOpenHma);
  el.bannerOpenHmaBtn.addEventListener('click', handleOpenHma);
  el.bannerRecheckBtn.addEventListener('click', () => checkVpnStatus(false));
  el.bannerBypassBtn.addEventListener('click', () => {
    vpnGuardBypassed = true;
    updateVpnGuardBanner();
    getVisibleAccountIds().forEach((id) => loadSlotWebview(id));
  });

  // Load All Accounts (with gentle confirmation if > estimated device limit)
  el.loadAllBtn.addEventListener('click', () => {
    if (isVpnBlocked()) {
      showToast('VPN Guard aktif: nyalakan HMA VPN dulu atau klik "Lanjutkan Saja".');
      return;
    }
    const total = config.accounts.length;
    if (lastPerf && total > lastPerf.estimatedMaxActiveTabs) {
      const ok = window.confirm(
        `Kamu akan memuat ${total} akun sekaligus, sedangkan estimasi batas aman RAM device ini sekitar ~${lastPerf.estimatedMaxActiveTabs} akun aktif bersamaan.\n\nTetap muat semua? (Kamu bisa pakai tombol 💤 Tidurkan Tab kapan saja.)`
      );
      if (!ok) return;
    }
    config.accounts.forEach((acc) => loadSlotWebview(acc.id));
    showToast(`Memuat seluruh ${total} akun Muse AI...`);
  });

  // Soft-selling WhatsApp order buttons
  const openWaOrder = () => window.vicMuse.openExternal(WA_ORDER_URL);
  el.waOfferBtn.addEventListener('click', openWaOrder);
  el.settingsWaBtn.addEventListener('click', openWaOrder);

  // Settings Modal
  el.settingsBtn.addEventListener('click', openSettingsModal);
  el.closeSettingsBtn.addEventListener('click', closeSettingsModal);
  el.cancelSettingsBtn.addEventListener('click', closeSettingsModal);
  el.saveSettingsBtn.addEventListener('click', saveSettingsFromModal);

  el.add1AccBtn.addEventListener('click', async () => {
    await addAccounts(1, false);
    renderAccountSettingsList();
  });
  el.add5AccBtn.addEventListener('click', async () => {
    await addAccounts(5, false);
    renderAccountSettingsList();
  });
  el.add10AccBtn.addEventListener('click', async () => {
    await addAccounts(10, false);
    renderAccountSettingsList();
  });

  el.setHomeIpBtn.addEventListener('click', async () => {
    if (!lastVpnStatus?.ok || !lastVpnStatus.ip) {
      showToast('IP saat ini belum terbaca. Coba refresh IP dulu.');
      return;
    }
    config.homeIp = lastVpnStatus.ip;
    await window.vicMuse.setHomeIp(lastVpnStatus.ip);
    el.homeIpDisplay.textContent = `IP Asli tersimpan: ${config.homeIp}`;
    checkVpnStatus(true);
    showToast(`IP asli (${config.homeIp}) berhasil disimpan.`);
  });

  el.clearHomeIpBtn.addEventListener('click', async () => {
    config.homeIp = null;
    await window.vicMuse.setHomeIp(null);
    el.homeIpDisplay.textContent = 'Belum disetel';
    checkVpnStatus(true);
  });

  el.clearAllSessionsBtn.addEventListener('click', async () => {
    const ok = window.confirm(`Yakin ingin logout dan menghapus cookies seluruh ${config.accounts.length} akun?`);
    if (!ok) return;
    const ids = config.accounts.map((a) => a.id);
    await window.vicMuse.clearAllSessions(ids);
    slots.forEach((slot, id) => {
      const acc = getAccountById(id);
      if (slot.webview && acc) {
        slot.webview.loadURL(getAccountStartUrl(acc));
      }
    });
    showToast(`Seluruh ${ids.length} sesi akun berhasil direset.`);
  });

  // Keyboard shortcuts: Cmd/Ctrl + 1..9 (first 9 accounts), Cmd/Ctrl + 0 (10th account)
  window.addEventListener('keydown', (e) => {
    if (!(e.metaKey || e.ctrlKey)) return;
    if (e.key >= '1' && e.key <= '9') {
      const target = config.accounts[Number(e.key) - 1];
      if (target) {
        e.preventDefault();
        activeAccountId = target.id;
        config.layoutMode = 'tabs';
        renderLayout();
      }
    } else if (e.key === '0') {
      const target = config.accounts[9];
      if (target) {
        e.preventDefault();
        activeAccountId = target.id;
        config.layoutMode = 'tabs';
        renderLayout();
      }
    }
  });
}

async function init() {
  [config, appInfo] = await Promise.all([
    window.vicMuse.getConfig(),
    window.vicMuse.getAppInfo(),
  ]);

  if (config.accounts.length > 0) {
    activeAccountId = config.accounts[0].id;
  }

  syncSlotsWithAccounts();
  bindEvents();
  await Promise.all([checkVpnStatus(false), refreshPerformance()]);
  renderLayout();

  if (config.autoLoadAll && !isVpnBlocked()) {
    config.accounts.forEach((acc) => loadSlotWebview(acc.id));
  }

  // Check for app update from viccry.id/vic-muse silently on startup
  checkAppUpdate(false);

  // Real-time system & process monitor every 2.5 seconds
  setInterval(refreshPerformance, 2500);
  // Auto-refresh VPN / IP every 30 seconds
  setInterval(() => checkVpnStatus(true), 30000);
}

init();
