const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('vicMuse', {
  getConfig: () => ipcRenderer.invoke('config:get'),
  saveConfig: (cfg) => ipcRenderer.invoke('config:save', cfg),
  configureSession: (accountId) => ipcRenderer.invoke('session:configure', accountId),
  getPerf: () => ipcRenderer.invoke('perf:get'),
  checkVpn: () => ipcRenderer.invoke('vpn:check'),
  openVpnApp: () => ipcRenderer.invoke('vpn:open-app'),
  setHomeIp: (ip) => ipcRenderer.invoke('vpn:set-home-ip', ip),
  clearSession: (accountId) => ipcRenderer.invoke('session:clear', accountId),
  clearAllSessions: (accountIds) => ipcRenderer.invoke('session:clear-all', accountIds),
  openExternal: (url) => ipcRenderer.invoke('external:open', url),
  checkUpdate: () => ipcRenderer.invoke('app:check-update'),
  startUpdateDownload: () => ipcRenderer.invoke('app:start-update-download'),
  installUpdate: () => ipcRenderer.invoke('app:install-update'),
  onUpdateStatus: (cb) => {
    const handler = (_, payload) => cb(payload);
    ipcRenderer.on('update:status', handler);
    return () => ipcRenderer.removeListener('update:status', handler);
  },
  getAppInfo: () => ipcRenderer.invoke('app:info'),
});
