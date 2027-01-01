import { LitElement, css, html, nothing } from 'lit';
import { customElement, query, state } from 'lit/decorators.js';
import { sharedStyles } from '../styles/shared-styles';
import type {
  AppRoute,
  ExportPayload,
  RunEvent,
  Stage,
  Vehicle,
} from '../types/models';
import {
  clearAllEvents,
  deleteEvent,
  exportAllData,
  importAllData,
  initializeDatabase,
  loadAllData,
  resetToSampleData,
  saveEvent,
  saveStage,
  saveVehicle,
} from '../db/database';
import type { EntityDialogMode, HcrEntityDialog } from './hcr-entity-dialog';
import type { HcrRunDialog, RunDialogOptions } from './hcr-run-dialog';

import './hcr-overview';
import './hcr-vehicles-list';
import './hcr-vehicle-detail';
import './hcr-stages-list';
import './hcr-stage-detail';
import './hcr-targets';
import './hcr-run-log';
import './hcr-run-dialog';
import './hcr-entity-dialog';
import './hcr-pwa-controls';

function parseHashRoute(): AppRoute {
  const raw = window.location.hash.replace(/^#/, '') || '/';
  const segments = raw.split('/').filter(Boolean);

  if (segments.length === 0) return { view: 'overview' };
  if (segments[0] === 'vehicles') {
    return segments[1]
      ? { view: 'vehicle-detail', id: decodeURIComponent(segments[1]) }
      : { view: 'vehicles' };
  }
  if (segments[0] === 'stages') {
    return segments[1]
      ? { view: 'stage-detail', id: decodeURIComponent(segments[1]) }
      : { view: 'stages' };
  }
  if (segments[0] === 'targets') return { view: 'targets' };
  if (segments[0] === 'runs') return { view: 'runs' };
  return { view: 'overview' };
}

@customElement('hcr-app')
export class HcrApp extends LitElement {
  static styles = [
    sharedStyles,
    css`
      :host {
        display: flex;
        flex-direction: column;
        min-block-size: 100dvh;
      }

      /* WCAG 2.2 AA Skip Link */
      .skip-link {
        position: fixed;
        inset-block-start: -100px;
        inset-inline-start: var(--space-4);
        z-index: 100;
        padding: var(--space-3) var(--space-4);
        background: var(--accent-bg);
        color: var(--accent-fg);
        font-weight: 700;
        border-radius: var(--radius-sm);
        text-decoration: none;
      }

      .skip-link:focus {
        inset-block-start: var(--space-3);
      }

      /* Top Bar — Strict 3-Zone Contract */
      .top-header {
        background: var(--bg-surface);
        border-block-end: 1px solid var(--border-hairline);
      }

      .top-bar-inner {
        max-inline-size: 1200px;
        margin-inline: auto;
        padding: 0 var(--space-5);
        min-block-size: 64px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: var(--space-8);
      }

      .brand-cluster {
        display: flex;
        align-items: center;
        gap: var(--space-2);
        min-inline-size: 0;
      }

      .burger-btn {
        display: none;
        align-items: center;
        justify-content: center;
        min-inline-size: 44px;
        min-block-size: 44px;
        padding: 0;
        border: 1px solid var(--border-hairline);
        border-radius: var(--radius-sm);
        background: var(--bg-surface);
        color: var(--text-primary);
        cursor: pointer;
        flex-shrink: 0;
        transition: background-color var(--dur-fast) var(--ease-out);
      }

      .burger-btn:hover {
        background: var(--bg-subtle);
      }

      .brand-wordmark {
        font-family: var(--font-display);
        font-size: 1.1875rem;
        font-weight: 700;
        letter-spacing: -0.025em;
        color: var(--text-primary);
        text-decoration: none;
        white-space: nowrap;
        flex-shrink: 0;
      }

      .brand-wordmark:hover {
        color: var(--accent-text);
      }

      .desktop-nav {
        display: flex;
        align-items: center;
        gap: var(--space-6);
      }

      .nav-link {
        display: inline-flex;
        align-items: center;
        min-block-size: 40px;
        font-size: 0.9375rem;
        font-weight: 600;
        color: var(--text-secondary);
        text-decoration: none;
        white-space: nowrap;
        flex-shrink: 0;
        border-block-end: 2px solid transparent;
        transition:
          color var(--dur-fast) var(--ease-out),
          border-color var(--dur-fast) var(--ease-out);
      }

      .nav-link:hover {
        color: var(--text-primary);
      }

      .nav-link[aria-current='page'] {
        color: var(--text-primary);
        border-block-end-color: var(--accent-bg);
      }

      /* Main content viewport */
      .main-viewport {
        flex: 1 0 auto;
        inline-size: 100%;
        max-inline-size: 1200px;
        margin-inline: auto;
        padding: var(--space-6) var(--space-5) var(--space-10);
      }

      .main-viewport:focus {
        outline: none;
      }

      /* Utility Footer */
      .site-footer {
        border-block-start: 1px solid var(--border-hairline);
        background: var(--bg-surface);
        padding: var(--space-5);
      }

      .footer-inner {
        max-inline-size: 1200px;
        margin-inline: auto;
        display: flex;
        flex-direction: column;
        gap: var(--space-4);
      }

      .footer-meta {
        font-size: 0.8125rem;
        color: var(--text-muted);
        display: flex;
        flex-wrap: wrap;
        justify-content: space-between;
        gap: var(--space-2) var(--space-4);
      }

      /* Toast announcement */
      .toast {
        position: fixed;
        inset-block-end: var(--space-5);
        inset-inline-end: var(--space-5);
        z-index: 60;
        padding: var(--space-3) var(--space-4);
        background: var(--text-primary);
        color: var(--bg-surface);
        border-radius: var(--radius-sm);
        font-size: 0.875rem;
        font-weight: 600;
        box-shadow: var(--shadow-dialog);
        max-inline-size: min(360px, calc(100vw - 2rem));
      }

      /* Mobile Navigation Drawer — Native <dialog> */
      dialog.mobile-drawer {
        margin: 0;
        inset-block: 0;
        inset-inline-start: 0;
        inset-inline-end: auto;
        inline-size: min(320px, 86vw);
        block-size: 100dvh;
        max-block-size: 100dvh;
        border: none;
        border-inline-end: 1px solid var(--border-hairline);
        border-radius: 0;
        transform: translateX(0);
      }

      @starting-style {
        dialog.mobile-drawer[open] {
          opacity: 0;
          transform: translateX(-100%);
        }
      }

      .drawer-shell {
        display: flex;
        flex-direction: column;
        block-size: 100%;
      }

      .drawer-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: var(--space-3);
        padding: var(--space-4) var(--space-4);
        border-block-end: 1px solid var(--border-hairline);
      }

      .drawer-title {
        font-family: var(--font-display);
        font-size: 1.0625rem;
        font-weight: 700;
        color: var(--text-primary);
      }

      .drawer-nav {
        flex: 1 1 auto;
        padding: var(--space-3);
        display: flex;
        flex-direction: column;
        gap: var(--space-1);
        overflow-y: auto;
      }

      .drawer-link {
        display: flex;
        align-items: center;
        gap: var(--space-3);
        min-block-size: 48px;
        padding: 0.65rem var(--space-4);
        border-radius: var(--radius-sm);
        font-size: 1rem;
        font-weight: 600;
        color: var(--text-secondary);
        text-decoration: none;
        transition:
          background-color var(--dur-fast) var(--ease-out),
          color var(--dur-fast) var(--ease-out);
      }

      .drawer-link:hover {
        background: var(--bg-subtle);
        color: var(--text-primary);
      }

      .drawer-link[aria-current='page'] {
        background: var(--accent-soft);
        color: var(--accent-text);
      }

      .drawer-footer {
        padding: var(--space-4);
        border-block-start: 1px solid var(--border-hairline);
        background: var(--bg-subtle);
      }

      .drawer-footer .btn {
        inline-size: 100%;
      }

      @media (max-width: 767px) {
        .top-bar-inner {
          padding: 0 var(--space-4);
          min-block-size: 56px;
          gap: var(--space-3);
        }

        .burger-btn {
          display: inline-flex;
        }

        .desktop-nav {
          display: none;
        }

        .main-viewport {
          padding: var(--space-5) var(--space-4) var(--space-8);
        }

        .toast {
          inset-block-end: var(--space-4);
          inset-inline-end: var(--space-4);
        }
      }

      .loading-skeleton {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
        gap: var(--space-4);
      }

      .skeleton-box {
        block-size: 108px;
        border-radius: var(--radius-md);
        background: var(--bg-subtle);
        border: 1px solid var(--border-hairline);
      }
    `,
  ];

  @state() private route: AppRoute = parseHashRoute();
  @state() private vehicles: Vehicle[] = [];
  @state() private stages: Stage[] = [];
  @state() private events: RunEvent[] = [];
  @state() private loading = true;
  @state() private loadError = '';
  @state() private liveMessage = '';
  @state() private toastMessage = '';
  @state() private mobileMenuOpen = false;

  @query('hcr-run-dialog') private runDialog!: HcrRunDialog;
  @query('hcr-entity-dialog') private entityDialog!: HcrEntityDialog;
  @query('#mobile-menu-dialog') private mobileMenuDialog!: HTMLDialogElement;
  @query('#mobile-menu-trigger') private mobileMenuTrigger!: HTMLButtonElement;
  @query('#main-content') private mainEl!: HTMLElement;

  private toastTimer?: number;
  private readonly handleHashChange = () => {
    this.route = parseHashRoute();
    if (this.mobileMenuDialog?.open) {
      this.mobileMenuDialog.close();
      this.mobileMenuOpen = false;
    }
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    requestAnimationFrame(() => {
      this.mainEl?.focus({ preventScroll: true });
    });
  };

  private openMobileMenu(): void {
    this.mobileMenuOpen = true;
    this.mobileMenuDialog?.showModal();
  }

  private closeMobileMenu(restoreFocus = false): void {
    if (this.mobileMenuDialog?.open) {
      this.mobileMenuDialog.close();
    }
    this.mobileMenuOpen = false;
    if (restoreFocus) {
      this.mobileMenuTrigger?.focus();
    }
  }

  private handleDrawerBackdropClick(e: MouseEvent): void {
    if (e.target === this.mobileMenuDialog) {
      this.closeMobileMenu(true);
    }
  }

  private handleDrawerClose(): void {
    this.mobileMenuOpen = false;
  }

  async connectedCallback(): Promise<void> {
    super.connectedCallback();
    window.addEventListener('hashchange', this.handleHashChange);
    await this.bootstrapData();
  }

  disconnectedCallback(): void {
    super.disconnectedCallback();
    window.removeEventListener('hashchange', this.handleHashChange);
    if (this.toastTimer) window.clearTimeout(this.toastTimer);
  }

  private async bootstrapData(): Promise<void> {
    this.loading = true;
    this.loadError = '';
    try {
      const data = await initializeDatabase();
      this.vehicles = data.vehicles;
      this.stages = data.stages;
      this.events = data.events;
    } catch (err) {
      this.loadError =
        err instanceof Error
          ? err.message
          : 'Unable to open local IndexedDB storage.';
    } finally {
      this.loading = false;
    }
  }

  private async reloadData(): Promise<void> {
    const data = await loadAllData();
    this.vehicles = data.vehicles;
    this.stages = data.stages;
    this.events = data.events;
  }

  private announce(message: string, showToast = true): void {
    this.liveMessage = '';
    requestAnimationFrame(() => {
      this.liveMessage = message;
    });
    if (showToast) {
      this.toastMessage = message;
      if (this.toastTimer) window.clearTimeout(this.toastTimer);
      this.toastTimer = window.setTimeout(() => {
        this.toastMessage = '';
      }, 3200);
    }
  }

  private onOpenRunDialog(e: CustomEvent<RunDialogOptions>): void {
    this.runDialog.open(e.detail ?? {});
  }

  private onOpenEntityDialog(e: CustomEvent<EntityDialogMode>): void {
    this.entityDialog.open(e.detail);
  }

  private async onSaveEvent(e: CustomEvent<RunEvent>): Promise<void> {
    await saveEvent(e.detail);
    await this.reloadData();
    this.announce('Run entry saved locally.');
  }

  private async onDeleteEvent(e: CustomEvent<string>): Promise<void> {
    await deleteEvent(e.detail);
    await this.reloadData();
    this.announce('Run entry deleted.');
  }

  private async onSaveVehicle(e: CustomEvent<Vehicle>): Promise<void> {
    await saveVehicle(e.detail);
    await this.reloadData();
    this.announce(`Saved vehicle "${e.detail.name}".`);
  }

  private async onSaveStage(e: CustomEvent<Stage>): Promise<void> {
    await saveStage(e.detail);
    await this.reloadData();
    this.announce(`Saved stage "${e.detail.name}".`);
  }

  private async onClearEvents(): Promise<void> {
    await clearAllEvents();
    await this.reloadData();
    this.announce('All logged runs cleared.');
  }

  private async onResetSample(): Promise<void> {
    await resetToSampleData();
    await this.reloadData();
    this.announce('Sample Hill Climb Racing data restored.');
  }

  private async onExportData(): Promise<void> {
    const payload = await exportAllData();
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `hill-climb-scores-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    this.announce('Backup JSON exported.');
  }

  private async onImportData(e: CustomEvent<ExportPayload>): Promise<void> {
    try {
      await importAllData(e.detail);
      await this.reloadData();
      this.announce('Backup imported successfully.');
    } catch {
      this.announce('Import failed: invalid backup structure.');
    }
  }

  private isNavActive(section: 'overview' | 'vehicles' | 'stages' | 'targets' | 'runs'): boolean {
    switch (section) {
      case 'overview':
        return this.route.view === 'overview';
      case 'vehicles':
        return this.route.view === 'vehicles' || this.route.view === 'vehicle-detail';
      case 'stages':
        return this.route.view === 'stages' || this.route.view === 'stage-detail';
      case 'targets':
        return this.route.view === 'targets';
      case 'runs':
        return this.route.view === 'runs';
    }
  }

  private renderView() {
    if (this.loading) {
      return html`
        <div role="status" aria-live="polite">
          <p class="sr-only">Loading scores from IndexedDB...</p>
          <div class="loading-skeleton" aria-hidden="true">
            <div class="skeleton-box"></div>
            <div class="skeleton-box"></div>
            <div class="skeleton-box"></div>
            <div class="skeleton-box"></div>
          </div>
        </div>
      `;
    }

    if (this.loadError) {
      return html`
        <div class="empty-state" role="alert">
          <h1>Storage unavailable</h1>
          <p>${this.loadError}</p>
          <button type="button" class="btn btn-primary" @click=${this.bootstrapData}>
            Retry
          </button>
        </div>
      `;
    }

    switch (this.route.view) {
      case 'overview':
        return html`
          <hcr-overview
            .vehicles=${this.vehicles}
            .stages=${this.stages}
            .events=${this.events}
          ></hcr-overview>
        `;
      case 'vehicles':
        return html`
          <hcr-vehicles-list
            .vehicles=${this.vehicles}
            .events=${this.events}
          ></hcr-vehicles-list>
        `;
      case 'vehicle-detail':
        return html`
          <hcr-vehicle-detail
            .vehicleId=${this.route.id}
            .vehicles=${this.vehicles}
            .stages=${this.stages}
            .events=${this.events}
          ></hcr-vehicle-detail>
        `;
      case 'stages':
        return html`
          <hcr-stages-list
            .stages=${this.stages}
            .events=${this.events}
          ></hcr-stages-list>
        `;
      case 'stage-detail':
        return html`
          <hcr-stage-detail
            .stageId=${this.route.id}
            .vehicles=${this.vehicles}
            .stages=${this.stages}
            .events=${this.events}
          ></hcr-stage-detail>
        `;
      case 'targets':
        return html`
          <hcr-targets
            .vehicles=${this.vehicles}
            .stages=${this.stages}
            .events=${this.events}
          ></hcr-targets>
        `;
      case 'runs':
        return html`
          <hcr-run-log
            .vehicles=${this.vehicles}
            .stages=${this.stages}
            .events=${this.events}
          ></hcr-run-log>
        `;
    }
  }

  render() {
    return html`
      <a class="skip-link" href="#main-content">Skip to main content</a>

      <header class="top-header">
        <div class="top-bar-inner">
          <div class="brand-cluster">
            <button
              id="mobile-menu-trigger"
              type="button"
              class="burger-btn"
              aria-label="Open navigation menu"
              aria-controls="mobile-menu-dialog"
              aria-expanded=${this.mobileMenuOpen ? 'true' : 'false'}
              @click=${this.openMobileMenu}
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <path d="M4 7h16M4 12h16M4 17h16" stroke-linecap="round" />
              </svg>
            </button>
            <a class="brand-wordmark" href="#/">Hill Climb Scores</a>
          </div>

          <nav class="desktop-nav" aria-label="Primary navigation">
            <a
              class="nav-link"
              href="#/"
              aria-current=${this.isNavActive('overview') ? 'page' : nothing}
            >
              Overview
            </a>
            <a
              class="nav-link"
              href="#/vehicles"
              aria-current=${this.isNavActive('vehicles') ? 'page' : nothing}
            >
              Vehicles
            </a>
            <a
              class="nav-link"
              href="#/stages"
              aria-current=${this.isNavActive('stages') ? 'page' : nothing}
            >
              Stages
            </a>
            <a
              class="nav-link"
              href="#/targets"
              aria-current=${this.isNavActive('targets') ? 'page' : nothing}
            >
              Targets
            </a>
            <a
              class="nav-link"
              href="#/runs"
              aria-current=${this.isNavActive('runs') ? 'page' : nothing}
            >
              Run Log
            </a>
          </nav>

          <button
            type="button"
            class="btn btn-primary"
            @click=${() => this.runDialog?.open()}
          >
            Log Run
          </button>
        </div>
      </header>

      <main
        id="main-content"
        class="main-viewport"
        tabindex="-1"
        @hcr-open-run-dialog=${this.onOpenRunDialog}
        @hcr-open-entity-dialog=${this.onOpenEntityDialog}
        @hcr-delete-event=${this.onDeleteEvent}
        @hcr-clear-events=${this.onClearEvents}
        @hcr-reset-sample=${this.onResetSample}
        @hcr-export-data=${this.onExportData}
        @hcr-import-data=${this.onImportData}
      >
        ${this.renderView()}
      </main>

      <footer class="site-footer">
        <div class="footer-inner">
          <hcr-pwa-controls
            @hcr-announce=${(e: CustomEvent<string>) => this.announce(e.detail, false)}
          ></hcr-pwa-controls>
          <div class="footer-meta">
            <span>Hill Climb Racing (original) personal scorebook · Stored locally in IndexedDB</span>
            <span>${this.vehicles.length} vehicles · ${this.stages.length} stages · ${this.events.length} logged runs</span>
          </div>
        </div>
      </footer>

      <dialog
        id="mobile-menu-dialog"
        class="mobile-drawer"
        aria-labelledby="mobile-menu-title"
        @click=${this.handleDrawerBackdropClick}
        @close=${this.handleDrawerClose}
      >
        <div class="drawer-shell">
          <div class="drawer-header">
            <span class="drawer-title" id="mobile-menu-title">Navigation</span>
            <button
              type="button"
              class="btn btn-ghost btn-sm"
              aria-label="Close navigation menu"
              @click=${() => this.closeMobileMenu(true)}
            >
              Close
            </button>
          </div>

          <nav class="drawer-nav" aria-label="Mobile navigation">
            <a
              class="drawer-link"
              href="#/"
              aria-current=${this.isNavActive('overview') ? 'page' : nothing}
              @click=${() => this.closeMobileMenu()}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <path d="M3 13h8V3H3v10zm10 8h8V11h-8v10zM3 21h8v-6H3v6zm10-18v6h8V3h-8z" stroke-linejoin="round" />
              </svg>
              Overview
            </a>
            <a
              class="drawer-link"
              href="#/vehicles"
              aria-current=${this.isNavActive('vehicles') ? 'page' : nothing}
              @click=${() => this.closeMobileMenu()}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <path d="M5 17h14M6 17l1.5-5h9L18 17M7 17a2 2 0 11-4 0m18 0a2 2 0 11-4 0" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
              Vehicles
            </a>
            <a
              class="drawer-link"
              href="#/stages"
              aria-current=${this.isNavActive('stages') ? 'page' : nothing}
              @click=${() => this.closeMobileMenu()}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <path d="M3 18l5-8 4 5 4-7 5 10H3z" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
              Stages
            </a>
            <a
              class="drawer-link"
              href="#/targets"
              aria-current=${this.isNavActive('targets') ? 'page' : nothing}
              @click=${() => this.closeMobileMenu()}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <circle cx="12" cy="12" r="8" />
                <circle cx="12" cy="12" r="3" />
              </svg>
              Targets
            </a>
            <a
              class="drawer-link"
              href="#/runs"
              aria-current=${this.isNavActive('runs') ? 'page' : nothing}
              @click=${() => this.closeMobileMenu()}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
              Run Log
            </a>
          </nav>

          <div class="drawer-footer">
            <button
              type="button"
              class="btn btn-primary"
              @click=${() => {
                this.closeMobileMenu();
                this.runDialog?.open();
              }}
            >
              Log Run
            </button>
          </div>
        </div>
      </dialog>

      <hcr-run-dialog
        .vehicles=${this.vehicles}
        .stages=${this.stages}
        @hcr-save-event=${this.onSaveEvent}
      ></hcr-run-dialog>

      <hcr-entity-dialog
        .existingVehicleIds=${this.vehicles.map((v) => v.id)}
        .existingStageIds=${this.stages.map((s) => s.id)}
        @hcr-save-vehicle=${this.onSaveVehicle}
        @hcr-save-stage=${this.onSaveStage}
      ></hcr-entity-dialog>

      <div class="sr-only" role="status" aria-live="polite" aria-atomic="true">
        ${this.liveMessage}
      </div>

      ${this.toastMessage
        ? html`<div class="toast" aria-hidden="true">${this.toastMessage}</div>`
        : nothing}
    `;
  }
}
