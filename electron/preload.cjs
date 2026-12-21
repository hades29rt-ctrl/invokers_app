// Pont sécurisé entre l'application et la fenêtre Electron (overlay, raccourcis globaux).
const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('invokers', {
  isDesktop: true,
  toggleOverlay: () => ipcRenderer.invoke('overlay:toggle'),
  overlayVisible: () => ipcRenderer.invoke('overlay:visible'),
  resizeOverlay: (w, h) => ipcRenderer.send('overlay:resize', w, h),
  toggleClickThrough: () => ipcRenderer.invoke('overlay:clickthrough'),
  closeOverlay: () => ipcRenderer.send('overlay:close'),
  // +1 / -1 envoyés par les raccourcis clavier globaux
  onPityAdd: (cb) => {
    const handler = (_event, payload) => cb(payload)
    ipcRenderer.on('pity:add', handler)
    return () => ipcRenderer.removeListener('pity:add', handler)
  },
  onOverlayState: (cb) => {
    const handler = (_event, payload) => cb(payload)
    ipcRenderer.on('overlay:state', handler)
    return () => ipcRenderer.removeListener('overlay:state', handler)
  },
})
