import { LitElement, css, html, nothing } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import { sharedStyles } from '../styles/shared-styles';
import type { RunEvent, Stage, Vehicle } from '../types/models';
import {
  computeGlobalStats,
  computeImprovementTargets,
} from '../utils/stats';
import {
  formatDateTime,
  formatDistance,
  formatNumber,
} from '../utils/format';
import { renderLikelihoodMeter } from './render-helpers';

@customElement('hcr-overview')
export class HcrOverview extends LitElement {
  static styles = [
    sharedStyles,
    css`
      .split-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
        gap: var(--space-5);
      }

      .stat-list {
        list-style: none;
        margin: 0;
        padding: 0;
        display: flex;
        flex-direction: column;
      }

      .stat-list li {
        display: flex;
        align-items: baseline;
        justify-content: space-between;
        gap: var(--space-4);
        padding: 0.7rem 0;
        border-block-end: 1px solid var(--border-hairline);
        font-size: 0.9375rem;
      }

      .stat-list li:last-child {
        border-block-end: none;
      }

      .stat-list-label {
        color: var(--text-secondary);
      }

      .bar-track {
        inline-size: 100%;
        block-size: 6px;
        border-radius: 3px;
        background: var(--bg-subtle);
        overflow: hidden;
        margin-block-start: var(--space-2);
      }

      .bar-fill {
        block-size: 100%;
        background: var(--accent-bg);
      }

      .reason-text {
        font-size: 0.8125rem;
        color: var(--text-secondary);
      }
    `,
  ];

  @property({ attribute: false }) vehicles: Vehicle[] = [];
  @property({ attribute: false }) stages: Stage[] = [];
  @property({ attribute: false }) events: RunEvent[] = [];

  private openLogRun(vehicleId?: string, stageId?: string): void {
    this.dispatchEvent(
      new CustomEvent('hcr-open-run-dialog', {
        detail: { vehicleId, stageId },
        bubbles: true,
        composed: true,
      }),
    );
  }

