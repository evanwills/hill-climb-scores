import { LitElement, html, nothing } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { sharedStyles } from '../styles/shared-styles';
import {
  LIKELIHOOD_VALUES,
  type RunEvent,
  type Stage,
  type Vehicle,
} from '../types/models';
import {
  computeImprovementTargets,
  computeUnattemptedOwnedCombos,
} from '../utils/stats';
import { LIKELIHOOD_LABELS, formatDistance } from '../utils/format';
import { renderLikelihoodMeter, renderSortIcon } from './render-helpers';

type TargetSortKey = 'priority' | 'likelihood' | 'longestDistance' | 'gapToStageMax';

@customElement('hcr-targets')
export class HcrTargets extends LitElement {
  static styles = [sharedStyles];

  @property({ attribute: false }) vehicles: Vehicle[] = [];
  @property({ attribute: false }) stages: Stage[] = [];
  @property({ attribute: false }) events: RunEvent[] = [];

  @state() private minLikelihood = 3;
  @state() private maxDistance = '';
  @state() private vehicleFilter = 'all';
  @state() private stageFilter = 'all';
  @state() private driverErrorOnly = false;
  @state() private upgradedSinceRunOnly = false;
  @state() private sortKey: TargetSortKey = 'priority';
  @state() private sortDir: 'asc' | 'desc' = 'desc';

  private toggleSort(key: TargetSortKey): void {
    if (this.sortKey === key) {
      this.sortDir = this.sortDir === 'asc' ? 'desc' : 'asc';
    } else {
      this.sortKey = key;
      this.sortDir = key === 'longestDistance' ? 'asc' : 'desc';
    }
  }

  private getAriaSort(key: TargetSortKey): 'ascending' | 'descending' | 'none' {
    if (this.sortKey !== key) return 'none';
    return this.sortDir === 'asc' ? 'ascending' : 'descending';
  }

  private resetFilters(): void {
    this.minLikelihood = 3;
    this.maxDistance = '';
    this.vehicleFilter = 'all';
    this.stageFilter = 'all';
    this.driverErrorOnly = false;
    this.upgradedSinceRunOnly = false;
  }

  private openLogRun(vehicleId: string, stageId: string): void {
    this.dispatchEvent(
      new CustomEvent('hcr-open-run-dialog', {
        detail: { vehicleId, stageId },
        bubbles: true,
        composed: true,
      }),
    );
  }

