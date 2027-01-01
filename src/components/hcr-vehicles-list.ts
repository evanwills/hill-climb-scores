import { LitElement, html } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { sharedStyles } from '../styles/shared-styles';
import type { RunEvent, Vehicle } from '../types/models';
import { computeVehicleStats } from '../utils/stats';
import { formatDateShort, formatDistance } from '../utils/format';
import { renderSortIcon } from './render-helpers';

type VehicleSortKey = 'name' | 'totalDistance' | 'maxLongest' | 'minLongest' | 'avgLongest' | 'stagesRun';
type OwnershipFilter = 'all' | 'owned' | 'upgraded' | 'with-runs';

@customElement('hcr-vehicles-list')
export class HcrVehiclesList extends LitElement {
  static styles = [sharedStyles];

  @property({ attribute: false }) vehicles: Vehicle[] = [];
  @property({ attribute: false }) events: RunEvent[] = [];

  @state() private search = '';
  @state() private filterMode: OwnershipFilter = 'all';
  @state() private sortKey: VehicleSortKey = 'totalDistance';
  @state() private sortDir: 'asc' | 'desc' = 'desc';

  private toggleSort(key: VehicleSortKey): void {
    if (this.sortKey === key) {
      this.sortDir = this.sortDir === 'asc' ? 'desc' : 'asc';
    } else {
      this.sortKey = key;
      this.sortDir = key === 'name' ? 'asc' : 'desc';
    }
  }

  private openAddVehicle(): void {
    this.dispatchEvent(
      new CustomEvent('hcr-open-entity-dialog', {
        detail: { kind: 'vehicle' },
        bubbles: true,
        composed: true,
      }),
    );
  }

  private getAriaSort(key: VehicleSortKey): 'ascending' | 'descending' | 'none' {
    if (this.sortKey !== key) return 'none';
    return this.sortDir === 'asc' ? 'ascending' : 'descending';
  }

