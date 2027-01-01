import { LitElement, html, nothing } from 'lit';
import { customElement, property, query, state } from 'lit/decorators.js';
import { sharedStyles } from '../styles/shared-styles';
import {
  FAILURE_REASONS,
  type FailureReason,
  type RunEvent,
  type Stage,
  type Vehicle,
} from '../types/models';
import {
  formatDateTime,
  formatDistance,
  formatNumber,
} from '../utils/format';
import { renderLikelihoodMeter } from './render-helpers';

@customElement('hcr-run-log')
export class HcrRunLog extends LitElement {
  static styles = [sharedStyles];

  @property({ attribute: false }) vehicles: Vehicle[] = [];
  @property({ attribute: false }) stages: Stage[] = [];
  @property({ attribute: false }) events: RunEvent[] = [];

  @state() private vehicleFilter = 'all';
  @state() private stageFilter = 'all';
  @state() private failureFilter: 'all' | FailureReason = 'all';
  @state() private driverErrorOnly = false;
  @state() private confirmAction: 'clear-runs' | 'reset-sample' | null = null;
  @state() private importError = '';

  @query('#confirm-dialog') private confirmDialog!: HTMLDialogElement;
  @query('#import-file-input') private fileInput!: HTMLInputElement;

  private openLogRun(): void {
    this.dispatchEvent(
      new CustomEvent('hcr-open-run-dialog', {
        detail: {},
        bubbles: true,
        composed: true,
      }),
    );
  }

  private openEditEvent(event: RunEvent): void {
    this.dispatchEvent(
      new CustomEvent('hcr-open-run-dialog', {
        detail: { event },
        bubbles: true,
        composed: true,
      }),
    );
  }

  private requestDeleteEvent(eventId: string): void {
    this.dispatchEvent(
      new CustomEvent('hcr-delete-event', {
        detail: eventId,
        bubbles: true,
        composed: true,
      }),
    );
  }

  private triggerExport(): void {
    this.dispatchEvent(
      new CustomEvent('hcr-export-data', {
        bubbles: true,
        composed: true,
      }),
    );
  }

