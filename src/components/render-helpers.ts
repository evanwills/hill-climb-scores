import { html, svg, type TemplateResult } from 'lit';
import type { ImprovementLikelihood } from '../types/models';
import { LIKELIHOOD_LABELS } from '../utils/format';

export function renderLikelihoodMeter(
  value: ImprovementLikelihood | null,
): TemplateResult {
  if (value === null) {
    return html`<span style="color: var(--text-muted)">—</span>`;
  }

  const tier = value >= 4 ? 'high' : value >= 2 ? 'mid' : 'low';
  const heights = [5, 7, 9, 11, 14];

  return html`
    <span class="likelihood-cell">
      <span class="likelihood-bars" aria-hidden="true">
        ${heights.map(
          (h, idx) => html`
            <span
              class="likelihood-bar ${idx < value ? `filled ${tier}` : ''}"
              style="block-size: ${h}px"
            ></span>
          `,
        )}
      </span>
      <span class="likelihood-text ${tier}">
        <span class="mono">${value}/5</span> · ${LIKELIHOOD_LABELS[value]}
      </span>
    </span>
  `;
}

export function renderSortIcon(
  active: boolean,
  dir: 'asc' | 'desc',
): TemplateResult {
  if (!active) {
    return svg`
      <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <path d="M5 6.25L8 3.25L11 6.25" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" opacity="0.45"/>
        <path d="M5 9.75L8 12.75L11 9.75" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" opacity="0.45"/>
      </svg>
    `;
  }

  if (dir === 'asc') {
    return svg`
      <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <path d="M4.5 10L8 6.5L11.5 10" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
    `;
  }

  return svg`
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M4.5 6L8 9.5L11.5 6" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>
  `;
}
