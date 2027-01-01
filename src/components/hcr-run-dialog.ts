import { LitElement, css, html, nothing } from 'lit';
import { customElement, property, query, state } from 'lit/decorators.js';
import { sharedStyles } from '../styles/shared-styles';
import {
  FAILURE_REASONS,
  LIKELIHOOD_VALUES,
  type FailureReason,
  type ImprovementLikelihood,
  type RunEvent,
  type Stage,
  type Vehicle,
} from '../types/models';
import { createEventId } from '../db/database';
import {
  LIKELIHOOD_LABELS,
  currentDateTimeLocalValue,
  fromDateTimeLocalValue,
  toDateTimeLocalValue,
} from '../utils/format';

export interface RunDialogOptions {
  event?: RunEvent;
  vehicleId?: string;
  stageId?: string;
}

@customElement('hcr-run-dialog')
export class HcrRunDialog extends LitElement {
  static styles = [
    sharedStyles,
    css`
      .likelihood-group {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(92px, 1fr));
        gap: var(--space-2);
      }

      .likelihood-option {
        position: relative;
      }

      .likelihood-option input {
        position: absolute;
        opacity: 0;
        pointer-events: none;
      }

      .likelihood-option label {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 2px;
        min-block-size: 52px;
        padding: 0.4rem 0.5rem;
        border: 1px solid var(--border-strong);
        border-radius: var(--radius-sm);
        background: var(--bg-surface);
        color: var(--text-secondary);
        cursor: pointer;
        text-align: center;
        font-weight: 500;
        transition:
          border-color var(--dur-fast) var(--ease-out),
          background-color var(--dur-fast) var(--ease-out),
          color var(--dur-fast) var(--ease-out);
      }

      .likelihood-option input:checked + label {
        border-color: var(--accent-bg);
        background: var(--accent-soft);
        color: var(--text-primary);
        font-weight: 700;
      }

      .likelihood-option input:focus-visible + label {
        outline: 2.5px solid var(--focus-ring);
        outline-offset: 2px;
      }

      .likelihood-num {
        font-family: var(--font-mono);
        font-size: 1rem;
        font-weight: 700;
      }

      .likelihood-caption {
        font-size: 0.72rem;
        line-height: 1.1;
      }
    `,
  ];

  @property({ attribute: false }) vehicles: Vehicle[] = [];
  @property({ attribute: false }) stages: Stage[] = [];

  @query('dialog') private dialog!: HTMLDialogElement;

  @state() private editingId: string | null = null;
  @state() private timestamp = currentDateTimeLocalValue();
  @state() private vehicleId = '';
  @state() private stageId = '';
  @state() private distance = '';
  @state() private failureReason: FailureReason = 'Driver down';
  @state() private driverError = false;
  @state() private improvementLikelihood: ImprovementLikelihood = 3;
  @state() private coinsCollected = '';
  @state() private diamondsCollected = '';
  @state() private fuelCollected = '';
  @state() private backFlips = '';
  @state() private frontFlips = '';
  @state() private errorMessage = '';

  public open(options: RunDialogOptions = {}): void {
    this.errorMessage = '';

    if (options.event) {
      const e = options.event;
      this.editingId = e.id;
      this.timestamp = toDateTimeLocalValue(e.timestamp);
      this.vehicleId = e.vehicleId;
      this.stageId = e.stageId;
      this.distance = String(e.distance);
      this.failureReason = e.failureReason;
      this.driverError = e.driverError;
      this.improvementLikelihood = e.improvementLikelihood;
      this.coinsCollected = e.coinsCollected !== null ? String(e.coinsCollected) : '';
      this.diamondsCollected = e.diamondsCollected !== null ? String(e.diamondsCollected) : '';
      this.fuelCollected = e.fuelCollected !== null ? String(e.fuelCollected) : '';
      this.backFlips = e.backFlips !== null ? String(e.backFlips) : '';
      this.frontFlips = e.frontFlips !== null ? String(e.frontFlips) : '';
    } else {
      this.editingId = null;
      this.timestamp = currentDateTimeLocalValue();
      this.vehicleId = options.vehicleId ?? this.vehicles[0]?.id ?? '';
      this.stageId = options.stageId ?? this.stages[0]?.id ?? '';
      this.distance = '';
      this.failureReason = 'Driver down';
      this.driverError = false;
      this.improvementLikelihood = 3;
      this.coinsCollected = '';
      this.diamondsCollected = '';
      this.fuelCollected = '';
      this.backFlips = '';
      this.frontFlips = '';
    }

    this.dialog.showModal();
  }