  render() {
    const stats = computeGlobalStats(this.vehicles, this.stages, this.events);
    const topTargets = computeImprovementTargets(this.vehicles, this.stages, this.events).slice(0, 6);
    const recentRuns = this.events.slice(0, 6);
    const vehicleMap = new Map(this.vehicles.map((v) => [v.id, v.name]));
    const stageMap = new Map(this.stages.map((s) => [s.id, s.name]));

    const coveragePct =
      stats.totalPossibleCombos > 0
        ? Math.round((stats.combosAttempted / stats.totalPossibleCombos) * 100)
        : 0;

    return html`
      <div class="page-header">
        <div>
          <h1 class="page-title">Global Statistics</h1>
          <p class="page-subtitle">
            All recorded Hill Climb Racing vehicle and stage scores, personal best averages, and prime improvement targets stored locally offline.
          </p>
        </div>
        <div class="actions-row">
          <a href="#/targets" class="btn btn-secondary">All Targets</a>
          <button type="button" class="btn btn-primary" @click=${() => this.openLogRun()}>
            Log Run
          </button>
        </div>
      </div>

      <section aria-label="Key global metrics">
        <div class="kpi-grid">
          <div class="kpi-card">
            <span class="kpi-label">Total Distance Travelled</span>
            <span class="kpi-value">${formatDistance(stats.totalDistance)}</span>
            <span class="kpi-sub">
              ${formatNumber(stats.totalRuns)} logged runs · ${formatDistance(stats.totalRecordDistance)} combined records
            </span>
          </div>

          <div class="kpi-card">
            <span class="kpi-label">Overall Longest Run</span>
            <span class="kpi-value">
              ${stats.overallLongestRun ? formatDistance(stats.overallLongestRun.distance) : '—'}
            </span>
            <span class="kpi-sub">
              ${stats.overallLongestRun
                ? html`
                    <a class="entity-link" href="#/vehicles/${stats.overallLongestRun.vehicleId}">
                      ${stats.overallLongestRun.vehicleName}
                    </a>
                    on
                    <a class="entity-link" href="#/stages/${stats.overallLongestRun.stageId}">
                      ${stats.overallLongestRun.stageName}
                    </a>
                  `
                : 'No runs logged yet'}
            </span>
          </div>

          <div class="kpi-card">
            <span class="kpi-label">Average Personal Best</span>
            <span class="kpi-value">${formatDistance(stats.avgPersonalBest)}</span>
            <span class="kpi-sub">
              Across ${formatNumber(stats.combosAttempted)} of ${formatNumber(stats.totalPossibleCombos)} combos (${coveragePct}%)
            </span>
          </div>

          <div class="kpi-card">
            <span class="kpi-label">High Improvement Targets</span>
            <span class="kpi-value">${formatNumber(stats.highOpportunityCount)}</span>
            <span class="kpi-sub">
              Combos rated 4–5 / 5 likelihood · ${stats.vehiclesFullyUpgraded} maxed vehicles
            </span>
          </div>
        </div>
      </section>

      <section class="section-block" aria-labelledby="targets-heading">
        <div class="section-header">
          <div>
            <h2 class="section-title" id="targets-heading">Best Combinations to Improve Next</h2>
            <p class="section-meta">
              Ranked by likelihood rating, driver errors on record runs, post-run upgrades, and gap below stage averages.
            </p>
          </div>
          <a href="#/targets" class="entity-link">Open Target Finder</a>
        </div>

        ${topTargets.length === 0
          ? html`
              <div class="empty-state">
                <h3>No runs recorded yet</h3>
                <p>Log your first vehicle and stage score to start tracking personal bests and spotting improvement targets.</p>
                <button type="button" class="btn btn-primary" @click=${() => this.openLogRun()}>
                  Log First Run
                </button>
              </div>
            `
          : html`
              <div class="table-wrap">
                <table aria-label="Top vehicle and stage combinations to improve">
                  <thead>
                    <tr>
                      <th scope="col">Vehicle</th>
                      <th scope="col">Stage</th>
                      <th scope="col" class="num">Longest Distance</th>
                      <th scope="col">Likelihood</th>
                      <th scope="col">Why Target</th>
                      <th scope="col" class="num">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${topTargets.map(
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
                          <td>${renderLikelihoodMeter(row.improvementLikelihood)}</td>
                          <td class="reason-text">${row.reasons.join(' · ')}</td>
                          <td class="num">
                            <button
                              type="button"
                              class="btn btn-secondary btn-sm"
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
      </section>

      <section class="section-block split-grid" aria-label="Garage progress and run breakdown">
        <div class="surface-padded">
          <h2 class="section-title" style="margin-block-end: var(--space-3)">Garage &amp; Map Progress</h2>
          <ul class="stat-list">
            <li>
              <span class="stat-list-label">Vehicles owned</span>
              <span class="mono">${stats.vehiclesOwned} / ${stats.totalVehicles}</span>
            </li>
            <li>
              <span class="stat-list-label">Vehicles fully upgraded</span>
              <span class="mono">${stats.vehiclesFullyUpgraded} / ${stats.totalVehicles}</span>
            </li>
            <li>
              <span class="stat-list-label">Stages unlocked</span>
              <span class="mono">${stats.stagesOwned} / ${stats.totalStages}</span>
            </li>
            <li>
              <span class="stat-list-label">Driver error runs</span>
              <span class="mono">
                ${stats.driverErrorCount}
                ${stats.totalRuns > 0
                  ? ` (${Math.round((stats.driverErrorCount / stats.totalRuns) * 100)}%)`
                  : ''}
              </span>
            </li>
          </ul>

          <div style="margin-block-start: var(--space-4)">
            <div class="meta-line" style="justify-content: space-between">
              <span>Failure breakdown</span>
              <span class="mono">${stats.totalRuns} runs</span>
            </div>
            ${(['Driver down', 'Out of fuel', 'Both driver down and out of fuel'] as const).map(
              (reason) => {
                const count = stats.failureBreakdown[reason] ?? 0;
                const pct = stats.totalRuns > 0 ? Math.round((count / stats.totalRuns) * 100) : 0;
                return html`
                  <div style="margin-block-start: var(--space-3)">
                    <div class="meta-line" style="justify-content: space-between; font-size: 0.8125rem">
                      <span>${reason}</span>
                      <span class="mono">${count} (${pct}%)</span>
                    </div>
                    <div class="bar-track" aria-hidden="true">
                      <div class="bar-fill" style="inline-size: ${pct}%"></div>
                    </div>
                  </div>
                `;
              },
            )}
          </div>
        </div>

        <div class="surface-padded">
          <h2 class="section-title" style="margin-block-end: var(--space-3)">Cumulative Run Counters</h2>
          <ul class="stat-list">
            <li>
              <span class="stat-list-label">Coins collected</span>
              <span class="mono">${formatNumber(stats.totalCoins)}</span>
            </li>
            <li>
              <span class="stat-list-label">Diamonds collected</span>
              <span class="mono">${formatNumber(stats.totalDiamonds)}</span>
            </li>
            <li>
              <span class="stat-list-label">Fuel canisters collected</span>
              <span class="mono">${formatNumber(stats.totalFuel)}</span>
            </li>
            <li>
              <span class="stat-list-label">Back flips</span>
              <span class="mono">${formatNumber(stats.totalBackFlips)}</span>
            </li>
            <li>
              <span class="stat-list-label">Front flips</span>
              <span class="mono">${formatNumber(stats.totalFrontFlips)}</span>
            </li>
          </ul>
        </div>
      </section>

      ${recentRuns.length > 0
        ? html`
            <section class="section-block" aria-labelledby="recent-runs-heading">
              <div class="section-header">
                <h2 class="section-title" id="recent-runs-heading">Recent Run Log</h2>
                <a href="#/runs" class="entity-link">View Full Log (${stats.totalRuns})</a>
              </div>
              <div class="table-wrap">
                <table aria-label="Recent run entries">
                  <thead>
                    <tr>
                      <th scope="col">Date &amp; Time</th>
                      <th scope="col">Vehicle</th>
                      <th scope="col">Stage</th>
                      <th scope="col" class="num">Distance</th>
                      <th scope="col">Failure Reason</th>
                      <th scope="col">Likelihood</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${recentRuns.map(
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
                          <td>
                            ${evt.failureReason}${evt.driverError ? ' · Driver error' : ''}
                          </td>
                          <td>${renderLikelihoodMeter(evt.improvementLikelihood)}</td>
                        </tr>
                      `,
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          `
        : nothing}
    `;
  }
}
