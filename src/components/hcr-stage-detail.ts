import { LitElement, html, nothing } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { sharedStyles } from '../styles/shared-styles';
import {
  LIKELIHOOD_VALUES,
  type RunEvent,
  type Stage,
  type Vehicle,
} from '../types/models';
import { computeStageStats, computeStageVehicleRows } from '../utils/stats';
import {
  LIKELIHOOD_LABELS,
  formatDateTime,
  formatDistance,
  formatNumber,
} from '../utils/format';
import { renderLikelihoodMeter, renderSortIcon } from './render-helpers';

type DetailSortKey = 'vehicleName' | 'longestDistance' | 'improvementLikelihood';

@customElement('hcr-stage-detail')
export class HcrStageDetail extends LitElement {
  static styles = [sharedStyles];

  @property({ type: String }) stageId = '';
  @property({ attribute: false }) vehicles: Vehicle[] = [];
  @property({ attribute: false }) stages: Stage[] = [];
  @property({ attribute: false }) events: RunEvent[] = [];

  @state() private sortKey: DetailSortKey = 'longestDistance';
  @state() private sortDir: 'asc' | 'desc' = 'desc';
  @state() private minDistance = '';
  @state() private maxDistance = '';
  @state() private likelihoodFilter = 'any';
  @state() private likelihoodMode: 'min' | 'exact' = 'min';
  @state() private includeUnattempted = false;

  private toggleSort(key: DetailSortKey): void {
    if (this.sortKey === key) {
      this.sortDir = this.sortDir === 'asc' ? 'desc' : 'asc';
    } else {
      this.sortKey = key;
      this.sortDir = key === 'vehicleName' ? 'asc' : 'desc';
    }
  }

  private getAriaSort(key: DetailSortKey): 'ascending' | 'descending' | 'none' {
    if (this.sortKey !== key) return 'none';
    return this.sortDir === 'asc' ? 'ascending' : 'descending';
  }

  private resetFilters(): void {
    this.minDistance = '';
    this.maxDistance = '';
    this.likelihoodFilter = 'any';
    this.likelihoodMode = 'min';
    this.includeUnattempted = false;
  }

  private openLogRun(vehicleId?: string): void {
    this.dispatchEvent(
      new CustomEvent('hcr-open-run-dialog', {
        detail: { stageId: this.stageId, vehicleId },
        bubbles: true,
        composed: true,
      }),
    );
  }