  public close(): void {
    this.dialog.close();
  }

  private parseOptionalInt(val: string): number | null {
    const trimmed = val.trim();
    if (!trimmed) return null;
    const n = Number(trimmed);
    if (!Number.isFinite(n) || n < 0) return null;
    return Math.round(n);
  }

  private handleSubmit(e: Event): void {
    e.preventDefault();
    this.errorMessage = '';

    if (!this.vehicleId) {
      this.errorMessage = 'Please select a vehicle.';
      return;
    }
    if (!this.stageId) {
      this.errorMessage = 'Please select a stage.';
      return;
    }

    const parsedDistance = Number(this.distance);
    if (!this.distance.trim() || !Number.isFinite(parsedDistance) || parsedDistance < 0) {
      this.errorMessage = 'Please enter a valid distance travelled in meters (0 or greater).';
      return;
    }

    const isoTimestamp = fromDateTimeLocalValue(this.timestamp) ?? new Date().toISOString();

    const eventData: RunEvent = {
      id: this.editingId ?? createEventId(),
      timestamp: isoTimestamp,
      vehicleId: this.vehicleId,
      stageId: this.stageId,
      distance: Math.round(parsedDistance),
      failureReason: this.failureReason,
      driverError: this.driverError,
      improvementLikelihood: this.improvementLikelihood,
      coinsCollected: this.parseOptionalInt(this.coinsCollected),
      diamondsCollected: this.parseOptionalInt(this.diamondsCollected),
      fuelCollected: this.parseOptionalInt(this.fuelCollected),
      backFlips: this.parseOptionalInt(this.backFlips),
      frontFlips: this.parseOptionalInt(this.frontFlips),
    };

    this.dispatchEvent(
      new CustomEvent('hcr-save-event', {
        detail: eventData,
        bubbles: true,
        composed: true,
      }),
    );

    this.close();
  }

