/// <reference types="vite/client" />

// Fonctions fournies par Electron (absentes dans un navigateur).
interface InvokersBridge {
  isDesktop: boolean
  toggleOverlay: () => Promise<boolean>
  overlayVisible: () => Promise<boolean>
  resizeOverlay: (width: number, height: number) => void
  toggleClickThrough: () => Promise<boolean>
  closeOverlay: () => void
  onPityAdd: (cb: (payload: { index: number; delta: number }) => void) => () => void
  onOverlayState: (cb: (state: { visible: boolean; clickThrough: boolean }) => void) => () => void
}

interface Window {
  invokers?: InvokersBridge
}