  private handleImportFile(e: Event): void {
    this.importError = '';
    const input = e.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        this.dispatchEvent(
          new CustomEvent('hcr-import-data', {
            detail: parsed,
            bubbles: true,
            composed: true,
          }),
        );
      } catch {
        this.importError = 'Could not read backup file. Please select a valid JSON export.';
      } finally {
        input.value = '';
      }
    };
    reader.readAsText(file);
  }

  private openConfirm(action: 'clear-runs' | 'reset-sample'): void {
    this.confirmAction = action;
    this.confirmDialog.showModal();
  }

  private closeConfirm(): void {
    this.confirmDialog.close();
    this.confirmAction = null;
  }

  private executeConfirm(): void {
    if (this.confirmAction === 'clear-runs') {
      this.dispatchEvent(
        new CustomEvent('hcr-clear-events', { bubbles: true, composed: true }),
      );
    } else if (this.confirmAction === 'reset-sample') {
      this.dispatchEvent(
        new CustomEvent('hcr-reset-sample', { bubbles: true, composed: true }),
      );
    }
    this.closeConfirm();
  }

  render() {
    const vehicleMap = new Map(this.vehicles.map((v) => [v.id, v.name]));
    const stageMap = new Map(this.stages.map((s) => [s.id, s.name]));

    const filtered = this.events.filter((evt) => {
      if (this.vehicleFilter !== 'all' && evt.vehicleId !== this.vehicleFilter) return false;
      if (this.stageFilter !== 'all' && evt.stageId !== this.stageFilter) return false;
      if (this.failureFilter !== 'all' && evt.failureReason !== this.failureFilter) return false;
      if (this.driverErrorOnly && !evt.driverError) return false;
      return true;
    });

    return html`
      <div class="page-header">
        <div>
          <h1 class="page-title">Run Event Log</h1>
          <p class="page-subtitle">
            Complete history of recorded stage and vehicle runs, including failure reasons, driver errors, likelihood ratings, and optional counters.
          </p>
        </div>
        <button type="button" class="btn btn-primary" @click=${this.openLogRun}>
          Log Run
        </button>
      </div>

      <div class="filter-bar" role="region" aria-label="Filter run event log">
        <div class="field field-compact">
          <label for="log-vehicle">Vehicle</label>
          <select
            id="log-vehicle"
            .value=${this.vehicleFilter}
            @change=${(e: Event) => (this.vehicleFilter = (e.target as HTMLSelectElement).value)}
          >
            <option value="all">All vehicles</option>
            ${this.vehicles.map((v) => html`<option value=${v.id}>${v.name}</option>`)}
          </select>
        </div>

        <div class="field field-compact">
          <label for="log-stage">Stage</label>
          <select
            id="log-stage"
            .value=${this.stageFilter}
            @change=${(e: Event) => (this.stageFilter = (e.target as HTMLSelectElement).value)}
          >
            <option value="all">All stages</option>
            ${this.stages.map((s) => html`<option value=${s.id}>${s.name}</option>`)}
          </select>
        </div>

        <div class="field field-compact">
          <label for="log-failure">Failure reason</label>
          <select
            id="log-failure"
            .value=${this.failureFilter}
            @change=${(e: Event) =>
              (this.failureFilter = (e.target as HTMLSelectElement).value as 'all' | FailureReason)}
          >
            <option value="all">Any reason</option>
            ${FAILURE_REASONS.map((r) => html`<option value=${r}>${r}</option>`)}
          </select>
        </div>

        <label class="checkbox-row" for="log-error-only">
          <input
            id="log-error-only"
            type="checkbox"
            .checked=${this.driverErrorOnly}
            @change=${(e: Event) =>
              (this.driverErrorOnly = (e.target as HTMLInputElement).checked)}
          />
          Driver error only
        </label>

        <button
          type="button"
          class="btn btn-ghost btn-sm"
          @click=${() => {
            this.vehicleFilter = 'all';
            this.stageFilter = 'all';
            this.failureFilter = 'all';
            this.driverErrorOnly = false;
          }}
        >
          Reset Filters
        </button>
      </div>

      <p class="section-meta" role="status" aria-live="polite" style="margin-block-end: var(--space-3)">
        Showing ${filtered.length} of ${this.events.length} logged runs
      </p>

      ${filtered.length === 0
        ? html`
            <div class="empty-state">
              <h3>No runs match your filters</h3>
              <p>Log a new run or clear your active filters to view recorded entries.</p>
              <button type="button" class="btn btn-primary" @click=${this.openLogRun}>
                Log Run
              </button>
            </div>
          `
        : html`
            <div class="table-wrap">
              <table aria-label="Full run event log">
                <thead>
                  <tr>
                    <th scope="col">Date &amp; Time</th>
                    <th scope="col">Vehicle</th>
                    <th scope="col">Stage</th>
                    <th scope="col" class="num">Distance</th>
                    <th scope="col">Failure</th>
                    <th scope="col">Likelihood</th>
                    <th scope="col" class="num">Coins</th>
                    <th scope="col" class="num">Diamonds</th>
                    <th scope="col" class="num">Fuel</th>
                    <th scope="col" class="num">Flips (B/F)</th>
                    <th scope="col" class="num">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  ${filtered.map(
                    (evt) => html`
                      <tr>
                        <td class="mono" style="font-size: 0.8125rem; white-space: nowrap">
                          ${formatDateTime(evt.timestamp)}
                        </td>
                        <td>
                          <a class="entity-link" href="#/vehicles/${evt.vehicleId}">
                            ${vehicleMap.get(evt.vehicleId) ?? evt.vehicleId}
                          </a>
                        </td>
                        <td>
                          <a class="entity-link" href="#/stages/${evt.stageId}">
                            ${stageMap.get(evt.stageId) ?? evt.stageId}
                          </a>
                        </td>
                        <td class="num">${formatDistance(evt.distance)}</td>
                        <td style="font-size: 0.875rem">
                          ${evt.failureReason}${evt.driverError ? ' · Driver error' : ''}
                        </td>
                        <td>${renderLikelihoodMeter(evt.improvementLikelihood)}</td>
                        <td class="num">${formatNumber(evt.coinsCollected)}</td>
                        <td class="num">${formatNumber(evt.diamondsCollected)}</td>
                        <td class="num">${formatNumber(evt.fuelCollected)}</td>
                        <td class="num" style="white-space: nowrap">
                          ${evt.backFlips !== null || evt.frontFlips !== null
                            ? `${evt.backFlips ?? '—'} / ${evt.frontFlips ?? '—'}`
                            : '—'}
                        </td>
                        <td class="num" style="white-space: nowrap">
                          <button
                            type="button"
                            class="btn btn-ghost btn-sm"
                            @click=${() => this.openEditEvent(evt)}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            class="btn btn-danger btn-sm"
                            @click=${() => this.requestDeleteEvent(evt.id)}
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    `,
                  )}
                </tbody>
              </table>
            </div>
          `}

      <section class="section-block" aria-labelledby="data-mgmt-heading">
        <div class="surface-padded">
          <h2 class="section-title" id="data-mgmt-heading">Offline Data Backup &amp; Management</h2>
          <p class="page-subtitle" style="margin-block-end: var(--space-4)">
            All vehicles, stages, and run logs are stored locally in your browser via IndexedDB. Export a JSON snapshot anytime or clear sample runs to start fresh.
          </p>

          ${this.importError
            ? html`<p class="field-error" role="alert" style="margin-block-end: var(--space-3)">${this.importError}</p>`
            : nothing}

          <input
            id="import-file-input"
            type="file"
            accept="application/json,.json"
            class="sr-only"
            @change=${this.handleImportFile}
          />

          <div class="actions-row">
            <button type="button" class="btn btn-secondary" @click=${this.triggerExport}>
              Export JSON Backup
            </button>
            <button
              type="button"
              class="btn btn-secondary"
              @click=${() => this.fileInput.click()}
            >
              Import JSON Backup
            </button>
            <button
              type="button"
              class="btn btn-danger"
              @click=${() => this.openConfirm('clear-runs')}
            >
              Clear All Runs
            </button>
            <button
              type="button"
              class="btn btn-ghost"
              @click=${() => this.openConfirm('reset-sample')}
            >
              Restore Sample Data
            </button>
          </div>
        </div>
      </section>

      <dialog id="confirm-dialog" aria-labelledby="confirm-title">
        <div class="dialog-shell">
          <div class="dialog-header">
            <h2 class="dialog-title" id="confirm-title">
              ${this.confirmAction === 'clear-runs'
                ? 'Clear all logged runs?'
                : 'Restore sample data?'}
            </h2>
          </div>
          <div class="dialog-body">
            <p style="color: var(--text-secondary)">
              ${this.confirmAction === 'clear-runs'
                ? 'This will remove every run entry from IndexedDB while keeping all vehicles and stages intact. Export a backup first if you want to keep your current log.'
                : 'This will replace your local IndexedDB vehicles, stages, and runs with the starter Hill Climb Racing catalog and sample runs.'}
            </p>
          </div>
          <div class="dialog-footer">
            <button type="button" class="btn btn-secondary" @click=${this.closeConfirm}>
              Cancel
            </button>
            <button type="button" class="btn btn-primary" @click=${this.executeConfirm}>
              ${this.confirmAction === 'clear-runs' ? 'Clear Runs' : 'Restore Sample Data'}
            </button>
          </div>
        </div>
      </dialog>
    `;
  }
}