  render() {
    const isEditing = this.editingId !== null;

    return html`
      <dialog aria-labelledby="run-dialog-title">
        <form class="dialog-shell" @submit=${this.handleSubmit} novalidate>
          <div class="dialog-header">
            <h2 class="dialog-title" id="run-dialog-title">
              ${isEditing ? 'Edit Run Entry' : 'Log Run Entry'}
            </h2>
            <button
              type="button"
              class="btn btn-ghost btn-sm"
              aria-label="Close dialog"
              @click=${this.close}
            >
              Cancel
            </button>
          </div>

          <div class="dialog-body">
            ${this.errorMessage
              ? html`<p class="field-error" role="alert">${this.errorMessage}</p>`
              : nothing}

            <div class="form-grid-2">
              <div class="field">
                <label for="run-vehicle">Vehicle</label>
                <select
                  id="run-vehicle"
                  required
                  .value=${this.vehicleId}
                  @change=${(e: Event) => (this.vehicleId = (e.target as HTMLSelectElement).value)}
                >
                  ${this.vehicles.map(
                    (v) =>
                      html`<option value=${v.id} ?selected=${v.id === this.vehicleId}>${v.name}</option>`,
                  )}
                </select>
              </div>

              <div class="field">
                <label for="run-stage">Stage</label>
                <select
                  id="run-stage"
                  required
                  .value=${this.stageId}
                  @change=${(e: Event) => (this.stageId = (e.target as HTMLSelectElement).value)}
                >
                  ${this.stages.map(
                    (s) =>
                      html`<option value=${s.id} ?selected=${s.id === this.stageId}>${s.name}</option>`,
                  )}
                </select>
              </div>
            </div>

            <div class="form-grid-2">
              <div class="field">
                <label for="run-distance">Distance travelled (meters)</label>
                <input
                  id="run-distance"
                  type="number"
                  min="0"
                  step="1"
                  required
                  inputmode="numeric"
                  placeholder="e.g. 2450"
                  .value=${this.distance}
                  @input=${(e: Event) => (this.distance = (e.target as HTMLInputElement).value)}
                />
              </div>

              <div class="field">
                <label for="run-timestamp">Date &amp; time of event</label>
                <input
                  id="run-timestamp"
                  type="datetime-local"
                  required
                  .value=${this.timestamp}
                  @input=${(e: Event) => (this.timestamp = (e.target as HTMLInputElement).value)}
                />
              </div>
            </div>

            <div class="form-grid-2">
              <div class="field">
                <label for="run-failure">Reason for failure</label>
                <select
                  id="run-failure"
                  .value=${this.failureReason}
                  @change=${(e: Event) =>
                    (this.failureReason = (e.target as HTMLSelectElement).value as FailureReason)}
                >
                  ${FAILURE_REASONS.map(
                    (reason) =>
                      html`<option value=${reason} ?selected=${reason === this.failureReason}>
                        ${reason}
                      </option>`,
                  )}
                </select>
              </div>

              <div class="field">
                <span class="field-label">Driver error</span>
                <label class="checkbox-row" for="run-driver-error">
                  <input
                    id="run-driver-error"
                    type="checkbox"
                    .checked=${this.driverError}
                    @change=${(e: Event) =>
                      (this.driverError = (e.target as HTMLInputElement).checked)}
                  />
                  Run ended due to driver error
                </label>
              </div>
            </div>

            <fieldset>
              <legend>Likelihood of future improvement (0 = No chance, 5 = Definitely)</legend>
              <div class="likelihood-group">
                ${LIKELIHOOD_VALUES.map(
                  (val) => html`
                    <div class="likelihood-option">
                      <input
                        id="likelihood-${val}"
                        type="radio"
                        name="improvementLikelihood"
                        value=${val}
                        .checked=${this.improvementLikelihood === val}
                        @change=${() => (this.improvementLikelihood = val)}
                      />
                      <label for="likelihood-${val}">
                        <span class="likelihood-num">${val}</span>
                        <span class="likelihood-caption">${LIKELIHOOD_LABELS[val]}</span>
                      </label>
                    </div>
                  `,
                )}
              </div>
            </fieldset>

            <fieldset>
              <legend>Optional run counters (leave blank if not recorded)</legend>
              <div class="form-grid-3">
                <div class="field">
                  <label for="run-coins">Coins collected</label>
                  <input
                    id="run-coins"
                    type="number"
                    min="0"
                    step="1"
                    inputmode="numeric"
                    placeholder="—"
                    .value=${this.coinsCollected}
                    @input=${(e: Event) =>
                      (this.coinsCollected = (e.target as HTMLInputElement).value)}
                  />
                </div>
                <div class="field">
                  <label for="run-diamonds">Diamonds collected</label>
                  <input
                    id="run-diamonds"
                    type="number"
                    min="0"
                    step="1"
                    inputmode="numeric"
                    placeholder="—"
                    .value=${this.diamondsCollected}
                    @input=${(e: Event) =>
                      (this.diamondsCollected = (e.target as HTMLInputElement).value)}
                  />
                </div>
                <div class="field">
                  <label for="run-fuel">Fuel collected</label>
                  <input
                    id="run-fuel"
                    type="number"
                    min="0"
                    step="1"
                    inputmode="numeric"
                    placeholder="—"
                    .value=${this.fuelCollected}
                    @input=${(e: Event) =>
                      (this.fuelCollected = (e.target as HTMLInputElement).value)}
                  />
                </div>
                <div class="field">
                  <label for="run-backflips">Back flips</label>
                  <input
                    id="run-backflips"
                    type="number"
                    min="0"
                    step="1"
                    inputmode="numeric"
                    placeholder="—"
                    .value=${this.backFlips}
                    @input=${(e: Event) => (this.backFlips = (e.target as HTMLInputElement).value)}
                  />
                </div>
                <div class="field">
                  <label for="run-frontflips">Front flips</label>
                  <input
                    id="run-frontflips"
                    type="number"
                    min="0"
                    step="1"
                    inputmode="numeric"
                    placeholder="—"
                    .value=${this.frontFlips}
                    @input=${(e: Event) =>
                      (this.frontFlips = (e.target as HTMLInputElement).value)}
                  />
                </div>
              </div>
            </fieldset>
          </div>

          <div class="dialog-footer">
            <button type="button" class="btn btn-secondary" @click=${this.close}>
              Cancel
            </button>
            <button type="submit" class="btn btn-primary">
              ${isEditing ? 'Save Changes' : 'Save Run'}
            </button>
          </div>
        </form>
      </dialog>
    `;
  }
}
