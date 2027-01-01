const MAX_ACCOUNTS_PER_CATEGORY = 10;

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
let sidebarFilter = 'all';
let sidebarSort = 'default';
let sidebarSearch = '';
let editingTokenAccountId = null;
let saveConfigTimer = null;
let sidebarRenderRaf = null;
let pendingScrollToActive = false;
let bulkAddMode = 'generate'; // 'generate' | 'paste'

// Selected account IDs for bulk edit / delete / sleep
const selectedAccountIds = new Set();

// Tracks runtime state per account.id
const slots = new Map();

const el = {
  toggleSidebarBtn: document.getElementById('toggleSidebarBtn'),
  accountSidebar: document.getElementById('accountSidebar'),
  poolStatusLabel: document.getElementById('poolStatusLabel'),
  poolLimitSelect: document.getElementById('poolLimitSelect'),
  autoSleepCheckbox: document.getElementById('autoSleepCheckbox'),
  categorySelect: document.getElementById('categorySelect'),
  addCategoryBtn: document.getElementById('addCategoryBtn'),
  renameCategoryBtn: document.getElementById('renameCategoryBtn'),
  deleteCategoryBtn: document.getElementById('deleteCategoryBtn'),
  categoryMetaInfo: document.getElementById('categoryMetaInfo'),
  accountSearchInput: document.getElementById('accountSearchInput'),
  accountSortSelect: document.getElementById('accountSortSelect'),
  sidebarFilters: document.getElementById('sidebarFilters'),
  cntAll: document.getElementById('cntAll'),
  cntAvailable: document.getElementById('cntAvailable'),
  cntToken: document.getElementById('cntToken'),
  cntActive: document.getElementById('cntActive'),
  cntBusy: document.getElementById('cntBusy'),
  cntSleeping: document.getElementById('cntSleeping'),
  cntLimit: document.getElementById('cntLimit'),
  selectAllCheckbox: document.getElementById('selectAllCheckbox'),
  selectedCountLabel: document.getElementById('selectedCountLabel'),
  bulkActionBtns: document.getElementById('bulkActionBtns'),
  bulkEditBtn: document.getElementById('bulkEditBtn'),
  bulkClearCacheBtn: document.getElementById('bulkClearCacheBtn'),
  bulkSleepBtn: document.getElementById('bulkSleepBtn'),
  bulkDeleteBtn: document.getElementById('bulkDeleteBtn'),
  accountList: document.getElementById('accountList'),
  autoScanCatBtn: document.getElementById('autoScanCatBtn'),
  sidebarAdd1Btn: document.getElementById('sidebarAdd1Btn'),
  openBulkAddBtn: document.getElementById('openBulkAddBtn'),
  accountCountSub: document.getElementById('accountCountSub'),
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
  perfBusyTabsVal: document.getElementById('perfBusyTabsVal'),
  perfEstLimitVal: document.getElementById('perfEstLimitVal'),
  perfAdviceBox: document.getElementById('perfAdviceBox'),
  clearAllCachePerfBtn: document.getElementById('clearAllCachePerfBtn'),
  sleepInactiveBtn: document.getElementById('sleepInactiveBtn'),
  vpnWidget: document.getElementById('vpnWidget'),
  vpnStatusText: document.getElementById('vpnStatusText'),
  vpnMetaText: document.getElementById('vpnMetaText'),
  refreshVpnBtn: document.getElementById('refreshVpnBtn'),
  openHmaBtn: document.getElementById('openHmaBtn'),
  sleepAllIdleBtn: document.getElementById('sleepAllIdleBtn'),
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
  // Bulk Add Modal
  bulkAddModal: document.getElementById('bulkAddModal'),
  closeBulkAddBtn: document.getElementById('closeBulkAddBtn'),
  cancelBulkAddBtn: document.getElementById('cancelBulkAddBtn'),
  confirmBulkAddBtn: document.getElementById('confirmBulkAddBtn'),
  bulkTabGenerate: document.getElementById('bulkTabGenerate'),
  bulkTabPaste: document.getElementById('bulkTabPaste'),
  bulkGeneratePane: document.getElementById('bulkGeneratePane'),
  bulkPastePane: document.getElementById('bulkPastePane'),
  bulkAddCount: document.getElementById('bulkAddCount'),
  bulkAddPrefix: document.getElementById('bulkAddPrefix'),
  bulkAddToken: document.getElementById('bulkAddToken'),
  bulkAddTargetCat: document.getElementById('bulkAddTargetCat'),
  bulkAddWeeklyUntil: document.getElementById('bulkAddWeeklyUntil'),
  bulkAddWeeklyUsed: document.getElementById('bulkAddWeeklyUsed'),
  bulkPasteText: document.getElementById('bulkPasteText'),
  // Bulk Edit Modal
  bulkEditModal: document.getElementById('bulkEditModal'),
  bulkEditTitle: document.getElementById('bulkEditTitle'),
  closeBulkEditBtn: document.getElementById('closeBulkEditBtn'),
  cancelBulkEditBtn: document.getElementById('cancelBulkEditBtn'),
  confirmBulkEditBtn: document.getElementById('confirmBulkEditBtn'),
  bulkEditRenamePrefix: document.getElementById('bulkEditRenamePrefix'),
  bulkEditCategory: document.getElementById('bulkEditCategory'),
  bulkEditToken: document.getElementById('bulkEditToken'),
  bulkEditLimitStatus: document.getElementById('bulkEditLimitStatus'),
  bulkEditWeeklyUsed: document.getElementById('bulkEditWeeklyUsed'),
  bulkEditWeeklyUntil: document.getElementById('bulkEditWeeklyUntil'),
  bulkEditLimitText: document.getElementById('bulkEditLimitText'),
  bulkEditUrl: document.getElementById('bulkEditUrl'),
  // Single Token & Limit Modal
  tokenModal: document.getElementById('tokenModal'),
  tokenModalTitle: document.getElementById('tokenModalTitle'),
  tokenAccountNameInput: document.getElementById('tokenAccountNameInput'),
  tokenCategorySelect: document.getElementById('tokenCategorySelect'),
  tokenValueInput: document.getElementById('tokenValueInput'),
  weeklyUsedInput: document.getElementById('weeklyUsedInput'),
  weeklyUntilInput: document.getElementById('weeklyUntilInput'),
  limitValueInput: document.getElementById('limitValueInput'),
  limitStatusSelect: document.getElementById('limitStatusSelect'),
  closeTokenModalBtn: document.getElementById('closeTokenModalBtn'),
  cancelTokenModalBtn: document.getElementById('cancelTokenModalBtn'),
  saveTokenModalBtn: document.getElementById('saveTokenModalBtn'),
  // Settings Modal
  settingsModal: document.getElementById('settingsModal'),
  closeSettingsBtn: document.getElementById('closeSettingsBtn'),
  cancelSettingsBtn: document.getElementById('cancelSettingsBtn'),
  saveSettingsBtn: document.getElementById('saveSettingsBtn'),
  targetUrlInput: document.getElementById('targetUrlInput'),
  vpnGuardToggle: document.getElementById('vpnGuardToggle'),
  homeIpDisplay: document.getElementById('homeIpDisplay'),
  setHomeIpBtn: document.getElementById('setHomeIpBtn'),
  clearHomeIpBtn: document.getElementById('clearHomeIpBtn'),
  autoSleepToggle: document.getElementById('autoSleepToggle'),
  liteModeToggle: document.getElementById('liteModeToggle'),
  clearAllCacheBtn: document.getElementById('clearAllCacheBtn'),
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

function scheduleSaveConfig() {
  clearTimeout(saveConfigTimer);
  saveConfigTimer = setTimeout(() => {
    window.vicMuse.saveConfig(config);
  }, 450);
}

function getAccountById(id) {
  return config.accounts.find((a) => a.id === id) || null;
}

function getCategoryById(catId) {
  return config.categories.find((c) => c.id === catId) || null;
}

function getAccountsInCategory(catId) {
  if (catId === 'all') return config.accounts;
  return config.accounts.filter((a) => a.categoryId === catId);
}

function getCategoryCount(catId) {
  return config.accounts.filter((a) => a.categoryId === catId).length;
}

// Finds a category with < 10 accounts, or creates a new category automatically
function findOrCreateCategoryWithSlot(preferredCatId) {
  if (
    preferredCatId &&
    preferredCatId !== 'all' &&
    getCategoryById(preferredCatId) &&
    getCategoryCount(preferredCatId) < MAX_ACCOUNTS_PER_CATEGORY
  ) {
    return preferredCatId;
  }

  for (const cat of config.categories) {
    if (getCategoryCount(cat.id) < MAX_ACCOUNTS_PER_CATEGORY) {
      return cat.id;
    }
  }

  const newCat = {
    id: `cat-${config.nextCategoryId++}`,
    name: `Kategori ${config.categories.length + 1}`,
  };
  config.categories.push(newCat);
  return newCat.id;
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
  return 4;
}

function isAccountBusy(accountId) {
  const slot = slots.get(accountId);
  const acc = getAccountById(accountId);
  return Boolean(slot?.isBusy || acc?.manualBusy);
}

function isAccountLimitLocked(acc) {
  if (!acc) return false;
  return acc.limitStatus === 'limit' || (acc.weeklyUsedPercent !== null && acc.weeklyUsedPercent >= 100);
}

function promptLockedAccountWarning(acc) {
  const resetInfo = acc.weeklyLimitUntil ? ` (reset s/d ${formatShortDate(acc.weeklyLimitUntil)})` : '';
  showToast(`🔒 ${acc.name} terkunci: Weekly Limit sudah 100%${resetInfo}!`, 4500);
  return window.confirm(
    `⛔ PERINGATAN: LIMIT AKUN SUDAH 100%\n\n` +
      `Akun "${acc.name}" dikunci agar tidak dibuka otomatis${resetInfo}.\n\n` +
      `Klik Cancel untuk tetap mengunci akun ini (hemat RAM).\n` +
      `Klik OK hanya jika ingin membuka paksa (misalnya untuk cek apakah limit sudah reset).`
  );
}

function selectActiveAccount(accountId, autoScroll = true) {
  activeAccountId = accountId;
  if (autoScroll) pendingScrollToActive = true;
}

function getActiveLoadedCount() {
  let count = 0;
  slots.forEach((s) => {
    if (s.webview) count++;
  });
  return count;
}

function getBusyCount() {
  let count = 0;
  config.accounts.forEach((acc) => {
    if (isAccountBusy(acc.id)) count++;
  });
  return count;
}

function getScopedAccounts() {
  return getAccountsInCategory(config.activeCategoryId);
}

function parseTokenAmount(raw) {
  if (!raw) return null;
  const str = String(raw).trim();
  const m = str.match(/(\d+(?:[.,]\d+)?)\s*(billion|b|million|m|thousand|k)?/i);
  if (!m) return null;
  let numStr = m[1];
  const unit = (m[2] || '').toLowerCase();
  if (unit) {
    numStr = numStr.replace(',', '.');
  } else {
    // Plain number like 1,000,000
    numStr = numStr.replace(/,/g, '');
  }
  const base = parseFloat(numStr);
  if (Number.isNaN(base)) return null;
  if (unit === 'b' || unit === 'billion') return base * 1e9;
  if (unit === 'm' || unit === 'million') return base * 1e6;
  if (unit === 'k' || unit === 'thousand') return base * 1e3;
  return base;
}

function getFilteredSidebarAccounts() {
  const scoped = getScopedAccounts();
  const q = sidebarSearch.trim().toLowerCase();

  const filtered = scoped.filter((acc, idx) => {
    const slot = slots.get(acc.id);
    const loaded = Boolean(slot?.webview);
    const busy = isAccountBusy(acc.id);
    const locked = isAccountLimitLocked(acc);
    const tokenNum = parseTokenAmount(acc.tokenText);

    if (sidebarFilter === 'available' && locked) return false;
    if (sidebarFilter === 'has-token' && !(tokenNum !== null && tokenNum > 0)) return false;
    if (sidebarFilter === 'active' && !loaded) return false;
    if (sidebarFilter === 'busy' && !busy) return false;
    if (sidebarFilter === 'sleeping' && loaded) return false;
    if (sidebarFilter === 'limit' && !locked) return false;

    if (q) {
      const catName = getCategoryById(acc.categoryId)?.name || '';
      const hay = `${idx + 1} ${acc.name} ${catName} ${acc.tokenText || ''} ${acc.limitText || ''} ${acc.weeklyLimitUntil || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  if (sidebarSort === 'default') return filtered;

  const getUsageSortVal = (acc, unknownFallback) => {
    if (acc.weeklyUsedPercent !== null && acc.weeklyUsedPercent !== undefined) {
      return Number(acc.weeklyUsedPercent);
    }
    if (acc.limitStatus === 'limit') return 100;
    if (acc.limitStatus === 'low') return 85;
    return unknownFallback;
  };

  return [...filtered].sort((a, b) => {
    if (sidebarSort === 'token-desc') {
      const ta = parseTokenAmount(a.tokenText);
      const tb = parseTokenAmount(b.tokenText);
      return (tb === null ? -1 : tb) - (ta === null ? -1 : ta);
    }
    if (sidebarSort === 'token-asc') {
      const ta = parseTokenAmount(a.tokenText);
      const tb = parseTokenAmount(b.tokenText);
      return (ta === null ? Number.MAX_SAFE_INTEGER : ta) - (tb === null ? Number.MAX_SAFE_INTEGER : tb);
    }
    if (sidebarSort === 'usage-asc') {
      return getUsageSortVal(a, 999) - getUsageSortVal(b, 999);
    }
    if (sidebarSort === 'usage-desc') {
      return getUsageSortVal(b, -1) - getUsageSortVal(a, -1);
    }
    if (sidebarSort === 'available-first') {
      const la = isAccountLimitLocked(a) ? 1 : 0;
      const lb = isAccountLimitLocked(b) ? 1 : 0;
      if (la !== lb) return la - lb;
      return getUsageSortVal(a, 999) - getUsageSortVal(b, 999);
    }
    if (sidebarSort === 'limit-first') {
      const la = isAccountLimitLocked(a) ? 0 : 1;
      const lb = isAccountLimitLocked(b) ? 0 : 1;
      if (la !== lb) return la - lb;
      return getUsageSortVal(b, -1) - getUsageSortVal(a, -1);
    }
    return 0;
  });
}

function getVisibleAccountIds() {
  const scoped = getScopedAccounts();
  if (scoped.length === 0) {
    if (config.accounts.length === 0) return [];
    return [config.accounts[0].id];
  }
  if (config.layoutMode === 'tabs') {
    if (!getAccountById(activeAccountId)) {
      activeAccountId = scoped[0].id;
    }
    return [activeAccountId];
  }
  const pageSize = getGridPageSize();
  const maxPage = Math.max(0, Math.ceil(scoped.length / pageSize) - 1);
  if (gridPage > maxPage) gridPage = maxPage;
  const startIdx = gridPage * pageSize;
  return scoped.slice(startIdx, startIdx + pageSize).map((a) => a.id);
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

function updatePoolHeader() {
  const activeCount = getActiveLoadedCount();
  const maxTabs = Number(config.maxActiveTabs || 0);
  el.accountCountSub.textContent = `${config.accounts.length} Akun · ${config.categories.length} Kat`;
  el.poolStatusLabel.textContent =
    maxTabs > 0 ? `Pool Aktif: ${activeCount} / ${maxTabs}` : `Pool Aktif: ${activeCount} (∞)`;
  el.poolLimitSelect.value = String(maxTabs);
  el.autoSleepCheckbox.checked = Boolean(config.autoSleepEnabled);
}

function renderCategorySelect() {
  el.categorySelect.innerHTML = '';

  const allOpt = document.createElement('option');
  allOpt.value = 'all';
  allOpt.textContent = `Semua Kategori (${config.accounts.length} Akun)`;
  el.categorySelect.appendChild(allOpt);

  config.categories.forEach((cat) => {
    const count = getCategoryCount(cat.id);
    const opt = document.createElement('option');
    opt.value = cat.id;
    opt.textContent = `${cat.name} (${count}/${MAX_ACCOUNTS_PER_CATEGORY})`;
    el.categorySelect.appendChild(opt);
  });

  if (config.activeCategoryId !== 'all' && !getCategoryById(config.activeCategoryId)) {
    config.activeCategoryId = config.categories[0]?.id || 'all';
  }
  el.categorySelect.value = config.activeCategoryId;

  const isAll = config.activeCategoryId === 'all';
  el.renameCategoryBtn.disabled = isAll;
  el.deleteCategoryBtn.disabled = isAll || config.categories.length <= 1;

  if (isAll) {
    el.categoryMetaInfo.textContent = `Menampilkan semua ${config.accounts.length} akun (${config.categories.length} kategori · maks 10/kategori)`;
  } else {
    const curCat = getCategoryById(config.activeCategoryId);
    const count = getCategoryCount(config.activeCategoryId);
    const sisa = MAX_ACCOUNTS_PER_CATEGORY - count;
    el.categoryMetaInfo.textContent =
      sisa > 0
        ? `${curCat?.name}: ${count}/10 akun (sisa ${sisa} slot)`
        : `${curCat?.name}: 10/10 PENUH (tambah akun baru akan buat kategori baru)`;
  }
}

function populateCategoryDropdown(selectEl, includeNoChange = false, selectedId = null) {
  selectEl.innerHTML = '';
  if (includeNoChange) {
    const opt = document.createElement('option');
    opt.value = '';
    opt.textContent = '-- Tidak Diubah --';
    selectEl.appendChild(opt);
  }
  config.categories.forEach((cat) => {
    const count = getCategoryCount(cat.id);
    const opt = document.createElement('option');
    opt.value = cat.id;
    opt.textContent = `${cat.name} (${count}/${MAX_ACCOUNTS_PER_CATEGORY})`;
    selectEl.appendChild(opt);
  });
  if (selectedId && getCategoryById(selectedId)) {
    selectEl.value = selectedId;
  }
}

function updateBulkBarUI() {
  // Prune any deleted IDs from selection
  const validIds = new Set(config.accounts.map((a) => a.id));
  for (const id of [...selectedAccountIds]) {
    if (!validIds.has(id)) selectedAccountIds.delete(id);
  }

  const filtered = getFilteredSidebarAccounts();
  const selectedInView = filtered.filter((a) => selectedAccountIds.has(a.id)).length;
  el.selectAllCheckbox.checked = filtered.length > 0 && selectedInView === filtered.length;
  el.selectAllCheckbox.indeterminate = selectedInView > 0 && selectedInView < filtered.length;

  const totalSelected = selectedAccountIds.size;
  if (totalSelected > 0) {
    el.selectedCountLabel.textContent = `${totalSelected} dipilih`;
    el.bulkActionBtns.classList.remove('hidden');
  } else {
    el.selectedCountLabel.textContent = 'Pilih Semua';
    el.bulkActionBtns.classList.add('hidden');
  }
}

function formatShortDate(raw) {
  if (!raw) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    const [y, m, d] = raw.split('-').map(Number);
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    return `${String(d).padStart(2, '0')} ${months[(m || 1) - 1] || m} ${y}`;
  }
  return String(raw).trim();
}

function updateSlotBadgesUI(accountId) {
  const slot = slots.get(accountId);
  const acc = getAccountById(accountId);
  if (!slot || !acc) return;
  slot.busyBtn.classList.toggle('busy-on', Boolean(acc.manualBusy));
}

function sleepSlotWebview(accountId, silent = false) {
  const slot = slots.get(accountId);
  if (!slot || !slot.webview) return false;
  slot.webview.remove();
  slot.webview = null;
  slot.state = 'idle';
  slot.isBusy = false;
  slot.placeholder.classList.remove('hidden');
  updateSlotBadgesUI(accountId);
  updatePoolHeader();
  updatePerfSummaryCounts();
  renderSidebarList();
  if (!silent) {
    const acc = getAccountById(accountId);
    showToast(`${acc?.name || 'Akun'} ditidurkan (RAM bebas, login tetap tersimpan).`);
  }
  return true;
}

function enforceActivePoolLimit(incomingAccountId) {
  const maxTabs = Number(config.maxActiveTabs || 0);
  if (!config.autoSleepEnabled || maxTabs <= 0) return;

  const visibleSet = new Set(getVisibleAccountIds());
  visibleSet.add(incomingAccountId);

  while (getActiveLoadedCount() >= maxTabs) {
    let candidate = null;
    slots.forEach((slot, id) => {
      if (!slot.webview) return;
      if (visibleSet.has(id)) return;
      if (isAccountBusy(id)) return;
      if (!candidate || slot.lastUsedAt < candidate.lastUsedAt) {
        candidate = slot;
      }
    });

    if (!candidate) {
      const busyCount = getBusyCount();
      if (busyCount > 0) {
        showToast(
          `Info Pool: ${busyCount} akun aktif sedang PROSES (tidak ditidurkan otomatis).`,
          3500
        );
      }
      break;
    }

    const sleptAcc = getAccountById(candidate.id);
    sleepSlotWebview(candidate.id, true);
    showToast(`Auto-Tidur: ${sleptAcc?.name || 'Akun'} ditidurkan agar laptop tetap ringan.`, 2500);
  }
}

function loadSlotWebview(accountId, forceReload = false, bypassLimitLock = false) {
  const slot = slots.get(accountId);
  const account = getAccountById(accountId);
  if (!slot || !account) return;

  if (isVpnBlocked()) {
    showToast('VPN Guard aktif: nyalakan HMA VPN dulu atau klik "Lanjutkan Saja".');
    return;
  }

  if (!slot.webview && isAccountLimitLocked(account) && !bypassLimitLock) {
    const resetInfo = account.weeklyLimitUntil ? ` (s/d ${formatShortDate(account.weeklyLimitUntil)})` : '';
    showToast(`🔒 ${account.name} terkunci karena limit sudah 100%${resetInfo}.`, 4000);
    return;
  }

  slot.lastUsedAt = Date.now();
  account.lastActiveAt = new Date().toISOString();

  if (!slot.webview) {
    enforceActivePoolLimit(accountId);

    const targetUrl = getAccountStartUrl(account);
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
      updateSlotBadgesUI(accountId);
    });

    wv.addEventListener('did-stop-loading', () => {
      slot.state = 'loaded';
      try {
        slot.urlInput.value = wv.getURL();
      } catch {
        // ignore
      }
      updateSlotBadgesUI(accountId);
      renderSidebarList();
      // Dual-stage scan to catch both fast loads and slower VPN/SPA hydration
      setTimeout(() => scanWebviewStatus(accountId), 2000);
      setTimeout(() => scanWebviewStatus(accountId), 6000);
    });

    wv.addEventListener('did-navigate', (e) => {
      slot.urlInput.value = e.url;
    });

    wv.addEventListener('did-navigate-in-page', (e) => {
      if (e.isMainFrame) {
        slot.urlInput.value = e.url;
        setTimeout(() => scanWebviewStatus(accountId), 1200);
      }
    });

    wv.addEventListener('focus', () => {
      if (activeAccountId !== accountId) {
        selectActiveAccount(accountId, true);
        renderSidebarList();
      }
    });

    slot.placeholder.classList.add('hidden');
    slot.body.appendChild(wv);
    slot.webview = wv;
    slot.state = 'loading';
    updateSlotBadgesUI(accountId);
    updatePoolHeader();
    updatePerfSummaryCounts();
    renderSidebarList();
  } else if (forceReload) {
    slot.webview.reload();
  }
}

const WEBVIEW_SCAN_SCRIPT = `
(() => {
  try {
    const rawText = (document.body && document.body.innerText ? document.body.innerText : '').slice(0, 28000);
    // Also gather aria-label, title, and SVG text nodes (tooltips, charts, badges)
    const extraParts = [];
    const labeled = document.querySelectorAll('[aria-label], [title], svg text');
    for (let i = 0; i < Math.min(labeled.length, 300); i++) {
      const el = labeled[i];
      const v = el.getAttribute && (el.getAttribute('aria-label') || el.getAttribute('title')) || el.textContent || '';
      if (v && v.length <= 120) extraParts.push(v);
    }
    const flatText = (rawText + ' ' + extraParts.join(' ')).replace(/\\s+/g, ' ');
    const lower = flatText.toLowerCase();

    // 1. Detect active running process
    const hasProgressEl = Boolean(
      document.querySelector('progress, [aria-busy="true"], .animate-spin, [class*="spinner"]')
    );
    const busyKeywords = /\\b(generating|processing|uploading|rendering|transcribing|encoding|in progress|stop generating|cancel generation)\\b/i;
    const isBusy = hasProgressEl || busyKeywords.test(flatText);

    // 2. Detect Token / Credit count (exact Muse format: "0% used (4B tokens left)" / "(3.9B tokens left)")
    let tokenText = '';
    const tokenPatterns = [
      /\\((\\d+(?:[.,]\\d+)?\\s*[BMK]?\\s*tokens?\\s*left)\\)/i,
      /(\\d+(?:[.,]\\d+)?\\s*[BMK]?\\s*tokens?\\s*left)/i,
      /(\\d+(?:[.,]\\d+)*\\s*[BMK]?\\s*(?:\\/\\s*\\d+(?:[.,]\\d+)*\\s*[BMK]?)?\\s*(?:billion|million)?\\s*tokens?)/i,
      /(?:tokens?|balance|kuota)\\s*[:\\-]?\\s*(\\d+(?:[.,]\\d+)*\\s*(?:[BMK]|billion|million)?)/i,
      /(\\d+(?:[.,]\\d+)*\\s*[BMK]?\\s*(?:\\/\\s*\\d+(?:[.,]\\d+)*\\s*[BMK]?)?\\s*credits?)/i
    ];
    for (const re of tokenPatterns) {
      const m = flatText.match(re);
      if (m && m[1]) {
        tokenText = m[1].replace(/\\s+/g, ' ').replace(/\\btokens?\\s+left\\b/i, 'left').trim().slice(0, 28);
        break;
      }
    }

    // 3. Detect Limit / Quota status
    let limitStatus = '';
    let limitText = '';
    if (/\\b(limit reached|quota exceeded|out of tokens|insufficient tokens|no tokens left|upgrade to continue|rate limit)\\b/i.test(lower)) {
      limitStatus = 'limit';
      limitText = 'Limit tercapai';
    } else if (/\\b(low tokens|almost out|running low)\\b/i.test(lower)) {
      limitStatus = 'low';
      limitText = 'Hampir habis';
    }

    // 4. Detect Weekly Limit % used (exact Muse Usage card: "Free plan ... 58% used ... Weekly limit resets on Jan 6")
    // Exclude "Additional tokens 0% used" by isolating the section before "Additional tokens" first!
    const beforeAdditional = flatText.split(/additional\\s+tokens/i)[0] || flatText;
    let weeklyUsedPercent = null;
    const weeklyPctPatterns = [
      { src: beforeAdditional, re: /(?:free|pro|plus|starter|basic|team)\\s+plan[\\s\\S]{0,120}?(\\d{1,3}(?:[.,]\\d+)?)\\s*%\\s*used/i, invert: false },
      { src: beforeAdditional, re: /(\\d{1,3}(?:[.,]\\d+)?)\\s*%\\s*used[\\s\\S]{0,80}?weekly\\s+limit/i, invert: false },
      { src: beforeAdditional, re: /weekly\\s+limit[\\s\\S]{0,80}?(\\d{1,3}(?:[.,]\\d+)?)\\s*%\\s*used/i, invert: false },
      { src: beforeAdditional, re: /(\\d{1,3}(?:[.,]\\d+)?)\\s*%\\s*used/i, invert: false },
      { src: flatText, re: /weekly[\\s\\S]{0,120}?(\\d{1,3}(?:[.,]\\d+)?)\\s*%\\s*(?:remaining|left|sisa)/i, invert: true }
    ];
    for (const item of weeklyPctPatterns) {
      const m = item.src.match(item.re);
      if (m && m[1]) {
        let val = Math.round(parseFloat(m[1].replace(',', '.')));
        if (!Number.isNaN(val) && val >= 0 && val <= 100) {
          weeklyUsedPercent = item.invert ? Math.max(0, 100 - val) : val;
          break;
        }
      }
    }

    if (weeklyUsedPercent !== null) {
      if (weeklyUsedPercent >= 100) {
        limitStatus = 'limit';
        limitText = 'Weekly 100%';
      } else if (weeklyUsedPercent >= 80 && limitStatus !== 'limit') {
        limitStatus = 'low';
        limitText = 'Weekly ' + weeklyUsedPercent + '%';
      } else if (!limitStatus) {
        limitStatus = 'ok';
      }
    }

    // Fallback: progressbar / style.width near weekly/plan
    if (weeklyUsedPercent === null) {
      const bars = document.querySelectorAll('[role="progressbar"], progress, [aria-valuenow], [style*="width"]');
      for (const bar of bars) {
        const container = bar.closest('div, section, li, aside') || bar.parentElement;
        const ctx = (container && container.innerText ? container.innerText : '').toLowerCase();
        if (ctx.includes('additional tokens')) continue;
        if (!(ctx.includes('weekly') || ctx.includes('free plan') || ctx.includes('limit') || ctx.includes('usage'))) continue;

        const nowAttr = bar.getAttribute('aria-valuenow') || bar.getAttribute('value');
        const maxAttr = bar.getAttribute('aria-valuemax') || bar.getAttribute('max') || '100';
        if (nowAttr !== null && nowAttr !== '') {
          const nowNum = parseFloat(nowAttr);
          const maxNum = parseFloat(maxAttr) || 100;
          if (!Number.isNaN(nowNum) && maxNum > 0) {
            const pct = Math.round((nowNum / maxNum) * 100);
            if (pct >= 0 && pct <= 100) {
              weeklyUsedPercent = pct;
              break;
            }
          }
        }
        const wStyle = (bar.style && bar.style.width) || '';
        const wm = wStyle.match(/^(\\d{1,3}(?:\\.\\d+)?)%$/);
        if (wm) {
          const pct = Math.max(0, Math.min(100, Math.round(parseFloat(wm[1]))));
          if (pct > 0 && pct <= 100) {
            weeklyUsedPercent = pct;
            break;
          }
        }
      }
    }

    // 5. Detect Weekly Limit reset / until date (exact Muse format: "Weekly limit resets on Jan 6")
    let weeklyLimitUntil = '';
    const datePatterns = [
      /weekly\\s+limit\\s+resets?\\s+on\\s+((?:jan|feb|mar|apr|may|mei|jun|jul|aug|agu|sep|oct|okt|nov|dec|des)[a-z]*\\.?\\s+\\d{1,2}(?:,?\\s+\\d{4})?|\\d{1,2}\\s+(?:jan|feb|mar|apr|may|mei|jun|jul|aug|agu|sep|oct|okt|nov|dec|des)[a-z]*\\.?(?:\\s+\\d{4})?|\\d{4}-\\d{2}-\\d{2}|\\d{1,2}[\\/\\-]\\d{1,2}[\\/\\-]\\d{2,4})/i,
      /(?:resets?(?:\\s+on|\\s+at)?|next\\s+reset|until|valid\\s+until|sampai|s\\/d|expires?(?:\\s+on)?|renew(?:s|ed)?(?:\\s+on)?)\\s*[:\\-]?\\s*(?:(?:mon|tue|wed|thu|fri|sat|sun)[a-z]*,?\\s+)?((?:jan|feb|mar|apr|may|mei|jun|jul|aug|agu|sep|oct|okt|nov|dec|des)[a-z]*\\.?\\s+\\d{1,2}(?:,?\\s+\\d{4})?|\\d{1,2}\\s+(?:jan|feb|mar|apr|may|mei|jun|jul|aug|agu|sep|oct|okt|nov|dec|des)[a-z]*\\.?(?:\\s+\\d{4})?|\\d{4}-\\d{2}-\\d{2}|\\d{1,2}[\\/\\-]\\d{1,2}[\\/\\-]\\d{2,4})/i,
      /weekly[\\s\\S]{0,160}?((?:jan|feb|mar|apr|may|mei|jun|jul|aug|agu|sep|oct|okt|nov|dec|des)[a-z]*\\.?\\s+\\d{1,2}(?:,?\\s+\\d{4})?|\\d{1,2}\\s+(?:jan|feb|mar|apr|may|mei|jun|jul|aug|agu|sep|oct|okt|nov|dec|des)[a-z]*\\.?(?:\\s+\\d{4})?|\\d{4}-\\d{2}-\\d{2}|\\d{1,2}[\\/\\-]\\d{1,2}[\\/\\-]\\d{2,4})/i
    ];
    for (const re of datePatterns) {
      const m = flatText.match(re);
      if (m && m[1]) {
        weeklyLimitUntil = m[1].replace(/\\s+/g, ' ').trim().slice(0, 24);
        break;
      }
    }

    // Fallback: relative countdown ("resets in 4 days", "in 3d 12h", "5 hari lagi")
    if (!weeklyLimitUntil) {
      const rel = flatText.match(/(?:resets?\\s+in|reset\\s+in|in)\\s+(\\d{1,2})\\s*(?:days?|d\\b|hari)/i);
      if (rel && rel[1]) {
        const days = parseInt(rel[1], 10);
        if (!Number.isNaN(days) && days >= 0 && days <= 31) {
          const d = new Date(Date.now() + days * 86400000);
          const yyyy = d.getFullYear();
          const mm = String(d.getMonth() + 1).padStart(2, '0');
          const dd = String(d.getDate()).padStart(2, '0');
          weeklyLimitUntil = yyyy + '-' + mm + '-' + dd;
        }
      }
    }

    return { isBusy, tokenText, limitStatus, limitText, weeklyUsedPercent, weeklyLimitUntil };
  } catch (e) {
    return null;
  }
})()
`;

async function scanWebviewStatus(accountId) {
  const slot = slots.get(accountId);
  const acc = getAccountById(accountId);
  if (!slot?.webview || !acc) return;

  try {
    const result = await slot.webview.executeJavaScript(WEBVIEW_SCAN_SCRIPT, false);
    if (!result) return;

    let changed = false;
    if (slot.isBusy !== Boolean(result.isBusy)) {
      slot.isBusy = Boolean(result.isBusy);
      changed = true;
    }

    if (result.tokenText && result.tokenText !== acc.tokenText) {
      acc.tokenText = result.tokenText;
      changed = true;
      scheduleSaveConfig();
    }

    if (result.limitStatus && result.limitStatus !== acc.limitStatus) {
      acc.limitStatus = result.limitStatus;
      if (result.limitText) acc.limitText = result.limitText;
      changed = true;
      scheduleSaveConfig();
    }

    if (
      typeof result.weeklyUsedPercent === 'number' &&
      result.weeklyUsedPercent !== acc.weeklyUsedPercent
    ) {
      acc.weeklyUsedPercent = result.weeklyUsedPercent;
      if (result.weeklyUsedPercent >= 100) acc.limitStatus = 'limit';
      else if (result.weeklyUsedPercent >= 80 && acc.limitStatus !== 'limit') acc.limitStatus = 'low';
      changed = true;
      scheduleSaveConfig();
    }

    if (result.weeklyLimitUntil && result.weeklyLimitUntil !== acc.weeklyLimitUntil) {
      acc.weeklyLimitUntil = result.weeklyLimitUntil;
      changed = true;
      scheduleSaveConfig();
    }

    if (changed) {
      updateSlotBadgesUI(accountId);
      renderSidebarList();
      updatePerfSummaryCounts();
    }
  } catch {
    // ignore transient webview errors
  }
}

function scanVisibleActiveWebviews() {
  const visibleIds = new Set(getVisibleAccountIds());
  visibleIds.forEach((id) => {
    const slot = slots.get(id);
    if (slot?.webview && slot.state === 'loaded') {
      scanWebviewStatus(id);
    }
  });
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

  const busyBtn = document.createElement('button');
  busyBtn.className = 'slot-btn';
  busyBtn.title = 'Kunci status "Sedang Proses" agar tidak ditidurkan otomatis';
  busyBtn.textContent = '⚡';
  busyBtn.addEventListener('click', () => toggleManualBusy(account.id));

  const sleepBtn = document.createElement('button');
  sleepBtn.className = 'slot-btn';
  sleepBtn.title = 'Tidurkan tab ini untuk hemat RAM (tanpa logout)';
  sleepBtn.textContent = '💤';
  sleepBtn.addEventListener('click', () => {
    if (!sleepSlotWebview(account.id)) {
      showToast('Tab ini sudah dalam keadaan tidur.');
    }
  });

  const maxBtn = document.createElement('button');
  maxBtn.className = 'slot-btn';
  maxBtn.title = 'Fokus penuh';
  maxBtn.textContent = '⤢';
  maxBtn.addEventListener('click', () => {
    selectActiveAccount(account.id, true);
    config.layoutMode = 'tabs';
    window.vicMuse.saveConfig(config);
    renderLayout();
  });

  const clearCacheBtn = document.createElement('button');
  clearCacheBtn.className = 'slot-btn';
  clearCacheBtn.title = `Clear Cache ${account.name} (hemat RAM, tanpa logout)`;
  clearCacheBtn.textContent = '🧹';
  clearCacheBtn.addEventListener('click', async () => {
    const acc = getAccountById(account.id);
    await window.vicMuse.clearCache([account.id]);
    const s = slots.get(account.id);
    if (s?.webview) s.webview.reload();
    showToast(`🧹 Cache ${acc?.name || 'akun'} dibersihkan (tetap login).`);
    refreshPerformance();
  });

  const clearBtn = document.createElement('button');
  clearBtn.className = 'slot-btn danger';
  clearBtn.title = `Clear Cache & Cookies ${account.name} (Logout & Reset Sesi)`;
  clearBtn.textContent = '🍪';
  clearBtn.addEventListener('click', async () => {
    const acc = getAccountById(account.id);
    const ok = window.confirm(
      `Clear Cache & Cookies untuk ${acc?.name || 'akun ini'}?\n(Sesi login akun ini akan di-logout & dibersihkan total.)`
    );
    if (!ok) return;
    await window.vicMuse.clearSession(account.id);
    const s = slots.get(account.id);
    if (s?.webview && acc) {
      s.webview.loadURL(getAccountStartUrl(acc));
    }
    showToast(`🍪 Cache & Cookies ${acc?.name || 'akun'} berhasil dibersihkan.`);
  });

  toolbar.append(
    badge,
    title,
    backBtn,
    reloadBtn,
    homeBtn,
    urlInput,
    busyBtn,
    sleepBtn,
    clearCacheBtn,
    clearBtn,
    maxBtn
  );

  const body = document.createElement('div');
  body.className = 'slot-body';

  const placeholder = document.createElement('div');
  placeholder.className = 'slot-placeholder';
  placeholder.innerHTML = `
    <div class="brand-logo" style="background:${account.color}; width:42px; height:42px; font-size:15px;">${displayIndex}</div>
    <strong class="placeholder-name">${account.name}</strong>
    <p>Status: <strong>💤 Tidur (0 MB RAM)</strong> · Login tersimpan aman di <code>persist:vic-muse-${account.id}</code>.</p>
  `;

  const loadNowBtn = document.createElement('button');
  loadNowBtn.className = 'btn-primary';
  loadNowBtn.textContent = `▶ Buka ${account.name}`;
  loadNowBtn.addEventListener('click', () => {
    const acc = getAccountById(account.id);
    if (isAccountLimitLocked(acc)) {
      if (!promptLockedAccountWarning(acc)) return;
      loadSlotWebview(account.id, false, true);
      return;
    }
    loadSlotWebview(account.id);
  });
  placeholder.appendChild(loadNowBtn);

  slotEl.addEventListener('mousedown', () => {
    if (activeAccountId !== account.id) {
      selectActiveAccount(account.id, true);
      renderSidebarList();
    }
  });

  body.appendChild(placeholder);
  slotEl.append(toolbar, body);
  el.workspace.appendChild(slotEl);

  slots.set(account.id, {
    id: account.id,
    slotEl,
    badgeEl: badge,
    titleEl: title,
    busyBtn,
    placeholderNameEl: placeholder.querySelector('.placeholder-name'),
    loadNowBtn,
    urlInput,
    body,
    placeholder,
    webview: null,
    state: 'idle',
    isBusy: false,
    lastUsedAt: 0,
  });

  updateSlotBadgesUI(account.id);
}

function toggleManualBusy(accountId) {
  const acc = getAccountById(accountId);
  if (!acc) return;
  acc.manualBusy = !acc.manualBusy;
  scheduleSaveConfig();
  updateSlotBadgesUI(accountId);
  renderSidebarList();
  updatePerfSummaryCounts();
  showToast(
    acc.manualBusy
      ? `${acc.name} dikunci sebagai ⚡ Sedang Proses (aman dari Auto-Tidur).`
      : `Kunci proses ${acc.name} dilepas.`
  );
}

function syncSlotsWithAccounts() {
  const validIds = new Set(config.accounts.map((a) => a.id));

  for (const [id, slot] of slots.entries()) {
    if (!validIds.has(id)) {
      if (slot.webview) slot.webview.remove();
      slot.slotEl.remove();
      slots.delete(id);
    }
  }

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
      if (slot.loadNowBtn) slot.loadNowBtn.textContent = `▶ Buka ${account.name}`;
      updateSlotBadgesUI(account.id);
    }
  });

  updatePoolHeader();
  renderCategorySelect();
}

// --- Category CRUD ---
async function handleAddCategory() {
  const defaultName = `Kategori ${config.categories.length + 1}`;
  const name = window.prompt('Nama kategori baru (maksimal 10 akun per kategori):', defaultName);
  if (!name || !name.trim()) return;

  const newCat = {
    id: `cat-${config.nextCategoryId++}`,
    name: name.trim(),
  };
  config.categories.push(newCat);
  config.activeCategoryId = newCat.id;
  await window.vicMuse.saveConfig(config);
  renderCategorySelect();
  renderLayout();
  showToast(`Kategori "${newCat.name}" ditambahkan.`);
}

async function handleRenameCategory() {
  if (config.activeCategoryId === 'all') return;
  const cat = getCategoryById(config.activeCategoryId);
  if (!cat) return;
  const nextName = window.prompt('Ganti nama kategori:', cat.name);
  if (!nextName || !nextName.trim()) return;

  cat.name = nextName.trim();
  await window.vicMuse.saveConfig(config);
  renderCategorySelect();
  renderSidebarList();
  showToast(`Kategori diubah menjadi "${cat.name}".`);
}

async function handleDeleteCategory() {
  if (config.activeCategoryId === 'all' || config.categories.length <= 1) return;
  const cat = getCategoryById(config.activeCategoryId);
  if (!cat) return;

  const accsInCat = getAccountsInCategory(cat.id);
  if (accsInCat.length > 0 && accsInCat.length === config.accounts.length) {
    showToast('Tidak bisa menghapus satu-satunya kategori yang berisi semua akun.');
    return;
  }

  const msg =
    accsInCat.length > 0
      ? `Hapus kategori "${cat.name}" beserta ${accsInCat.length} akun di dalamnya?`
      : `Hapus kategori kosong "${cat.name}"?`;
  if (!window.confirm(msg)) return;

  for (const acc of accsInCat) {
    await window.vicMuse.clearSession(acc.id);
    selectedAccountIds.delete(acc.id);
  }

  config.accounts = config.accounts.filter((a) => a.categoryId !== cat.id);
  config.categories = config.categories.filter((c) => c.id !== cat.id);
  config.activeCategoryId = config.categories[0]?.id || 'all';

  if (!getAccountById(activeAccountId) && config.accounts.length > 0) {
    activeAccountId = config.accounts[0].id;
  }

  await window.vicMuse.saveConfig(config);
  syncSlotsWithAccounts();
  renderLayout();
  showToast(`Kategori "${cat.name}" dihapus.`);
}

// --- Add Single & Bulk Accounts (Auto-split Max 10 per Category) ---
async function addAccountsBulkItems(items, preferredCatId, focusLast = true) {
  let lastAdded = null;
  const touchedCats = new Set();

  for (const item of items) {
    const id = config.nextAccountId++;
    const idx = config.accounts.length;
    const catId = findOrCreateCategoryWithSlot(preferredCatId);
    touchedCats.add(catId);

    const acc = {
      id,
      name: (item.name || '').trim() || `Akun ${idx + 1}`,
      color: ACCOUNT_COLORS[idx % ACCOUNT_COLORS.length],
      categoryId: catId,
      customUrl: (item.customUrl || '').trim(),
      tokenText: (item.tokenText || '').trim(),
      limitText: (item.limitText || '').trim(),
      limitStatus: item.limitStatus || 'unknown',
      weeklyUsedPercent:
        item.weeklyUsedPercent === null || item.weeklyUsedPercent === undefined || item.weeklyUsedPercent === ''
          ? null
          : Math.max(0, Math.min(100, Number(item.weeklyUsedPercent) || 0)),
      weeklyLimitUntil: (item.weeklyLimitUntil || '').trim(),
      manualBusy: false,
      lastActiveAt: null,
    };
    config.accounts.push(acc);
    await window.vicMuse.configureSession(id);
    lastAdded = acc;
  }

  await window.vicMuse.saveConfig(config);
  syncSlotsWithAccounts();

  if (focusLast && lastAdded) {
    if (config.activeCategoryId !== 'all') {
      config.activeCategoryId = lastAdded.categoryId;
    }
    activeAccountId = lastAdded.id;
  }

  renderLayout();
  updatePerfSummaryCounts();
  showToast(
    `+${items.length} akun ditambahkan ke ${touchedCats.size} kategori (Total: ${config.accounts.length} akun).`,
    3500
  );
}

// --- Bulk Add Modal ---
function setBulkAddMode(mode) {
  bulkAddMode = mode;
  el.bulkTabGenerate.classList.toggle('active', mode === 'generate');
  el.bulkTabPaste.classList.toggle('active', mode === 'paste');
  el.bulkGeneratePane.classList.toggle('hidden', mode !== 'generate');
  el.bulkPastePane.classList.toggle('hidden', mode !== 'paste');
}

function openBulkAddModal() {
  populateCategoryDropdown(
    el.bulkAddTargetCat,
    false,
    config.activeCategoryId === 'all' ? config.categories[0]?.id : config.activeCategoryId
  );
  setBulkAddMode('generate');
  el.bulkAddModal.classList.remove('hidden');
}

function closeBulkAddModal() {
  el.bulkAddModal.classList.add('hidden');
}

async function handleConfirmBulkAdd() {
  const targetCatId = el.bulkAddTargetCat.value;

  if (bulkAddMode === 'generate') {
    const count = Math.max(1, Math.min(200, parseInt(el.bulkAddCount.value, 10) || 1));
    const prefix = (el.bulkAddPrefix.value || 'Akun').trim();
    const tokenText = (el.bulkAddToken.value || '').trim();
    const weeklyLimitUntil = (el.bulkAddWeeklyUntil.value || '').trim();
    const weeklyUsedRaw = el.bulkAddWeeklyUsed.value.trim();
    const weeklyUsedPercent = weeklyUsedRaw === '' ? null : Math.max(0, Math.min(100, Number(weeklyUsedRaw) || 0));
    const startNum = config.accounts.length + 1;

    const items = Array.from({ length: count }, (_, i) => ({
      name: `${prefix} ${startNum + i}`,
      tokenText,
      weeklyLimitUntil,
      weeklyUsedPercent,
    }));
    closeBulkAddModal();
    await addAccountsBulkItems(items, targetCatId, count === 1);
  } else {
    const lines = (el.bulkPasteText.value || '')
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) {
      showToast('Masukkan minimal 1 baris nama akun.');
      return;
    }
    const items = lines.map((line) => {
      const parts = line.split('|').map((p) => p.trim());
      return {
        name: parts[0] || '',
        tokenText: parts[1] || '',
        customUrl: parts[2] || '',
      };
    });
    el.bulkPasteText.value = '';
    closeBulkAddModal();
    await addAccountsBulkItems(items, targetCatId, false);
  }
}

// --- Bulk Edit Modal ---
function openBulkEditModal() {
  if (selectedAccountIds.size === 0) return;
  el.bulkEditTitle.textContent = `Bulk Edit (${selectedAccountIds.size} Akun Terpilih)`;
  el.bulkEditRenamePrefix.value = '';
  el.bulkEditToken.value = '';
  el.bulkEditLimitStatus.value = '';
  el.bulkEditWeeklyUsed.value = '';
  el.bulkEditWeeklyUntil.value = '';
  el.bulkEditLimitText.value = '';
  el.bulkEditUrl.value = '';
  populateCategoryDropdown(el.bulkEditCategory, true);
  el.bulkEditModal.classList.remove('hidden');
}

function closeBulkEditModal() {
  el.bulkEditModal.classList.add('hidden');
}

async function handleConfirmBulkEdit() {
  const ids = [...selectedAccountIds];
  if (ids.length === 0) return;

  const renamePrefix = el.bulkEditRenamePrefix.value.trim();
  const targetCatId = el.bulkEditCategory.value;
  const tokenVal = el.bulkEditToken.value.trim();
  const limitStatusVal = el.bulkEditLimitStatus.value;
  const weeklyUsedRaw = el.bulkEditWeeklyUsed.value.trim();
  const weeklyUntilVal = el.bulkEditWeeklyUntil.value.trim();
  const limitTextVal = el.bulkEditLimitText.value.trim();
  const urlVal = el.bulkEditUrl.value.trim();

  let movedOverflows = 0;

  ids.forEach((id, idx) => {
    const acc = getAccountById(id);
    if (!acc) return;

    if (renamePrefix) {
      acc.name = `${renamePrefix} ${idx + 1}`;
    }
    if (tokenVal) {
      acc.tokenText = tokenVal;
    }
    if (limitStatusVal) {
      acc.limitStatus = limitStatusVal;
    }
    if (weeklyUsedRaw !== '') {
      const pct = Math.max(0, Math.min(100, Number(weeklyUsedRaw) || 0));
      acc.weeklyUsedPercent = pct;
      if (!limitStatusVal) {
        if (pct >= 100) acc.limitStatus = 'limit';
        else if (pct >= 80) acc.limitStatus = 'low';
        else acc.limitStatus = 'ok';
      }
    }
    if (weeklyUntilVal) {
      acc.weeklyLimitUntil = weeklyUntilVal;
    }
    if (limitTextVal) {
      acc.limitText = limitTextVal;
    }
    if (urlVal) {
      acc.customUrl = urlVal.toUpperCase() === 'DEFAULT' ? '' : normalizeUrl(urlVal);
    }
    if (targetCatId && acc.categoryId !== targetCatId) {
      if (getCategoryCount(targetCatId) < MAX_ACCOUNTS_PER_CATEGORY) {
        acc.categoryId = targetCatId;
      } else {
        acc.categoryId = findOrCreateCategoryWithSlot(targetCatId);
        movedOverflows++;
      }
    }
  });

  await window.vicMuse.saveConfig(config);
  closeBulkEditModal();
  syncSlotsWithAccounts();
  renderLayout();

  const extra =
    movedOverflows > 0
      ? ` (${movedOverflows} akun otomatis masuk kategori baru karena batas 10/kategori)`
      : '';
  showToast(`${ids.length} akun berhasil di-update massal${extra}.`, 3500);
}

// --- Bulk Delete & Bulk Sleep ---
async function handleBulkDelete() {
  const ids = [...selectedAccountIds];
  if (ids.length === 0) return;

  if (ids.length >= config.accounts.length) {
    showToast('Minimal harus menyisakan 1 akun di aplikasi.');
    return;
  }

  const ok = window.confirm(
    `Yakin ingin menghapus ${ids.length} akun terpilih beserta sesi loginnya?`
  );
  if (!ok) return;

  for (const id of ids) {
    await window.vicMuse.clearSession(id);
    selectedAccountIds.delete(id);
  }

  const delSet = new Set(ids);
  config.accounts = config.accounts.filter((a) => !delSet.has(a.id));

  if (!getAccountById(activeAccountId) && config.accounts.length > 0) {
    activeAccountId = config.accounts[0].id;
  }

  await window.vicMuse.saveConfig(config);
  syncSlotsWithAccounts();
  renderLayout();
  updatePerfSummaryCounts();
  showToast(`${ids.length} akun berhasil dihapus massal.`);
}

async function handleBulkClearCache() {
  const ids = [...selectedAccountIds];
  if (ids.length === 0) return;
  const res = await window.vicMuse.clearCache(ids);
  if (res?.ok) {
    showToast(`🧹 Cache ${res.count} akun terpilih dibersihkan (login tetap aman).`);
    refreshPerformance();
  }
}

async function handleClearAllCache() {
  const ids = config.accounts.map((a) => a.id);
  const res = await window.vicMuse.clearCache(ids);
  if (res?.ok) {
    showToast(`🧹 Cache seluruh ${res.count} akun berhasil dibersihkan (tanpa logout).`);
    refreshPerformance();
  }
}

function handleBulkSleep() {
  const ids = [...selectedAccountIds];
  let slept = 0;
  for (const id of ids) {
    if (sleepSlotWebview(id, true)) slept++;
  }
  updatePerfSummaryCounts();
  refreshPerformance();
  showToast(slept > 0 ? `${slept} akun terpilih ditidurkan (RAM bebas).` : 'Akun terpilih sudah dalam keadaan tidur.');
}

// --- Sidebar Account List (Scoped by Active Category) ---
function renderSidebarList() {
  if (sidebarRenderRaf) return;
  sidebarRenderRaf = requestAnimationFrame(() => {
    sidebarRenderRaf = null;
    renderSidebarListNow();
  });
}

function renderSidebarListNow() {
  const scoped = getScopedAccounts();

  let cAvailable = 0;
  let cToken = 0;
  let cActive = 0;
  let cBusy = 0;
  let cSleeping = 0;
  let cLimit = 0;

  scoped.forEach((acc) => {
    const slot = slots.get(acc.id);
    const loaded = Boolean(slot?.webview);
    const busy = isAccountBusy(acc.id);
    const locked = isAccountLimitLocked(acc);
    const tokenNum = parseTokenAmount(acc.tokenText);
    if (loaded) cActive++;
    else cSleeping++;
    if (busy) cBusy++;
    if (locked) cLimit++;
    else cAvailable++;
    if (tokenNum !== null && tokenNum > 0) cToken++;
  });

  el.cntAll.textContent = String(scoped.length);
  el.cntAvailable.textContent = String(cAvailable);
  el.cntToken.textContent = String(cToken);
  el.cntActive.textContent = String(cActive);
  el.cntBusy.textContent = String(cBusy);
  el.cntSleeping.textContent = String(cSleeping);
  el.cntLimit.textContent = String(cLimit);

  const filtered = getFilteredSidebarAccounts();
  const visibleIds = new Set(getVisibleAccountIds());
  const showCatTag = config.activeCategoryId === 'all';

  el.accountList.innerHTML = '';
  const frag = document.createDocumentFragment();

  filtered.forEach((acc) => {
    const globalIdx = config.accounts.findIndex((a) => a.id === acc.id) + 1;
    const slot = slots.get(acc.id);
    const loaded = Boolean(slot?.webview);
    const busy = isAccountBusy(acc.id);
    const checked = selectedAccountIds.has(acc.id);

    const locked = isAccountLimitLocked(acc);
    const isCurrent = config.layoutMode === 'grid' ? visibleIds.has(acc.id) : acc.id === activeAccountId;

    const card = document.createElement('div');
    card.className = 'acc-card';
    card.dataset.id = String(acc.id);
    if (isCurrent) card.classList.add('is-current');
    if (checked) card.classList.add('is-selected');
    if (busy) card.classList.add('is-busy');
    if (locked) card.classList.add('is-locked');

    const statusClass = locked && !loaded ? 'locked' : !loaded ? 'sleeping' : busy ? 'busy' : 'active';
    const statusLabel = locked && !loaded ? '🔒 Limit 100%' : !loaded ? 'Tidur' : busy ? 'Proses' : 'Aktif';

    const pct = acc.weeklyUsedPercent !== null && acc.weeklyUsedPercent !== undefined ? acc.weeklyUsedPercent : null;
    const pctClass = pct !== null ? (pct >= 95 ? 'critical' : pct >= 75 ? 'warn' : '') : 'muted';
    const pctLabel = pct !== null ? `${pct}%` : '--%';
    const dateLabel = acc.weeklyLimitUntil ? formatShortDate(acc.weeklyLimitUntil) : '--';
    const barWidth = pct !== null ? pct : 0;

    const tokenDisplay = acc.tokenText || 'Menunggu scan';
    const tokenClass = acc.tokenText ? '' : 'muted';
    const catSuffix = showCatTag ? ` · ${getCategoryById(acc.categoryId)?.name || ''}` : '';
    const currentTagHtml = isCurrent ? '<span class="acc-current-tag">DIPAKAI</span>' : '';

    card.innerHTML = `
      <div class="acc-card-top">
        <input type="checkbox" class="acc-select-cb" ${checked ? 'checked' : ''} title="Pilih untuk Bulk Edit/Cache/Hapus" />
        <span class="acc-num-badge">${globalIdx}</span>
        <span class="acc-card-name" title="${acc.name}${catSuffix}">${acc.name}</span>
        ${currentTagHtml}
        <span class="acc-status-pill ${statusClass}">${statusLabel}</span>
      </div>

      <div class="acc-info-grid">
        <div class="acc-info-row">
          <span class="acc-info-label">Token</span>
          <span class="acc-info-val ${tokenClass}">${tokenDisplay}</span>
        </div>
        <div class="acc-info-row">
          <span class="acc-info-label">Weekly</span>
          <span class="acc-info-val ${pctClass}">${pctLabel} · s/d ${dateLabel}</span>
        </div>
        <div class="weekly-track"><div class="weekly-fill ${pctClass === 'muted' ? '' : pctClass}" style="width:${barWidth}%"></div></div>
      </div>

      <div class="acc-card-bottom">
        <span class="acc-info-label" style="font-size:9.5px">${locked ? '🔒 Terkunci (Limit 100%)' : acc.limitStatus === 'low' ? '⚠ Hampir limit' : showCatTag ? (getCategoryById(acc.categoryId)?.name || '') : ''}</span>
        <div class="acc-card-actions">
          <button class="mini-btn btn-toggle-power" title="${loaded ? 'Tidurkan (hemat RAM)' : locked ? 'Akun terkunci (Limit 100%)' : 'Buka akun'}">${loaded ? 'Tidur' : locked ? '🔒' : 'Buka'}</button>
          <button class="mini-btn btn-scan-now" title="Scan ulang Token & Weekly Limit sekarang">🔍</button>
          <button class="mini-btn btn-toggle-busy ${acc.manualBusy ? 'busy-on' : ''}" title="Kunci status Proses (tidak auto-tidur)">⚡</button>
          <button class="mini-btn btn-edit-token" title="Edit Akun / Kategori / Token">✎</button>
        </div>
      </div>
    `;

    const cb = card.querySelector('.acc-select-cb');
    cb.addEventListener('click', (e) => {
      e.stopPropagation();
      if (cb.checked) selectedAccountIds.add(acc.id);
      else selectedAccountIds.delete(acc.id);
      card.classList.toggle('is-selected', cb.checked);
      updateBulkBarUI();
    });

    card.addEventListener('click', (e) => {
      if (e.target.closest('.mini-btn') || e.target.closest('.acc-select-cb')) return;
      if (locked && !loaded) {
        if (!promptLockedAccountWarning(acc)) return;
        selectActiveAccount(acc.id, true);
        if (config.layoutMode === 'grid') {
          const idxInScope = scoped.findIndex((a) => a.id === acc.id);
          if (idxInScope >= 0) gridPage = Math.floor(idxInScope / getGridPageSize());
        }
        renderLayout();
        loadSlotWebview(acc.id, false, true);
        return;
      }
      selectActiveAccount(acc.id, true);
      if (config.layoutMode === 'grid') {
        const idxInScope = scoped.findIndex((a) => a.id === acc.id);
        if (idxInScope >= 0) gridPage = Math.floor(idxInScope / getGridPageSize());
      }
      renderLayout();
    });

    card.querySelector('.btn-toggle-power').addEventListener('click', (e) => {
      e.stopPropagation();
      if (loaded) {
        sleepSlotWebview(acc.id);
      } else {
        if (locked && !promptLockedAccountWarning(acc)) return;
        selectActiveAccount(acc.id, true);
        if (config.layoutMode === 'grid') {
          const idxInScope = scoped.findIndex((a) => a.id === acc.id);
          if (idxInScope >= 0) gridPage = Math.floor(idxInScope / getGridPageSize());
        }
        renderLayout();
        loadSlotWebview(acc.id, false, locked);
      }
    });

    card.querySelector('.btn-scan-now').addEventListener('click', async (e) => {
      e.stopPropagation();
      if (!loaded) {
        activeAccountId = acc.id;
        renderLayout();
        loadSlotWebview(acc.id);
        showToast(`Membuka & memindai ${acc.name}...`);
      } else {
        await scanWebviewStatus(acc.id);
        showToast(`Scan selesai untuk ${acc.name}.`);
      }
    });

    card.querySelector('.btn-toggle-busy').addEventListener('click', (e) => {
      e.stopPropagation();
      toggleManualBusy(acc.id);
    });

    card.querySelector('.btn-edit-token').addEventListener('click', (e) => {
      e.stopPropagation();
      openTokenModal(acc.id);
    });

    frag.appendChild(card);
  });

  el.accountList.appendChild(frag);
  updateBulkBarUI();

  if (pendingScrollToActive) {
    pendingScrollToActive = false;
    const targetId =
      config.layoutMode === 'grid' ? (getVisibleAccountIds()[0] ?? activeAccountId) : activeAccountId;
    const activeCard = el.accountList.querySelector(`.acc-card[data-id="${targetId}"]`);
    if (activeCard) {
      activeCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }
}

function renderLayout() {
  el.accountSidebar.classList.toggle('collapsed', !config.sidebarOpen);

  document.querySelectorAll('.btn-seg[data-mode]').forEach((b) => {
    const mode = b.dataset.mode;
    const preset = b.dataset.preset;
    const isActive =
      mode === config.layoutMode && (mode === 'tabs' || preset === config.gridPreset);
    b.classList.toggle('active', isActive);
  });

  el.workspace.className = 'workspace';
  const scoped = getScopedAccounts();

  if (config.layoutMode === 'tabs') {
    el.workspace.classList.add('mode-tabs');
    el.gridPager.classList.add('hidden');
  } else {
    el.workspace.classList.add(`mode-grid-${config.gridPreset}`);
    const pageSize = getGridPageSize();
    if (scoped.length > pageSize) {
      el.gridPager.classList.remove('hidden');
      const start = gridPage * pageSize + 1;
      const end = Math.min(scoped.length, start + pageSize - 1);
      el.gridPageLabel.textContent = `${start}–${end} / ${scoped.length}`;
    } else {
      el.gridPager.classList.add('hidden');
    }
  }

  const visibleIds = new Set(getVisibleAccountIds());
  slots.forEach((slot, id) => {
    const isVisible = visibleIds.has(id);
    slot.slotEl.classList.toggle('is-visible', isVisible);
    if (slot.webview) {
      try {
        slot.webview.setAudioMuted(!isVisible);
      } catch {
        // ignore if webview not yet ready
      }
    }
    if (isVisible && !isVpnBlocked()) {
      const acc = getAccountById(id);
      if (!isAccountLimitLocked(acc)) {
        loadSlotWebview(id);
      }
    }
  });

  updatePoolHeader();
  renderCategorySelect();
  renderSidebarList();
}

// --- Real-Time Device Performance Monitor ---
function formatMemory(mb) {
  if (mb >= 1024) return `${(mb / 1024).toFixed(2)} GB`;
  return `${mb} MB`;
}

function updatePerfSummaryCounts() {
  const activeCount = getActiveLoadedCount();
  const totalCount = config ? config.accounts.length : 0;
  const busyCount = config ? getBusyCount() : 0;
  el.perfActiveTabsVal.textContent = `${activeCount} / ${totalCount}`;
  el.perfBusyTabsVal.textContent = `${busyCount}`;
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
    const busyCount = getBusyCount();

    el.perfWidget.className = `perf-widget health-${perf.health}`;
    el.perfPrimaryText.textContent = `CPU ${perf.cpuPercent}% · RAM ${perf.ramPercent}%`;
    el.perfMetaText.textContent = `App ${formatMemory(perf.appMemMB)} · Aktif ${activeCount}/${totalCount}`;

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
    el.perfBusyTabsVal.textContent = `${busyCount}`;
    el.perfEstLimitVal.textContent = `~${perf.estimatedMaxActiveTabs} akun`;

    el.perfAdviceBox.className = `perf-advice health-${perf.health}`;
    el.perfAdviceBox.textContent = perf.advice;
  } catch {
    // ignore transient errors
  }
}

function sleepIdleTabs() {
  const visible = new Set(getVisibleAccountIds());
  let slept = 0;
  let skippedBusy = 0;

  slots.forEach((slot, id) => {
    if (!slot.webview) return;
    if (visible.has(id)) return;
    if (isAccountBusy(id)) {
      skippedBusy++;
      return;
    }
    if (sleepSlotWebview(id, true)) slept++;
  });

  updatePerfSummaryCounts();
  refreshPerformance();

  if (slept > 0) {
    const busyNote = skippedBusy > 0 ? ` (${skippedBusy} akun sedang proses dibiarkan aktif)` : '';
    showToast(`${slept} tab idle ditidurkan untuk hemat RAM${busyNote}.`, 3500);
  } else if (skippedBusy > 0) {
    showToast(`${skippedBusy} tab lainnya sedang PROSES sehingga tidak ditidurkan.`);
  } else {
    showToast('Tidak ada tab idle yang sedang memakai RAM.');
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

// --- Auto-Update (GitHub Releases) ---
function handleUpdateStatusEvent(payload) {
  if (!payload) return;
  if (payload.state === 'available') {
    lastUpdateInfo = { ...(lastUpdateInfo || {}), ...payload, hasUpdate: true };
    const notesPart = payload.notes ? ` — ${payload.notes}` : '';
    el.updateBannerMsg.innerHTML = `<strong>🚀 Update v${payload.latestVersion} Tersedia di GitHub</strong> (saat ini v${payload.currentVersion})${notesPart}`;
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
      el.updateBannerMsg.innerHTML = `<strong>✅ Update v${payload.latestVersion} Siap Dipasang!</strong> Klik untuk restart &amp; install otomatis.`;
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
    if (manual) showToast(res.error || 'Gagal mengecek update dari GitHub.');
    return;
  }
  if (res.hasUpdate) {
    handleUpdateStatusEvent({ state: 'available', ...res });
    if (manual) showToast(`Update baru v${res.latestVersion} tersedia di GitHub!`);
  } else if (manual) {
    showToast(`VIC MUSE sudah versi terbaru (v${res.currentVersion}).`);
  }
}

// --- Quick Single Edit Modal ---
function openTokenModal(accountId) {
  const acc = getAccountById(accountId);
  if (!acc) return;
  editingTokenAccountId = accountId;
  el.tokenModalTitle.textContent = `Edit Akun — ${acc.name}`;
  el.tokenAccountNameInput.value = acc.name || '';
  populateCategoryDropdown(el.tokenCategorySelect, false, acc.categoryId);
  el.tokenValueInput.value = acc.tokenText || '';
  el.weeklyUsedInput.value =
    acc.weeklyUsedPercent !== null && acc.weeklyUsedPercent !== undefined ? String(acc.weeklyUsedPercent) : '';
  el.weeklyUntilInput.value = /^\d{4}-\d{2}-\d{2}$/.test(acc.weeklyLimitUntil || '') ? acc.weeklyLimitUntil : '';
  el.limitValueInput.value = acc.limitText || '';
  el.limitStatusSelect.value = acc.limitStatus || 'unknown';
  el.tokenModal.classList.remove('hidden');
}

function closeTokenModal() {
  editingTokenAccountId = null;
  el.tokenModal.classList.add('hidden');
}

async function saveTokenModal() {
  const acc = getAccountById(editingTokenAccountId);
  if (!acc) return;
  acc.name = el.tokenAccountNameInput.value.trim() || acc.name;
  acc.tokenText = el.tokenValueInput.value.trim();
  const weeklyUsedRaw = el.weeklyUsedInput.value.trim();
  acc.weeklyUsedPercent = weeklyUsedRaw === '' ? null : Math.max(0, Math.min(100, Number(weeklyUsedRaw) || 0));
  if (el.weeklyUntilInput.value.trim()) {
    acc.weeklyLimitUntil = el.weeklyUntilInput.value.trim();
  }
  acc.limitText = el.limitValueInput.value.trim();
  acc.limitStatus = el.limitStatusSelect.value;
  if (acc.weeklyUsedPercent !== null && acc.limitStatus === 'unknown') {
    if (acc.weeklyUsedPercent >= 100) acc.limitStatus = 'limit';
    else if (acc.weeklyUsedPercent >= 80) acc.limitStatus = 'low';
    else acc.limitStatus = 'ok';
  }

  const chosenCat = el.tokenCategorySelect.value;
  if (chosenCat && chosenCat !== acc.categoryId) {
    if (getCategoryCount(chosenCat) >= MAX_ACCOUNTS_PER_CATEGORY) {
      showToast('Kategori tujuan sudah penuh (10/10 akun). Pilih kategori lain atau buat kategori baru.', 3500);
      return;
    }
    acc.categoryId = chosenCat;
  }

  await window.vicMuse.saveConfig(config);
  syncSlotsWithAccounts();
  renderLayout();
  closeTokenModal();
  showToast(`Info ${acc.name} disimpan.`);
}

// --- Settings Modal ---
function openSettingsModal() {
  el.targetUrlInput.value = config.targetUrl || 'https://muse.ai';
  el.appVersionDisplay.textContent = `v${appInfo.version || '1.2.0'} • Sumber update: GitHub Releases (agvic4evergmail/vic-muse)`;
  el.vpnGuardToggle.checked = Boolean(config.vpnGuard);
  el.autoSleepToggle.checked = Boolean(config.autoSleepEnabled);
  el.liteModeToggle.checked = config.liteMode !== false;
  el.homeIpDisplay.textContent = config.homeIp
    ? `IP Asli tersimpan: ${config.homeIp}`
    : 'Belum disetel (setel saat HMA VPN mati agar deteksi 100% akurat)';
  el.settingsModal.classList.remove('hidden');
}

function closeSettingsModal() {
  el.settingsModal.classList.add('hidden');
}

async function saveSettingsFromModal() {
  config.targetUrl = normalizeUrl(el.targetUrlInput.value);
  config.vpnGuard = el.vpnGuardToggle.checked;
  config.autoSleepEnabled = el.autoSleepToggle.checked;
  config.liteMode = el.liteModeToggle.checked;

  await window.vicMuse.saveConfig(config);
  closeSettingsModal();
  updateVpnGuardBanner();
  renderLayout();
  showToast('Pengaturan berhasil disimpan.');
}

let isAutoScanningCategory = false;

async function autoScanActiveCategory() {
  if (isAutoScanningCategory) return;
  if (isVpnBlocked()) {
    showToast('VPN Guard aktif: nyalakan HMA VPN dulu sebelum Auto-Scan.');
    return;
  }

  const targets = getScopedAccounts();
  if (targets.length === 0) return;

  isAutoScanningCategory = true;
  el.autoScanCatBtn.disabled = true;
  const visibleBefore = new Set(getVisibleAccountIds());
  let scanned = 0;

  try {
    showToast(`Auto-Scan berjalan untuk ${targets.length} akun (2 akun per gelombang agar tetap ringan)...`, 4000);
    const batchSize = 2;
    for (let i = 0; i < targets.length; i += batchSize) {
      const batch = targets.slice(i, i + batchSize);
      el.autoScanCatBtn.textContent = `🔄 ${Math.min(i + batchSize, targets.length)}/${targets.length}`;

      const wasLoaded = new Map();
      batch.forEach((acc) => {
        const s = slots.get(acc.id);
        wasLoaded.set(acc.id, Boolean(s?.webview));
        if (!s?.webview) {
          loadSlotWebview(acc.id);
        }
      });

      // Wait for pages to render & hydrate token/weekly limit info
      await new Promise((r) => setTimeout(r, 5500));

      for (const acc of batch) {
        await scanWebviewStatus(acc.id);
        scanned++;
        if (!wasLoaded.get(acc.id) && !visibleBefore.has(acc.id) && !isAccountBusy(acc.id)) {
          sleepSlotWebview(acc.id, true);
        }
      }
    }
    showToast(`Auto-Scan selesai! ${scanned} akun sudah dipindai & akun idle ditidurkan kembali.`, 4000);
  } finally {
    isAutoScanningCategory = false;
    el.autoScanCatBtn.disabled = false;
    el.autoScanCatBtn.textContent = '🔄 Auto-Scan';
    renderSidebarList();
  }
}

function bindEvents() {
  // Sidebar toggle & pool controls
  el.toggleSidebarBtn.addEventListener('click', () => {
    config.sidebarOpen = !config.sidebarOpen;
    el.accountSidebar.classList.toggle('collapsed', !config.sidebarOpen);
    scheduleSaveConfig();
  });

  el.poolLimitSelect.addEventListener('change', () => {
    config.maxActiveTabs = Number(el.poolLimitSelect.value);
    window.vicMuse.saveConfig(config);
    updatePoolHeader();
    showToast(
      config.maxActiveTabs > 0
        ? `Batas Pool Aktif disetel ke maksimal ${config.maxActiveTabs} akun bersamaan.`
        : 'Batas Pool Aktif dimatikan (Tanpa Batas).'
    );
  });

  el.autoSleepCheckbox.addEventListener('change', () => {
    config.autoSleepEnabled = el.autoSleepCheckbox.checked;
    window.vicMuse.saveConfig(config);
    showToast(
      config.autoSleepEnabled
        ? 'Auto-Tidur aktif: tab idle terlama otomatis ditidurkan agar laptop ringan.'
        : 'Auto-Tidur dimatikan.'
    );
  });

  // Category controls
  el.categorySelect.addEventListener('change', () => {
    config.activeCategoryId = el.categorySelect.value;
    gridPage = 0;
    const scoped = getScopedAccounts();
    if (scoped.length > 0 && !scoped.some((a) => a.id === activeAccountId)) {
      activeAccountId = scoped[0].id;
    }
    scheduleSaveConfig();
    renderLayout();
  });

  el.addCategoryBtn.addEventListener('click', handleAddCategory);
  el.renameCategoryBtn.addEventListener('click', handleRenameCategory);
  el.deleteCategoryBtn.addEventListener('click', handleDeleteCategory);

  // Search, Sort & Filter
  el.accountSearchInput.addEventListener('input', () => {
    sidebarSearch = el.accountSearchInput.value;
    renderSidebarList();
  });

  el.accountSortSelect.addEventListener('change', () => {
    sidebarSort = el.accountSortSelect.value;
    renderSidebarList();
  });

  el.sidebarFilters.querySelectorAll('.filter-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      sidebarFilter = chip.dataset.filter;
      el.sidebarFilters.querySelectorAll('.filter-chip').forEach((c) => c.classList.remove('active'));
      chip.classList.add('active');
      renderSidebarList();
    });
  });

  // Bulk selection & actions
  el.selectAllCheckbox.addEventListener('change', () => {
    const filtered = getFilteredSidebarAccounts();
    if (el.selectAllCheckbox.checked) {
      filtered.forEach((a) => selectedAccountIds.add(a.id));
    } else {
      filtered.forEach((a) => selectedAccountIds.delete(a.id));
    }
    renderSidebarList();
  });

  el.bulkEditBtn.addEventListener('click', openBulkEditModal);
  el.bulkClearCacheBtn.addEventListener('click', handleBulkClearCache);
  el.bulkSleepBtn.addEventListener('click', handleBulkSleep);
  el.bulkDeleteBtn.addEventListener('click', handleBulkDelete);

  el.autoScanCatBtn.addEventListener('click', autoScanActiveCategory);
  el.sidebarAdd1Btn.addEventListener('click', () => {
    const pref = config.activeCategoryId === 'all' ? config.categories[0]?.id : config.activeCategoryId;
    addAccountsBulkItems([{}], pref, true);
  });
  el.openBulkAddBtn.addEventListener('click', openBulkAddModal);

  // Bulk Add Modal events
  el.bulkTabGenerate.addEventListener('click', () => setBulkAddMode('generate'));
  el.bulkTabPaste.addEventListener('click', () => setBulkAddMode('paste'));
  el.closeBulkAddBtn.addEventListener('click', closeBulkAddModal);
  el.cancelBulkAddBtn.addEventListener('click', closeBulkAddModal);
  el.confirmBulkAddBtn.addEventListener('click', handleConfirmBulkAdd);

  // Bulk Edit Modal events
  el.closeBulkEditBtn.addEventListener('click', closeBulkEditModal);
  el.cancelBulkEditBtn.addEventListener('click', closeBulkEditModal);
  el.confirmBulkEditBtn.addEventListener('click', handleConfirmBulkEdit);

  // Layout switcher (Fokus, 2x2, 3x2, 4x2, 5x2) with auto-scroll & active highlight sync
  document.querySelectorAll('.btn-seg[data-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      config.layoutMode = btn.dataset.mode;
      if (btn.dataset.preset) {
        config.gridPreset = btn.dataset.preset;
        const scoped = getScopedAccounts();
        const idx = scoped.findIndex((a) => a.id === activeAccountId);
        gridPage = idx >= 0 ? Math.floor(idx / getGridPageSize()) : 0;
      }
      pendingScrollToActive = true;
      window.vicMuse.saveConfig(config);
      renderLayout();
    });
  });

  el.prevPageBtn.addEventListener('click', () => {
    if (gridPage > 0) {
      gridPage--;
      const visible = getVisibleAccountIds();
      if (visible.length > 0) selectActiveAccount(visible[0], true);
      else pendingScrollToActive = true;
      renderLayout();
    }
  });

  el.nextPageBtn.addEventListener('click', () => {
    const maxPage = Math.ceil(getScopedAccounts().length / getGridPageSize()) - 1;
    if (gridPage < maxPage) {
      gridPage++;
      const visible = getVisibleAccountIds();
      if (visible.length > 0) selectActiveAccount(visible[0], true);
      else pendingScrollToActive = true;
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

  el.clearAllCachePerfBtn.addEventListener('click', handleClearAllCache);
  el.clearAllCacheBtn.addEventListener('click', handleClearAllCache);
  el.sleepInactiveBtn.addEventListener('click', sleepIdleTabs);
  el.sleepAllIdleBtn.addEventListener('click', sleepIdleTabs);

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
    window.vicMuse.openExternal(
      lastUpdateInfo?.downloadPage || 'https://github.com/agvic4evergmail/vic-muse/releases/latest'
    );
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

  // Soft-selling WhatsApp order buttons
  const openWaOrder = () => window.vicMuse.openExternal(WA_ORDER_URL);
  el.waOfferBtn.addEventListener('click', openWaOrder);
  el.settingsWaBtn.addEventListener('click', openWaOrder);

  // Token modal
  el.closeTokenModalBtn.addEventListener('click', closeTokenModal);
  el.cancelTokenModalBtn.addEventListener('click', closeTokenModal);
  el.saveTokenModalBtn.addEventListener('click', saveTokenModal);

  // Settings Modal
  el.settingsBtn.addEventListener('click', openSettingsModal);
  el.closeSettingsBtn.addEventListener('click', closeSettingsModal);
  el.cancelSettingsBtn.addEventListener('click', closeSettingsModal);
  el.saveSettingsBtn.addEventListener('click', saveSettingsFromModal);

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

  // Keyboard shortcuts: Cmd/Ctrl + 1..9 & Cmd/Ctrl + 0 (10 accounts in active category!)
  window.addEventListener('keydown', (e) => {
    if (!(e.metaKey || e.ctrlKey)) return;
    const scoped = getScopedAccounts();
    if (e.key >= '1' && e.key <= '9') {
      const target = scoped[Number(e.key) - 1];
      if (target) {
        e.preventDefault();
        const slot = slots.get(target.id);
        if (isAccountLimitLocked(target) && !slot?.webview) {
          if (!promptLockedAccountWarning(target)) return;
          selectActiveAccount(target.id, true);
          config.layoutMode = 'tabs';
          renderLayout();
          loadSlotWebview(target.id, false, true);
          return;
        }
        selectActiveAccount(target.id, true);
        config.layoutMode = 'tabs';
        renderLayout();
      }
    } else if (e.key === '0') {
      const target = scoped[9];
      if (target) {
        e.preventDefault();
        const slot = slots.get(target.id);
        if (isAccountLimitLocked(target) && !slot?.webview) {
          if (!promptLockedAccountWarning(target)) return;
          selectActiveAccount(target.id, true);
          config.layoutMode = 'tabs';
          renderLayout();
          loadSlotWebview(target.id, false, true);
          return;
        }
        selectActiveAccount(target.id, true);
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

  const scoped = getScopedAccounts();
  if (scoped.length > 0) {
    const firstUnlocked = scoped.find((a) => !isAccountLimitLocked(a)) || scoped[0];
    selectActiveAccount(firstUnlocked.id, true);
  } else if (config.accounts.length > 0) {
    const firstUnlocked = config.accounts.find((a) => !isAccountLimitLocked(a)) || config.accounts[0];
    selectActiveAccount(firstUnlocked.id, true);
  }

  syncSlotsWithAccounts();
  bindEvents();
  await Promise.all([checkVpnStatus(false), refreshPerformance()]);
  renderLayout();

  // Check for app update automatically from GitHub Releases on startup
  checkAppUpdate(false);

  // Lightweight polling intervals (low CPU overhead for 10+ simultaneous tabs)
  setInterval(refreshPerformance, 6000);
  setInterval(scanVisibleActiveWebviews, 8000);
  setInterval(() => checkVpnStatus(true), 45000);
}

init();