  render() {
    const query = this.search.trim().toLowerCase();

    const rows = this.vehicles
      .map((vehicle) => ({
        vehicle,
        stats: computeVehicleStats(vehicle.id, this.events),
      }))
      .filter(({ vehicle, stats }) => {
        if (query && !vehicle.name.toLowerCase().includes(query) && !vehicle.id.includes(query)) {
          return false;
        }
        if (this.filterMode === 'owned' && vehicle.purchasedAt === null) return false;
        if (this.filterMode === 'upgraded' && vehicle.fullyUpgradedAt === null) return false;
        if (this.filterMode === 'with-runs' && stats.runCount === 0) return false;
        return true;
      })
      .sort((a, b) => {
        const mult = this.sortDir === 'asc' ? 1 : -1;
        if (this.sortKey === 'name') {
          return mult * a.vehicle.name.localeCompare(b.vehicle.name);
        }
        const getVal = (item: typeof a): number => {
          switch (this.sortKey) {
            case 'totalDistance':
              return item.stats.totalDistance;
            case 'maxLongest':
              return item.stats.maxLongestDistance ?? -1;
            case 'minLongest':
              return item.stats.minLongestDistance ?? -1;
            case 'avgLongest':
              return item.stats.avgLongestDistance ?? -1;
            case 'stagesRun':
              return item.stats.comboCount;
            default:
              return 0;
          }
        };
        const diff = getVal(a) - getVal(b);
        return diff !== 0 ? mult * diff : a.vehicle.name.localeCompare(b.vehicle.name);
      });

    return html`
      <div class="page-header">
        <div>
          <h1 class="page-title">Vehicles</h1>
          <p class="page-subtitle">
            Compare total, maximum, minimum, and average longest distances across all stages for each vehicle. Select any vehicle to inspect and filter its stage breakdown.
          </p>
        </div>
        <button type="button" class="btn btn-primary" @click=${this.openAddVehicle}>
          Add Vehicle
        </button>
      </div>

      <div class="filter-bar" role="search" aria-label="Filter vehicles">
        <div class="field field-grow">
          <label for="vehicle-search">Search vehicles</label>
          <input
            id="vehicle-search"
            type="search"
            placeholder="Filter by vehicle name..."
            .value=${this.search}
            @input=${(e: Event) => (this.search = (e.target as HTMLInputElement).value)}
          />
        </div>

        <div class="field">
          <span class="field-label" id="vehicle-filter-label">Show</span>
          <div class="segmented" role="group" aria-labelledby="vehicle-filter-label">
            ${(
              [
                ['all', 'All'],
                ['owned', 'Owned'],
                ['upgraded', 'Maxed'],
                ['with-runs', 'With Runs'],
              ] as const
            ).map(
              ([val, label]) => html`
                <button
                  type="button"
                  aria-pressed=${this.filterMode === val ? 'true' : 'false'}
                  @click=${() => (this.filterMode = val)}
                >
                  ${label}
                </button>
              `,
            )}
          </div>
        </div>
      </div>

      <p class="section-meta" role="status" aria-live="polite" style="margin-block-end: var(--space-3)">
        Showing ${rows.length} of ${this.vehicles.length} vehicles
      </p>

      ${rows.length === 0
        ? html`
            <div class="empty-state">
              <h3>No matching vehicles</h3>
              <p>Try clearing your search filter or add a custom vehicle to your garage.</p>
              <div class="actions-row" style="justify-content: center">
                <button
                  type="button"
                  class="btn btn-secondary"
                  @click=${() => {
                    this.search = '';
                    this.filterMode = 'all';
                  }}
                >
                  Reset Filters
                </button>
                <button type="button" class="btn btn-primary" @click=${this.openAddVehicle}>
                  Add Vehicle
                </button>
              </div>
            </div>
          `
        : html`
            <div class="table-wrap">
              <table aria-label="Vehicles statistics table">
                <thead>
                  <tr>
                    <th scope="col" aria-sort=${this.getAriaSort('name')}>
                      <button type="button" class="sort-btn" @click=${() => this.toggleSort('name')}>
                        Vehicle Name
                        ${renderSortIcon(this.sortKey === 'name', this.sortDir)}
                      </button>
                    </th>
                    <th scope="col" class="num" aria-sort=${this.getAriaSort('totalDistance')}>
                      <button type="button" class="sort-btn" @click=${() => this.toggleSort('totalDistance')}>
                        Total Distance
                        ${renderSortIcon(this.sortKey === 'totalDistance', this.sortDir)}
                      </button>
                    </th>
                    <th scope="col" class="num" aria-sort=${this.getAriaSort('maxLongest')}>
                      <button type="button" class="sort-btn" @click=${() => this.toggleSort('maxLongest')}>
                        Max Longest
                        ${renderSortIcon(this.sortKey === 'maxLongest', this.sortDir)}
                      </button>
                    </th>
                    <th scope="col" class="num" aria-sort=${this.getAriaSort('minLongest')}>
                      <button type="button" class="sort-btn" @click=${() => this.toggleSort('minLongest')}>
                        Min Longest
                        ${renderSortIcon(this.sortKey === 'minLongest', this.sortDir)}
                      </button>
                    </th>
                    <th scope="col" class="num" aria-sort=${this.getAriaSort('avgLongest')}>
                      <button type="button" class="sort-btn" @click=${() => this.toggleSort('avgLongest')}>
                        Avg Longest
                        ${renderSortIcon(this.sortKey === 'avgLongest', this.sortDir)}
                      </button>
                    </th>
                    <th scope="col" class="num" aria-sort=${this.getAriaSort('stagesRun')}>
                      <button type="button" class="sort-btn" @click=${() => this.toggleSort('stagesRun')}>
                        Stages
                        ${renderSortIcon(this.sortKey === 'stagesRun', this.sortDir)}
                      </button>
                    </th>
                    <th scope="col">Status</th>
                  </tr>
                </thead>
                <tbody>
                  ${rows.map(
                    ({ vehicle, stats }) => html`
                      <tr>
                        <td>
                          <a class="entity-link" href="#/vehicles/${vehicle.id}">
                            ${vehicle.name}
                          </a>
                        </td>
                        <td class="num">${stats.runCount > 0 ? formatDistance(stats.totalDistance) : '—'}</td>
                        <td class="num">${formatDistance(stats.maxLongestDistance)}</td>
                        <td class="num">${formatDistance(stats.minLongestDistance)}</td>
                        <td class="num">${formatDistance(stats.avgLongestDistance)}</td>
                        <td class="num">${stats.comboCount}</td>
                        <td style="font-size: 0.8125rem; color: var(--text-secondary); white-space: nowrap">
                          ${vehicle.fullyUpgradedAt
                            ? `Maxed ${formatDateShort(vehicle.fullyUpgradedAt)}`
                            : vehicle.purchasedAt
                              ? `Owned ${formatDateShort(vehicle.purchasedAt)}`
                              : 'Not purchased'}
                        </td>
                      </tr>
                    `,
                  )}
                </tbody>
              </table>
            </div>
          `}
    `;
  }
}
