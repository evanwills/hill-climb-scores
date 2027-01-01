import { LitElement, html, nothing } from 'lit';
import { customElement, property, query, state } from 'lit/decorators.js';
import { sharedStyles } from '../styles/shared-styles';
import type { Stage, Vehicle } from '../types/models';
import { slugifyId } from '../db/database';
import {
  currentDateTimeLocalValue,
  fromDateTimeLocalValue,
  toDateTimeLocalValue,
} from '../utils/format';

export type EntityDialogMode =
  | { kind: 'vehicle'; vehicle?: Vehicle }
  | { kind: 'stage'; stage?: Stage };

@customElement('hcr-entity-dialog')
export class HcrEntityDialog extends LitElement {
  static styles = [sharedStyles];

  @property({ attribute: false }) existingVehicleIds: string[] = [];
  @property({ attribute: false }) existingStageIds: string[] = [];

  @query('dialog') private dialog!: HTMLDialogElement;

  @state() private kind: 'vehicle' | 'stage' = 'vehicle';
  @state() private editingId: string | null = null;
  @state() private name = '';
  @state() private purchasedAt = '';
  @state() private fullyUpgradedAt = '';
  @state() private errorMessage = '';

  public open(mode: EntityDialogMode): void {
    this.errorMessage = '';
    this.kind = mode.kind;

    if (mode.kind === 'vehicle') {
      if (mode.vehicle) {
        this.editingId = mode.vehicle.id;
        this.name = mode.vehicle.name;
        this.purchasedAt = toDateTimeLocalValue(mode.vehicle.purchasedAt);
        this.fullyUpgradedAt = toDateTimeLocalValue(mode.vehicle.fullyUpgradedAt);
      } else {
        this.editingId = null;
        this.name = '';
        this.purchasedAt = '';
        this.fullyUpgradedAt = '';
      }
    } else {
      if (mode.stage) {
        this.editingId = mode.stage.id;
        this.name = mode.stage.name;
        this.purchasedAt = toDateTimeLocalValue(mode.stage.purchasedAt);
        this.fullyUpgradedAt = '';
      } else {
        this.editingId = null;
        this.name = '';
        this.purchasedAt = '';
        this.fullyUpgradedAt = '';
      }
    }

    this.dialog.showModal();
  }

  public close(): void {
    this.dialog.close();
  }

  private handleSubmit(e: Event): void {
    e.preventDefault();
    this.errorMessage = '';

    const trimmedName = this.name.trim();
    if (!trimmedName) {
      this.errorMessage = `Please enter a ${this.kind} name.`;
      return;
    }

    if (this.kind === 'vehicle') {
      const id =
        this.editingId ?? slugifyId(trimmedName, new Set(this.existingVehicleIds));
      const vehicle: Vehicle = {
        id,
        name: trimmedName,
        purchasedAt: fromDateTimeLocalValue(this.purchasedAt),
        fullyUpgradedAt: fromDateTimeLocalValue(this.fullyUpgradedAt),
      };
      this.dispatchEvent(
        new CustomEvent('hcr-save-vehicle', {
          detail: vehicle,
          bubbles: true,
          composed: true,
        }),
      );
    } else {
      const id =
        this.editingId ?? slugifyId(trimmedName, new Set(this.existingStageIds));
      const stage: Stage = {
        id,
        name: trimmedName,
        purchasedAt: fromDateTimeLocalValue(this.purchasedAt),
      };
      this.dispatchEvent(
        new CustomEvent('hcr-save-stage', {
          detail: stage,
          bubbles: true,
          composed: true,
        }),
      );
    }

    this.close();
  }

  render() {
    const isEditing = this.editingId !== null;
    const entityLabel = this.kind === 'vehicle' ? 'Vehicle' : 'Stage';

    return html`
      <dialog aria-labelledby="entity-dialog-title">
        <form class="dialog-shell" @submit=${this.handleSubmit} novalidate>
          <div class="dialog-header">
            <h2 class="dialog-title" id="entity-dialog-title">
              ${isEditing ? `Edit ${entityLabel}` : `Add New ${entityLabel}`}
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

            ${isEditing
              ? html`
                  <div class="field">
                    <span class="field-label">${entityLabel} ID</span>
                    <span class="mono" style="font-size: 0.875rem; color: var(--text-muted)">
                      ${this.editingId}
                    </span>
                  </div>
                `
              : nothing}

            <div class="field">
              <label for="entity-name">${entityLabel} name</label>
              <input
                id="entity-name"
                type="text"
                required
                placeholder=${this.kind === 'vehicle' ? 'e.g. Garage Custom' : 'e.g. Ragnarok'}
                .value=${this.name}
                @input=${(e: Event) => (this.name = (e.target as HTMLInputElement).value)}
              />
            </div>

            <div class="field">
              <label for="entity-purchased">Date &amp; time of purchase (optional)</label>
              <div class="actions-row">
                <input
                  id="entity-purchased"
                  type="datetime-local"
                  style="flex: 1 1 200px"
                  .value=${this.purchasedAt}
                  @input=${(e: Event) => (this.purchasedAt = (e.target as HTMLInputElement).value)}
                />
                <button
                  type="button"
                  class="btn btn-secondary btn-sm"
                  @click=${() => (this.purchasedAt = currentDateTimeLocalValue())}
                >
                  Set Now
                </button>
                ${this.purchasedAt
                  ? html`
                      <button
                        type="button"
                        class="btn btn-ghost btn-sm"
                        @click=${() => (this.purchasedAt = '')}
                      >
                        Clear
                      </button>
                    `
                  : nothing}
              </div>
              <span class="field-hint">Leave blank if not yet purchased (stored as null).</span>
            </div>

            ${this.kind === 'vehicle'
              ? html`
                  <div class="field">
                    <label for="entity-upgraded">Date &amp; time fully upgraded (optional)</label>
                    <div class="actions-row">
                      <input
                        id="entity-upgraded"
                        type="datetime-local"
                        style="flex: 1 1 200px"
                        .value=${this.fullyUpgradedAt}
                        @input=${(e: Event) =>
                          (this.fullyUpgradedAt = (e.target as HTMLInputElement).value)}
                      />
                      <button
                        type="button"
                        class="btn btn-secondary btn-sm"
                        @click=${() => (this.fullyUpgradedAt = currentDateTimeLocalValue())}
                      >
                        Set Now
                      </button>
                      ${this.fullyUpgradedAt
                        ? html`
                            <button
                              type="button"
                              class="btn btn-ghost btn-sm"
                              @click=${() => (this.fullyUpgradedAt = '')}
                            >
                              Clear
                            </button>
                          `
                        : nothing}
                    </div>
                    <span class="field-hint">
                      Leave blank if upgrades are not maxed out (stored as null).
                    </span>
                  </div>
                `
              : nothing}
          </div>

          <div class="dialog-footer">
            <button type="button" class="btn btn-secondary" @click=${this.close}>
              Cancel
            </button>
            <button type="submit" class="btn btn-primary">
              ${isEditing ? 'Save Changes' : `Add ${entityLabel}`}
            </button>
          </div>
        </form>
      </dialog>
    `;
  }
}