  render() {
    const allTargets = computeImprovementTargets(this.vehicles, this.stages, this.events);
    const unattemptedOwned = computeUnattemptedOwnedCombos(this.vehicles, this.stages, this.events);
    const maxDistNum = this.maxDistance.trim() !== '' ? Number(this.maxDistance) : null;

    const filtered = allTargets
      .filter((t) => {
        if ((t.improvementLikelihood ?? 0) < this.minLikelihood) return false;
        if (maxDistNum !== null && Number.isFinite(maxDistNum)) {
          if (t.longestDistance === null || t.longestDistance > maxDistNum) return false;
        }
        if (this.vehicleFilter !== 'all' && t.vehicleId !== this.vehicleFilter) return false;
        if (this.stageFilter !== 'all' && t.stageId !== this.stageFilter) return false;
        if (this.driverErrorOnly && !t.bestRunDriverError) return false;
        if (this.upgradedSinceRunOnly && !t.upgradedAfterLastRun) return false;
        return true;
      })
      .sort((a, b) => {
        const mult = this.sortDir === 'asc' ? 1 : -1;
        switch (this.sortKey) {
          case 'priority':
            return mult * (a.priorityScore - b.priorityScore);
          case 'likelihood':
            return mult * ((a.improvementLikelihood ?? -1) - (b.improvementLikelihood ?? -1));
          case 'longestDistance':
            return mult * ((a.longestDistance ?? -1) - (b.longestDistance ?? -1));
          case 'gapToStageMax':
            return mult * ((a.gapToStageMax ?? -1) - (b.gapToStageMax ?? -1));
        }
      });

    return html`
      <div class="page-header">
        <div>
          <h1 class="page-title">Improvement Targets</h1>
          <p class="page-subtitle">
            Pinpoint vehicle and stage combinations with the most room to beat your personal best—combining your likelihood rating, driver errors, recent upgrades, and gap to stage records.
          </p>
        </div>
      </div>

      <div class="filter-bar" role="region" aria-label="Filter improvement targets">
        <div class="field field-compact">
          <label for="tgt-likelihood">Minimum likelihood</label>
          <select
            id="tgt-likelihood"
            .value=${String(this.minLikelihood)}
            @change=${(e: Event) =>
              (this.minLikelihood = Number((e.target as HTMLSelectElement).value))}
          >
            ${LIKELIHOOD_VALUES.map(
              (val) => html`
                <option value=${val} ?selected=${val === this.minLikelihood}>
                  ${val}+ · ${LIKELIHOOD_LABELS[val]}
                </option>
              `,
            )}
          </select>
        </div>

        <div class="field field-compact">
          <label for="tgt-max-dist">Max longest distance (m)</label>
          <input
            id="tgt-max-dist"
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
          <label for="tgt-vehicle">Vehicle</label>
          <select
            id="tgt-vehicle"
            .value=${this.vehicleFilter}
            @change=${(e: Event) => (this.vehicleFilter = (e.target as HTMLSelectElement).value)}
          >
            <option value="all">All vehicles</option>
            ${this.vehicles.map((v) => html`<option value=${v.id}>${v.name}</option>`)}
          </select>
        </div>

        <div class="field field-compact">
          <label for="tgt-stage">Stage</label>
          <select
            id="tgt-stage"
            .value=${this.stageFilter}
            @change=${(e: Event) => (this.stageFilter = (e.target as HTMLSelectElement).value)}
          >
            <option value="all">All stages</option>
            ${this.stages.map((s) => html`<option value=${s.id}>${s.name}</option>`)}
          </select>
        </div>

        <label class="checkbox-row" for="tgt-driver-error">
          <input
            id="tgt-driver-error"
            type="checkbox"
            .checked=${this.driverErrorOnly}
            @change=${(e: Event) =>
              (this.driverErrorOnly = (e.target as HTMLInputElement).checked)}
          />
          Driver error on record run
        </label>

        <label class="checkbox-row" for="tgt-upgraded">
          <input
            id="tgt-upgraded"
            type="checkbox"
            .checked=${this.upgradedSinceRunOnly}
            @change=${(e: Event) =>
              (this.upgradedSinceRunOnly = (e.target as HTMLInputElement).checked)}
          />
          Upgraded since last run
        </label>

        <button type="button" class="btn btn-ghost btn-sm" @click=${this.resetFilters}>
          Reset Filters
        </button>
      </div>

      <p class="section-meta" role="status" aria-live="polite" style="margin-block-end: var(--space-3)">
        Showing ${filtered.length} target ${filtered.length === 1 ? 'combination' : 'combinations'}
      </p>

      ${filtered.length === 0
        ? html`
            <div class="empty-state">
              <h3>No combinations match these criteria</h3>
              <p>Lower the minimum likelihood threshold or clear filters to review more vehicle and stage pairs.</p>
              <button type="button" class="btn btn-secondary" @click=${this.resetFilters}>
                Reset Filters
              </button>
            </div>
          `
        : html`
            <div class="table-wrap">
              <table aria-label="Ranked improvement target combinations">
                <thead>
                  <tr>
                    <th scope="col">Vehicle</th>
                    <th scope="col">Stage</th>
                    <th scope="col" class="num" aria-sort=${this.getAriaSort('longestDistance')}>
                      <button type="button" class="sort-btn" @click=${() => this.toggleSort('longestDistance')}>
                        Longest Distance
                        ${renderSortIcon(this.sortKey === 'longestDistance', this.sortDir)}
                      </button>
                    </th>
                    <th scope="col" class="num" aria-sort=${this.getAriaSort('gapToStageMax')}>
                      <button type="button" class="sort-btn" @click=${() => this.toggleSort('gapToStageMax')}>
                        Gap to Stage Best
                        ${renderSortIcon(this.sortKey === 'gapToStageMax', this.sortDir)}
                      </button>
                    </th>
                    <th scope="col" aria-sort=${this.getAriaSort('likelihood')}>
                      <button type="button" class="sort-btn" @click=${() => this.toggleSort('likelihood')}>
                        Likelihood
                        ${renderSortIcon(this.sortKey === 'likelihood', this.sortDir)}
                      </button>
                    </th>
                    <th scope="col" aria-sort=${this.getAriaSort('priority')}>
                      <button type="button" class="sort-btn" @click=${() => this.toggleSort('priority')}>
                        Signals
                        ${renderSortIcon(this.sortKey === 'priority', this.sortDir)}
                      </button>
                    </th>
                    <th scope="col" class="num">Action</th>
                  </tr>
                </thead>
                <tbody>
                  ${filtered.map(
                    (row) => html`
                      <tr>
                        <td>
                          <a class="entity-link" href="#/vehicles/${row.vehicleId}">
                            ${row.vehicleName}
                          </a>
                        </td>
                        <td>
                          <a class="entity-link" href="#/stages/${row.stageId}">
                            ${row.stageName}
                          </a>
                        </td>
                        <td class="num">${formatDistance(row.longestDistance)}</td>
                        <td class="num">
                          ${row.gapToStageMax && row.gapToStageMax > 0
                            ? `+${formatDistance(row.gapToStageMax)}`
                            : 'Stage best'}
                        </td>
                        <td>${renderLikelihoodMeter(row.improvementLikelihood)}</td>
                        <td style="font-size: 0.8125rem; color: var(--text-secondary)">
                          ${row.reasons.join(' · ')}
                        </td>
                        <td class="num">
                          <button
                            type="button"
                            class="btn btn-primary btn-sm"
                            @click=${() => this.openLogRun(row.vehicleId, row.stageId)}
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

      ${unattemptedOwned.length > 0
        ? html`
            <section class="section-block" aria-label="Unattempted owned combinations">
              <details class="disclosure">
                <summary>
                  Unattempted Owned Combinations (${unattemptedOwned.length})
                </summary>
                <div class="disclosure-body">
                  <p class="section-meta" style="margin-block-end: var(--space-4)">
                    Owned vehicles and unlocked stages with no recorded runs yet — instant baseline opportunities.
                  </p>
                  <div class="table-wrap" style="border: none">
                    <table aria-label="Unattempted owned vehicle and stage pairs">
                      <thead>
                        <tr>
                          <th scope="col">Vehicle</th>
                          <th scope="col">Stage</th>
                          <th scope="col">Vehicle Upgrade State</th>
                          <th scope="col" class="num">Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        ${unattemptedOwned.slice(0, 40).map(
                          ({ vehicle, stage }) => html`
                            <tr>
                              <td>
                                <a class="entity-link" href="#/vehicles/${vehicle.id}">
                                  ${vehicle.name}
                                </a>
                              </td>
                              <td>
                                <a class="entity-link" href="#/stages/${stage.id}">
                                  ${stage.name}
                                </a>
                              </td>
                              <td style="font-size: 0.8125rem; color: var(--text-secondary)">
                                ${vehicle.fullyUpgradedAt ? 'Fully upgraded' : 'Owned'}
                              </td>
                              <td class="num">
                                <button
                                  type="button"
                                  class="btn btn-secondary btn-sm"
                                  @click=${() => this.openLogRun(vehicle.id, stage.id)}
                                >
                                  Log First Run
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
