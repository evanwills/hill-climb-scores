import { LitElement, css, html, nothing } from 'lit';
import { customElement, query, state } from 'lit/decorators.js';
import { sharedStyles } from '../styles/shared-styles';
import { pwaController, type PWAState } from '../utils/pwa';
import {
  applyThemePreference,
  getThemePreference,
  type ThemePreference,
} from '../utils/theme';

@customElement('hcr-pwa-controls')
export class HcrPwaControls extends LitElement {
  static styles = [
    sharedStyles,
    css`
      .utility-strip {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: var(--space-3) var(--space-5);
      }

      .utility-group {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: var(--space-3);
      }

      .offline-banner {
        position: fixed;
        inset-block-end: var(--space-4);
        inset-inline-start: var(--space-4);
        z-index: 55;
        display: flex;
        align-items: center;
        gap: var(--space-3);
        padding: var(--space-3) var(--space-4);
        background: var(--caution-soft);
        border: 1px solid var(--caution);
        border-radius: var(--radius-md);
        color: var(--text-primary);
        font-size: 0.875rem;
        font-weight: 600;
        box-shadow: var(--shadow-dialog);
        max-inline-size: min(400px, calc(100vw - 2rem));
      }

      .ios-steps {
        margin: var(--space-3) 0 0;
        padding-inline-start: 1.25rem;
        display: flex;
        flex-direction: column;
        gap: var(--space-2);
        color: var(--text-secondary);
        font-size: 0.9375rem;
      }
    `,
  ];

  @state() private pwa: PWAState = pwaController.state;
  @state() private theme: ThemePreference = getThemePreference();
  @query('#ios-install-dialog') private iosDialog!: HTMLDialogElement;

  private unsubscribe?: () => void;

  connectedCallback(): void {
    super.connectedCallback();
    this.unsubscribe = pwaController.subscribe((next) => {
      this.pwa = next;
    });
  }

  disconnectedCallback(): void {
    super.disconnectedCallback();
    this.unsubscribe?.();
  }

  private setTheme(pref: ThemePreference): void {
    this.theme = pref;
    applyThemePreference(pref);
    this.dispatchEvent(
      new CustomEvent('hcr-announce', {
        detail: `Theme set to ${pref} mode.`,
        bubbles: true,
        composed: true,
      }),
    );
  }

  private async handleInstall(): Promise<void> {
    if (this.pwa.isInstallable) {
      const accepted = await pwaController.promptInstall();
      if (accepted) {
        this.dispatchEvent(
          new CustomEvent('hcr-announce', {
            detail: 'Application installed.',
            bubbles: true,
            composed: true,
          }),
        );
      }
    } else if (this.pwa.isIOS) {
      this.iosDialog?.showModal();
    }
  }

  private closeIosDialog(): void {
    this.iosDialog?.close();
  }

  render() {
    const showInstall = !this.pwa.isInstalled && (this.pwa.isInstallable || this.pwa.isIOS);

    return html`
      ${!this.pwa.isOnline
        ? html`
            <div class="offline-banner" role="status" aria-live="polite">
              <span>Offline mode active. All scores and statistics continue saving locally in IndexedDB.</span>
            </div>
          `
        : nothing}

      <div class="utility-strip">
        <div class="utility-group" role="group" aria-label="Color theme">
          <span class="field-label" id="theme-label">Appearance</span>
          <div class="segmented" role="group" aria-labelledby="theme-label">
            <button
              type="button"
              aria-pressed=${this.theme === 'system' ? 'true' : 'false'}
              @click=${() => this.setTheme('system')}
            >
              System
            </button>
            <button
              type="button"
              aria-pressed=${this.theme === 'light' ? 'true' : 'false'}
              @click=${() => this.setTheme('light')}
            >
              Light
            </button>
            <button
              type="button"
              aria-pressed=${this.theme === 'dark' ? 'true' : 'false'}
              @click=${() => this.setTheme('dark')}
            >
              Dark
            </button>
          </div>
        </div>

        <div class="utility-group">
          ${this.pwa.updateAvailable
            ? html`
                <button
                  type="button"
                  class="btn btn-secondary btn-sm"
                  @click=${() => pwaController.applyUpdate()}
                >
                  Reload for Update
                </button>
              `
            : nothing}

          ${showInstall
            ? html`
                <button
                  type="button"
                  class="btn btn-secondary btn-sm"
                  @click=${this.handleInstall}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                    <path d="M12 3v12m0 0l-4-4m4 4l4-4M4 17v2a2 2 0 002 2h12a2 2 0 002-2v-2" stroke-linecap="round" stroke-linejoin="round" />
                  </svg>
                  ${this.pwa.isIOS && !this.pwa.isInstallable ? 'Install on iOS' : 'Install App'}
                </button>
              `
            : nothing}
        </div>
      </div>

      <dialog id="ios-install-dialog" aria-labelledby="ios-install-title">
        <div class="dialog-shell">
          <div class="dialog-header">
            <h2 class="dialog-title" id="ios-install-title">Install on iPhone or iPad</h2>
            <button
              type="button"
              class="btn btn-ghost btn-sm"
              aria-label="Close installation instructions"
              @click=${this.closeIosDialog}
            >
              Close
            </button>
          </div>
          <div class="dialog-body">
            <p>Install Hill Climb Racing Scores to your Home Screen for full-screen offline access:</p>
            <ol class="ios-steps">
              <li>Tap the <strong>Share</strong> button in the Safari browser toolbar.</li>
              <li>Scroll the action list and choose <strong>Add to Home Screen</strong>.</li>
              <li>Tap <strong>Add</strong> in the top-right corner.</li>
            </ol>
          </div>
          <div class="dialog-footer">
            <button type="button" class="btn btn-primary" @click=${this.closeIosDialog}>
              Done
            </button>
          </div>
        </div>
      </dialog>
    `;
  }
}
