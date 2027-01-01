import { registerSW } from 'virtual:pwa-register';

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export interface PWAState {
  isInstallable: boolean;
  isInstalled: boolean;
  isIOS: boolean;
  isOnline: boolean;
  updateAvailable: boolean;
}

type Listener = (state: PWAState) => void;

class PWAController {
  private deferredPrompt: BeforeInstallPromptEvent | null = null;
  private listeners = new Set<Listener>();
  private updateSW: ((reloadPage?: boolean) => Promise<void>) | null = null;

  public state: PWAState = {
    isInstallable: false,
    isInstalled: false,
    isIOS: false,
    isOnline: typeof navigator !== 'undefined' ? navigator.onLine : true,
    updateAvailable: false,
  };

  constructor() {
    if (typeof window === 'undefined') return;

    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;

    const userAgent = window.navigator.userAgent.toLowerCase();
    const isIOS = /iphone|ipad|ipod/.test(userAgent);

    this.state = {
      ...this.state,
      isInstalled: isStandalone,
      isIOS,
    };

    window.addEventListener('beforeinstallprompt', (e: Event) => {
      e.preventDefault();
      this.deferredPrompt = e as BeforeInstallPromptEvent;
      this.updateState({ isInstallable: true });
    });

    window.addEventListener('appinstalled', () => {
      this.deferredPrompt = null;
      this.updateState({ isInstallable: false, isInstalled: true });
    });

    window.addEventListener('online', () => {
      this.updateState({ isOnline: true });
    });

    window.addEventListener('offline', () => {
      this.updateState({ isOnline: false });
    });

    try {
      this.updateSW = registerSW({
        immediate: true,
        onNeedRefresh: () => {
          this.updateState({ updateAvailable: true });
        },
        onOfflineReady: () => {
          // Offline precache ready silently
        },
      });
    } catch {
      // Service worker registration may fail in non-secure origins; ignore gracefully
    }
  }

  private updateState(patch: Partial<PWAState>): void {
    this.state = { ...this.state, ...patch };
    for (const listener of this.listeners) {
      listener(this.state);
    }
  }

  public subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    listener(this.state);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public async promptInstall(): Promise<boolean> {
    if (!this.deferredPrompt) return false;
    await this.deferredPrompt.prompt();
    const { outcome } = await this.deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      this.deferredPrompt = null;
      this.updateState({ isInstallable: false, isInstalled: true });
      return true;
    }
    return false;
  }

  public async applyUpdate(): Promise<void> {
    if (this.updateSW) {
      await this.updateSW(true);
    }
  }
}

export const pwaController = new PWAController();
