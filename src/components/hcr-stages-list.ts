import { LitElement, html } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { sharedStyles } from '../styles/shared-styles';
import type { RunEvent, Stage } from '../types/models';
import { computeStageStats } from '../utils/stats';
import { formatDateShort, formatDistance } from '../utils/format';
import { renderSortIcon } from './render-helpers';

type StageSortKey = 'name' | 'totalDistance' | 'maxLongest' | 'minLongest' | 'avgLongest' | 'vehiclesRun';
type StageFilter = 'all' | 'purchased' | 'with-runs';

@customElement('hcr-stages-list')
export class HcrStagesList extends LitElement {
  static styles = [sharedStyles];

  @property({ attribute: false }) stages: Stage[] = [];
  @property({ attribute: false }) events: RunEvent[] = [];

  @state() private search = '';
  @state() private filterMode: StageFilter = 'all';
  @state() private sortKey: StageSortKey = 'totalDistance';
  @state() private sortDir: 'asc' | 'desc' = 'desc';

  private toggleSort(key: StageSortKey): void {
    if (this.sortKey === key) {
      this.sortDir = this.sortDir === 'asc' ? 'desc' : 'asc';
    } else {
      this.sortKey = key;
      this.sortDir = key === 'name' ? 'asc' : 'desc';
    }
  }

  private openAddStage(): void {
    this.dispatchEvent(
      new CustomEvent('hcr-open-entity-dialog', {
        detail: { kind: 'stage' },
        bubbles: true,
        composed: true,
      }),
    );
  }

  private getAriaSort(key: StageSortKey): 'ascending' | 'descending' | 'none' {
    if (this.sortKey !== key) return 'none';
    return this.sortDir === 'asc' ? 'ascending' : 'descending';
  }

  render() {
    const query = this.search.trim().toLowerCase();

    const rows = this.stages
      .map((stage) => ({
        stage,
        stats: computeStageStats(stage.id, this.events),
      }))
      .filter(({ stage, stats }) => {
        if (query && !stage.name.toLowerCase().includes(query) && !stage.id.includes(query)) {
          return false;
        }
        if (this.filterMode === 'purchased' && stage.purchasedAt === null) return false;
        if (this.filterMode === 'with-runs' && stats.runCount === 0) return false;
        return true;
      })
      .sort((a, b) => {
        const mult = this.sortDir === 'asc' ? 1 : -1;
        if (this.sortKey === 'name') {
          return mult * a.stage.name.localeCompare(b.stage.name);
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
            case 'vehiclesRun':
              return item.stats.comboCount;
            default:
              return 0;
          }
        };
        const diff = getVal(a) - getVal(b);
        return diff !== 0 ? mult * diff : a.stage.name.localeCompare(b.stage.name);
      });

    return html`
      <div class="page-header">
        <div>
          <h1 class="page-title">Stages</h1>
          <p class="page-subtitle">
            Compare total, maximum, minimum, and average longest distances across all vehicles for each stage. Select any stage to inspect its vehicle breakdown.
          </p>
        </div>
        <button type="button" class="btn btn-primary" @click=${this.openAddStage}>
          Add Stage
        </button>
      </div>

      <div class="filter-bar" role="search" aria-label="Filter stages">
        <div class="field field-grow">
          <label for="stage-search">Search stages</label>
          <input
            id="stage-search"
            type="search"
            placeholder="Filter by stage name..."
            .value=${this.search}
            @input=${(e: Event) => (this.search = (e.target as HTMLInputElement).value)}
          />
        </div>

        <div class="field">
          <span class="field-label" id="stage-filter-label">Show</span>
          <div class="segmented" role="group" aria-labelledby="stage-filter-label">
            ${(
              [
                ['all', 'All'],
                ['purchased', 'Unlocked'],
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
        Showing ${rows.length} of ${this.stages.length} stages
      </p>

      ${rows.length === 0
        ? html`
            <div class="empty-state">
              <h3>No matching stages</h3>
              <p>Try clearing your filter or add a new stage to your catalog.</p>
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
                <button type="button" class="btn btn-primary" @click=${this.openAddStage}>
                  Add Stage
                </button>
              </div>
            </div>
          `
        : html`
            <div class="table-wrap">
              <table aria-label="Stages statistics table">
                <thead>
                  <tr>
                    <th scope="col" aria-sort=${this.getAriaSort('name')}>
                      <button type="button" class="sort-btn" @click=${() => this.toggleSort('name')}>
                        Stage Name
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
                    <th scope="col" class="num" aria-sort=${this.getAriaSort('vehiclesRun')}>
                      <button type="button" class="sort-btn" @click=${() => this.toggleSort('vehiclesRun')}>
                        Vehicles
                        ${renderSortIcon(this.sortKey === 'vehiclesRun', this.sortDir)}
                      </button>
                    </th>
                    <th scope="col">Purchased</th>
                  </tr>
                </thead>
                <tbody>
                  ${rows.map(
                    ({ stage, stats }) => html`
                      <tr>
                        <td>
                          <a class="entity-link" href="#/stages/${stage.id}">
                            ${stage.name}
                          </a>
                        </td>
                        <td class="num">${stats.runCount > 0 ? formatDistance(stats.totalDistance) : '—'}</td>
                        <td class="num">${formatDistance(stats.maxLongestDistance)}</td>
                        <td class="num">${formatDistance(stats.minLongestDistance)}</td>
                        <td class="num">${formatDistance(stats.avgLongestDistance)}</td>
                        <td class="num">${stats.comboCount}</td>
                        <td style="font-size: 0.8125rem; color: var(--text-secondary); white-space: nowrap">
                          ${stage.purchasedAt ? formatDateShort(stage.purchasedAt) : 'Not unlocked'}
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