  private openEditStage(stage: Stage): void {
    this.dispatchEvent(
      new CustomEvent('hcr-open-entity-dialog', {
        detail: { kind: 'stage', stage },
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

  render() {
    const stage = this.stages.find((s) => s.id === this.stageId);
    if (!stage) {
      return html`
        <div class="empty-state">
          <h1>Stage not found</h1>
          <p>The requested stage ID could not be located in your local database.</p>
          <a href="#/stages" class="btn btn-primary">Back to Stages</a>
        </div>
      `;
    }

    const stats = computeStageStats(stage.id, this.events);
    const allRows = computeStageVehicleRows(stage, this.vehicles, this.events);
    const stageRuns = this.events.filter((e) => e.stageId === stage.id);
    const vehicleMap = new Map(this.vehicles.map((v) => [v.id, v.name]));

    const minDistNum = this.minDistance.trim() !== '' ? Number(this.minDistance) : null;
    const maxDistNum = this.maxDistance.trim() !== '' ? Number(this.maxDistance) : null;
    const likelihoodNum =
      this.likelihoodFilter !== 'any' ? Number(this.likelihoodFilter) : null;

    const filteredRows = allRows
      .filter((row) => {
        if (!this.includeUnattempted && row.longestDistance === null) return false;
        if (minDistNum !== null && Number.isFinite(minDistNum)) {
          if (row.longestDistance === null || row.longestDistance < minDistNum) return false;
        }
        if (maxDistNum !== null && Number.isFinite(maxDistNum)) {
          if (row.longestDistance === null || row.longestDistance > maxDistNum) return false;
        }
        if (likelihoodNum !== null) {
          if (row.improvementLikelihood === null) return false;
          if (this.likelihoodMode === 'exact') {
            if (row.improvementLikelihood !== likelihoodNum) return false;
          } else {
            if (row.improvementLikelihood < likelihoodNum) return false;
          }
        }
        return true;
      })
      .sort((a, b) => {
        const mult = this.sortDir === 'asc' ? 1 : -1;
        if (this.sortKey === 'vehicleName') {
          return mult * a.vehicleName.localeCompare(b.vehicleName);
        }
        if (this.sortKey === 'longestDistance') {
          const av = a.longestDistance ?? -1;
          const bv = b.longestDistance ?? -1;
          if (av !== bv) return mult * (av - bv);
          return a.vehicleName.localeCompare(b.vehicleName);
        }
        const av = a.improvementLikelihood ?? -1;
        const bv = b.improvementLikelihood ?? -1;
        if (av !== bv) return mult * (av - bv);
        return (b.longestDistance ?? -1) - (a.longestDistance ?? -1);
      });

    const hasActiveFilters =
      this.minDistance !== '' ||
      this.maxDistance !== '' ||
      this.likelihoodFilter !== 'any' ||
      this.includeUnattempted;

    return html`
      <nav class="breadcrumb" aria-label="Breadcrumb">
        <a href="#/stages">Stages</a>
        <span aria-hidden="true">/</span>
        <span aria-current="page">${stage.name}</span>
      </nav>

      <div class="page-header">
        <div>
          <h1 class="page-title">${stage.name}</h1>
          <div class="meta-line" style="margin-block-start: var(--space-2)">
            <span>ID: <span class="mono">${stage.id}</span></span>
            <span class="meta-sep" aria-hidden="true">·</span>
            <span>Purchased: ${formatDateTime(stage.purchasedAt)}</span>
          </div>
        </div>
        <div class="actions-row">
          <button
            type="button"
            class="btn btn-secondary"
            @click=${() => this.openEditStage(stage)}
          >
            Edit Stage
          </button>
          <button type="button" class="btn btn-primary" @click=${() => this.openLogRun()}>
            Log Run
          </button>
        </div>
      </div>

      <section aria-label="Stage summary statistics">
        <div class="kpi-grid">
          <div class="kpi-card">
            <span class="kpi-label">Total Distance Travelled</span>
            <span class="kpi-value">${formatDistance(stats.totalDistance)}</span>
            <span class="kpi-sub">Across ${formatNumber(stats.runCount)} logged runs</span>
          </div>
          <div class="kpi-card">
            <span class="kpi-label">Maximum Longest Distance</span>
            <span class="kpi-value">${formatDistance(stats.maxLongestDistance)}</span>
            <span class="kpi-sub">Best single-vehicle record</span>
          </div>
          <div class="kpi-card">
            <span class="kpi-label">Minimum Longest Distance</span>
            <span class="kpi-value">${formatDistance(stats.minLongestDistance)}</span>
            <span class="kpi-sub">Lowest vehicle personal best</span>
          </div>
          <div class="kpi-card">
            <span class="kpi-label">Average Longest Distance</span>
            <span class="kpi-value">${formatDistance(stats.avgLongestDistance)}</span>
            <span class="kpi-sub">Across ${formatNumber(stats.comboCount)} attempted vehicles</span>
          </div>
        </div>
      </section>

      <section class="section-block" aria-labelledby="stage-vehicles-heading">
        <div class="section-header">
          <div>
            <h2 class="section-title" id="stage-vehicles-heading">Vehicle Performance</h2>
            <p class="section-meta">
              Sort or filter vehicles by longest distance travelled and likelihood of future improvement.
            </p>
          </div>
        </div>

        <div class="filter-bar" role="region" aria-label="Filter vehicle performance table">
          <div class="field field-compact">
            <label for="sd-min-dist">Min longest distance (m)</label>
            <input
              id="sd-min-dist"
              type="number"
              min="0"
              step="100"
              inputmode="numeric"
              placeholder="0"
              .value=${this.minDistance}
              @input=${(e: Event) => (this.minDistance = (e.target as HTMLInputElement).value)}
            />
          </div>

          <div class="field field-compact">
            <label for="sd-max-dist">Max longest distance (m)</label>
            <input
              id="sd-max-dist"
              type="number"
              min="0"
              step="100"
              inputmode="numeric"
              placeholder="Any"
              .value=${this.maxDistance}
              @input=${(e: Event) => (this.maxDistance = (e.target as HTMLInputElement).value)}
            />
          </div>

          <div class="field field-compact">
            <label for="sd-likelihood">Improvement likelihood</label>
            <select
              id="sd-likelihood"
              .value=${this.likelihoodFilter}
              @change=${(e: Event) => (this.likelihoodFilter = (e.target as HTMLSelectElement).value)}
            >
              <option value="any">Any (0–5)</option>
              ${LIKELIHOOD_VALUES.map(
                (val) => html`<option value=${val}>${val} · ${LIKELIHOOD_LABELS[val]}</option>`,
              )}
            </select>
          </div>

          ${this.likelihoodFilter !== 'any'
            ? html`
                <div class="field">
                  <span class="field-label" id="sd-like-mode">Match</span>
                  <div class="segmented" role="group" aria-labelledby="sd-like-mode">
                    <button
                      type="button"
                      aria-pressed=${this.likelihoodMode === 'min' ? 'true' : 'false'}
                      @click=${() => (this.likelihoodMode = 'min')}
                    >
                      At least
                    </button>
                    <button
                      type="button"
                      aria-pressed=${this.likelihoodMode === 'exact' ? 'true' : 'false'}
                      @click=${() => (this.likelihoodMode = 'exact')}
                    >
                      Exact
                    </button>
                  </div>
                </div>
              `
            : nothing}

          <label class="checkbox-row" for="sd-unattempted">
            <input
              id="sd-unattempted"
              type="checkbox"
              .checked=${this.includeUnattempted}
              @change=${(e: Event) =>
                (this.includeUnattempted = (e.target as HTMLInputElement).checked)}
            />
            Include unattempted vehicles
          </label>

          ${hasActiveFilters
            ? html`
                <button type="button" class="btn btn-ghost btn-sm" @click=${this.resetFilters}>
                  Reset Filters
                </button>
              `
            : nothing}
        </div>

        <p class="section-meta" role="status" aria-live="polite" style="margin-block-end: var(--space-3)">
          Showing ${filteredRows.length} ${filteredRows.length === 1 ? 'vehicle' : 'vehicles'}
        </p>

        ${filteredRows.length === 0
          ? html`
              <div class="empty-state">
                <h3>No matching vehicle records</h3>
                <p>
                  ${stats.runCount === 0
                    ? `No runs have been logged on ${stage.name} yet.`
                    : 'Adjust your distance or likelihood filters, or include unattempted vehicles.'}
                </p>
                <div class="actions-row" style="justify-content: center">
                  ${hasActiveFilters
                    ? html`
                        <button type="button" class="btn btn-secondary" @click=${this.resetFilters}>
                          Reset Filters
                        </button>
                      `
                    : nothing}
                  <button type="button" class="btn btn-primary" @click=${() => this.openLogRun()}>
                    Log Run on ${stage.name}
                  </button>
                </div>
              </div>
            `
          : html`
              <div class="table-wrap">
                <table aria-label="Vehicles performance on ${stage.name}">
                  <thead>
                    <tr>
                      <th scope="col" aria-sort=${this.getAriaSort('vehicleName')}>
                        <button type="button" class="sort-btn" @click=${() => this.toggleSort('vehicleName')}>
                          Vehicle Name
                          ${renderSortIcon(this.sortKey === 'vehicleName', this.sortDir)}
                        </button>
                      </th>
                      <th scope="col" class="num" aria-sort=${this.getAriaSort('longestDistance')}>
                        <button type="button" class="sort-btn" @click=${() => this.toggleSort('longestDistance')}>
                          Longest Distance Travelled
                          ${renderSortIcon(this.sortKey === 'longestDistance', this.sortDir)}
                        </button>
                      </th>
                      <th scope="col" aria-sort=${this.getAriaSort('improvementLikelihood')}>
                        <button type="button" class="sort-btn" @click=${() => this.toggleSort('improvementLikelihood')}>
                          Likelihood of Future Improvement
                          ${renderSortIcon(this.sortKey === 'improvementLikelihood', this.sortDir)}
                        </button>
                      </th>
                      <th scope="col" class="num">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${filteredRows.map(
                      (row) => html`
                        <tr>
                          <td>
                            <a class="entity-link" href="#/vehicles/${row.vehicleId}">
                              ${row.vehicleName}
                            </a>
                            ${row.upgradedAfterLastRun
                              ? html`
                                  <div style="font-size: 0.75rem; color: var(--positive)">
                                    Upgraded since last run
                                  </div>
                                `
                              : nothing}
                          </td>
                          <td class="num">${formatDistance(row.longestDistance)}</td>
                          <td>${renderLikelihoodMeter(row.improvementLikelihood)}</td>
                          <td class="num">
                            <button
                              type="button"
                              class="btn btn-secondary btn-sm"
                              @click=${() => this.openLogRun(row.vehicleId)}
                            >
                              Log Run
                            </button>
                          </td>
                        </tr>
                      `,
                    )}
                  </tbody>
                </table>
              </div>
            `}
      </section>

      ${stageRuns.length > 0
        ? html`
            <section class="section-block" aria-label="Stage run history">
              <details class="disclosure">
                <summary>Logged Run History on ${stage.name} (${stageRuns.length})</summary>
                <div class="disclosure-body">
                  <div class="table-wrap" style="border: none">
                    <table aria-label="Run log entries on ${stage.name}">
                      <thead>
                        <tr>
                          <th scope="col">Date &amp; Time</th>
                          <th scope="col">Vehicle</th>
                          <th scope="col" class="num">Distance</th>
                          <th scope="col">Failure</th>
                          <th scope="col">Likelihood</th>
                          <th scope="col" class="num">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        ${stageRuns.map(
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
                              <td class="num">${formatDistance(evt.distance)}</td>
                              <td>${evt.failureReason}${evt.driverError ? ' · Driver error' : ''}</td>
                              <td>${renderLikelihoodMeter(evt.improvementLikelihood)}</td>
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
                </div>
              </details>
            </section>
          `
        : nothing}
    `;
  }
}
