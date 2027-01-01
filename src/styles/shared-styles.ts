import { css } from 'lit';

export const sharedStyles = css`
  *,
  *::before,
  *::after {
    box-sizing: border-box;
  }

  :host {
    display: block;
    color: var(--text-primary);
    font-family: var(--font-body);
  }

  h1,
  h2,
  h3,
  h4 {
    margin: 0;
    font-family: var(--font-display);
    color: var(--text-primary);
    letter-spacing: -0.02em;
    text-wrap: balance;
  }

  p {
    margin: 0;
  }

  a {
    color: var(--accent-text);
    text-decoration-thickness: 1.5px;
    text-underline-offset: 3px;
  }

  a:hover {
    text-decoration-thickness: 2px;
  }

  :focus-visible {
    outline: 2.5px solid var(--focus-ring);
    outline-offset: 2px;
    border-radius: 4px;
  }

  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
    border: 0;
  }

  .mono {
    font-family: var(--font-mono);
    font-variant-numeric: tabular-nums;
  }

  .num {
    font-family: var(--font-mono);
    font-variant-numeric: tabular-nums;
    text-align: right;
  }

  /* Page section layout */
  .page-header {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-end;
    justify-content: space-between;
    gap: var(--space-4);
    margin-block-end: var(--space-6);
  }

  .page-title {
    font-size: clamp(1.625rem, 2.5vw, 2.125rem);
    font-weight: 700;
    line-height: 1.15;
  }

  .page-subtitle {
    margin-block-start: var(--space-2);
    font-size: 0.9375rem;
    color: var(--text-secondary);
    max-inline-size: 65ch;
  }

  .breadcrumb {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-2);
    margin-block-end: var(--space-3);
    font-size: 0.875rem;
    color: var(--text-muted);
  }

  .breadcrumb a {
    color: var(--text-secondary);
    text-decoration: none;
  }

  .breadcrumb a:hover {
    color: var(--accent-text);
    text-decoration: underline;
  }

  .section-block {
    margin-block-start: var(--space-8);
  }

  .section-header {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    justify-content: space-between;
    gap: var(--space-3);
    margin-block-end: var(--space-4);
  }

  .section-title {
    font-size: 1.25rem;
    font-weight: 700;
  }

  .section-meta {
    font-size: 0.875rem;
    color: var(--text-muted);
  }

  /* Single-elevation surface */
  .surface {
    background: var(--bg-surface);
    border: 1px solid var(--border-hairline);
    border-radius: var(--radius-md);
  }

  .surface-padded {
    background: var(--bg-surface);
    border: 1px solid var(--border-hairline);
    border-radius: var(--radius-md);
    padding: var(--space-5);
  }

  /* KPI Grid */
  .kpi-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
    gap: var(--space-4);
  }

  .kpi-card {
    background: var(--bg-surface);
    border: 1px solid var(--border-hairline);
    border-radius: var(--radius-md);
    padding: var(--space-4) var(--space-5);
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
  }

  .kpi-label {
    font-size: 0.8125rem;
    font-weight: 600;
    color: var(--text-muted);
  }

  .kpi-value {
    font-family: var(--font-mono);
    font-variant-numeric: tabular-nums;
    font-size: clamp(1.375rem, 2vw, 1.75rem);
    font-weight: 600;
    line-height: 1.2;
    color: var(--text-primary);
  }

  .kpi-sub {
    font-size: 0.8125rem;
    color: var(--text-secondary);
  }

  /* Buttons — WCAG 2.2 AA >= 44px touch target on mobile, >= 40px on desktop */
  .btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: var(--space-2);
    min-block-size: 42px;
    padding: 0.5rem 1rem;
    border-radius: var(--radius-sm);
    font-family: var(--font-body);
    font-size: 0.875rem;
    font-weight: 600;
    line-height: 1.2;
    white-space: nowrap;
    flex-shrink: 0;
    cursor: pointer;
    border: 1px solid transparent;
    transition:
      background-color var(--dur-fast) var(--ease-out),
      border-color var(--dur-fast) var(--ease-out),
      color var(--dur-fast) var(--ease-out),
      transform var(--dur-fast) var(--ease-out);
  }

  .btn:active {
    transform: translateY(1px);
  }

  .btn:disabled {
    opacity: 0.55;
    cursor: not-allowed;
    transform: none;
  }

  .btn-primary {
    background-color: var(--accent-bg);
    color: var(--accent-fg);
  }

  .btn-primary:hover:not(:disabled) {
    background-color: var(--accent-bg-hover);
  }

  .btn-secondary {
    background-color: var(--bg-surface);
    color: var(--text-primary);
    border-color: var(--border-strong);
  }

  .btn-secondary:hover:not(:disabled) {
    background-color: var(--bg-subtle);
  }

  .btn-ghost {
    background-color: transparent;
    color: var(--text-secondary);
    border-color: transparent;
  }

  .btn-ghost:hover:not(:disabled) {
    background-color: var(--bg-subtle);
    color: var(--text-primary);
  }

  .btn-danger {
    background-color: transparent;
    color: var(--danger);
    border-color: var(--border-hairline);
  }

  .btn-danger:hover:not(:disabled) {
    background-color: var(--danger-soft);
    border-color: var(--danger);
  }

  .btn-sm {
    min-block-size: 36px;
    padding: 0.375rem 0.75rem;
    font-size: 0.8125rem;
  }

  @media (pointer: coarse) {
    .btn,
    .btn-sm {
      min-block-size: 44px;
    }
  }

  .actions-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-3);
  }

  /* Filter Toolbar */
  .filter-bar {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-end;
    gap: var(--space-3) var(--space-4);
    padding: var(--space-4);
    background: var(--bg-surface);
    border: 1px solid var(--border-hairline);
    border-radius: var(--radius-md);
    margin-block-end: var(--space-4);
  }

  .field {
    display: flex;
    flex-direction: column;
    gap: 0.35rem;
    min-inline-size: 0;
  }

  .field-grow {
    flex: 1 1 200px;
  }

  .field-compact {
    flex: 0 1 150px;
  }

  label,
  .field-label {
    font-size: 0.8125rem;
    font-weight: 600;
    color: var(--text-secondary);
  }

  input[type='text'],
  input[type='search'],
  input[type='number'],
  input[type='datetime-local'],
  select {
    min-block-size: 42px;
    inline-size: 100%;
    padding: 0.5rem 0.75rem;
    border: 1px solid var(--border-strong);
    border-radius: var(--radius-sm);
    background-color: var(--bg-surface);
    color: var(--text-primary);
    font-family: var(--font-body);
    font-size: 0.9375rem;
    line-height: 1.4;
    accent-color: var(--accent-bg);
  }

  input[type='number'] {
    font-family: var(--font-mono);
    font-variant-numeric: tabular-nums;
  }

  input[type='checkbox'] {
    inline-size: 20px;
    block-size: 20px;
    accent-color: var(--accent-bg);
    cursor: pointer;
    flex-shrink: 0;
  }

  .checkbox-row {
    display: inline-flex;
    align-items: center;
    gap: var(--space-2);
    min-block-size: 42px;
    cursor: pointer;
    font-size: 0.875rem;
    font-weight: 500;
    color: var(--text-primary);
  }

  .field-hint {
    font-size: 0.75rem;
    color: var(--text-muted);
  }

  .field-error {
    font-size: 0.8125rem;
    font-weight: 600;
    color: var(--danger);
  }

  /* Data Tables */
  .table-wrap {
    background: var(--bg-surface);
    border: 1px solid var(--border-hairline);
    border-radius: var(--radius-md);
    overflow-x: auto;
    -webkit-overflow-scrolling: touch;
  }

  table {
    inline-size: 100%;
    border-collapse: collapse;
    font-size: 0.9375rem;
  }

  thead {
    background: var(--bg-subtle);
    border-block-end: 1px solid var(--border-hairline);
  }

  th {
    padding: 0.75rem 1rem;
    text-align: left;
    font-size: 0.8125rem;
    font-weight: 700;
    color: var(--text-secondary);
    white-space: nowrap;
  }

  th.num,
  td.num {
    text-align: right;
  }

  th .sort-btn {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
    min-block-size: 36px;
    padding: 0.25rem 0.35rem;
    margin: -0.25rem -0.35rem;
    background: transparent;
    border: none;
    color: inherit;
    font: inherit;
    cursor: pointer;
    border-radius: 4px;
    white-space: nowrap;
  }

  th.num .sort-btn {
    flex-direction: row-reverse;
  }

  th .sort-btn:hover {
    color: var(--text-primary);
    background: var(--bg-hover);
  }

  th[aria-sort='ascending'] .sort-btn,
  th[aria-sort='descending'] .sort-btn {
    color: var(--text-primary);
  }

  td {
    padding: 0.75rem 1rem;
    border-block-end: 1px solid var(--border-hairline);
    vertical-align: middle;
    color: var(--text-primary);
  }

  tbody tr:last-child td {
    border-block-end: none;
  }

  tbody tr:hover {
    background: var(--bg-subtle);
  }

  .entity-link {
    font-weight: 600;
    color: var(--accent-text);
    text-decoration: none;
  }

  .entity-link:hover {
    text-decoration: underline;
  }

  /* Likelihood visual meter — never color alone, always paired with text */
  .likelihood-cell {
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
    white-space: nowrap;
  }

  .likelihood-bars {
    display: inline-flex;
    gap: 2px;
    align-items: flex-end;
    block-size: 14px;
  }

  .likelihood-bar {
    inline-size: 4px;
    border-radius: 1px;
    background: var(--border-hairline);
  }

  .likelihood-bar.filled.high {
    background: var(--positive);
  }

  .likelihood-bar.filled.mid {
    background: var(--caution);
  }

  .likelihood-bar.filled.low {
    background: var(--text-muted);
  }

  .likelihood-text {
    font-size: 0.875rem;
    color: var(--text-primary);
  }

  .likelihood-text.high {
    color: var(--positive);
    font-weight: 600;
  }

  .likelihood-text.mid {
    color: var(--caution);
    font-weight: 600;
  }

  /* Inline unboxed metadata */
  .meta-line {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.4rem 0.6rem;
    font-size: 0.875rem;
    color: var(--text-secondary);
  }

  .meta-sep {
    color: var(--text-muted);
    user-select: none;
  }

  /* Empty state */
  .empty-state {
    padding: var(--space-10) var(--space-6);
    text-align: center;
    background: var(--bg-surface);
    border: 1px solid var(--border-hairline);
    border-radius: var(--radius-md);
  }

  .empty-state h3 {
    font-size: 1.125rem;
    margin-block-end: var(--space-2);
  }

  .empty-state p {
    color: var(--text-secondary);
    font-size: 0.9375rem;
    max-inline-size: 46ch;
    margin-inline: auto;
    margin-block-end: var(--space-5);
  }

  /* Native <dialog> — Modern Web Guidance */
  dialog {
    padding: 0;
    border: 1px solid var(--border-hairline);
    border-radius: var(--radius-lg);
    background: var(--bg-surface);
    color: var(--text-primary);
    box-shadow: var(--shadow-dialog);
    inline-size: min(640px, calc(100vw - 2rem));
    max-block-size: calc(100dvh - 2rem);
    overflow: hidden;
    opacity: 1;
    transform: translateY(0) scale(1);
    transition:
      opacity var(--dur-mid) var(--ease-out),
      transform var(--dur-mid) var(--ease-out),
      display var(--dur-mid) allow-discrete,
      overlay var(--dur-mid) allow-discrete;
  }

  @starting-style {
    dialog[open] {
      opacity: 0;
      transform: translateY(8px) scale(0.98);
    }
  }

  dialog::backdrop {
    background: var(--backdrop-bg);
    backdrop-filter: blur(2px);
  }

  .dialog-shell {
    display: flex;
    flex-direction: column;
    max-block-size: calc(100dvh - 2rem);
  }

  .dialog-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-4);
    padding: var(--space-4) var(--space-5);
    border-block-end: 1px solid var(--border-hairline);
  }

  .dialog-title {
    font-size: 1.25rem;
    font-weight: 700;
  }

  .dialog-body {
    padding: var(--space-5);
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
  }

  .dialog-footer {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: flex-end;
    gap: var(--space-3);
    padding: var(--space-4) var(--space-5);
    border-block-start: 1px solid var(--border-hairline);
    background: var(--bg-subtle);
  }

  .form-grid-2 {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
    gap: var(--space-4);
  }

  .form-grid-3 {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
    gap: var(--space-3);
  }

  fieldset {
    border: 1px solid var(--border-hairline);
    border-radius: var(--radius-sm);
    padding: var(--space-4);
    margin: 0;
  }

  legend {
    padding-inline: var(--space-2);
    font-size: 0.8125rem;
    font-weight: 700;
    color: var(--text-secondary);
  }

  /* Collapsible native <details> — Modern Web Guidance */
  details.disclosure {
    background: var(--bg-surface);
    border: 1px solid var(--border-hairline);
    border-radius: var(--radius-md);
  }

  details.disclosure > summary {
    padding: var(--space-4) var(--space-5);
    font-weight: 600;
    cursor: pointer;
    list-style: none;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-3);
    min-block-size: 48px;
  }

  details.disclosure > summary::-webkit-details-marker {
    display: none;
  }

  details.disclosure > summary::after {
    content: '+';
    font-family: var(--font-mono);
    font-size: 1.125rem;
    color: var(--text-muted);
  }

  details.disclosure[open] > summary::after {
    content: '−';
  }

  details.disclosure > .disclosure-body {
    padding: 0 var(--space-5) var(--space-5);
    border-block-start: 1px solid var(--border-hairline);
    padding-block-start: var(--space-4);
  }

  /* Segmented filter control */
  .segmented {
    display: inline-flex;
    align-items: center;
    padding: 3px;
    background: var(--bg-subtle);
    border: 1px solid var(--border-hairline);
    border-radius: var(--radius-sm);
    gap: 2px;
  }

  .segmented button {
    min-block-size: 36px;
    padding: 0.35rem 0.75rem;
    border: none;
    border-radius: 4px;
    background: transparent;
    color: var(--text-secondary);
    font-family: var(--font-body);
    font-size: 0.8125rem;
    font-weight: 600;
    cursor: pointer;
    white-space: nowrap;
    flex-shrink: 0;
  }

  .segmented button[aria-pressed='true'] {
    background: var(--bg-surface);
    color: var(--text-primary);
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08);
  }

  .segmented button:hover:not([aria-pressed='true']) {
    color: var(--text-primary);
  }
`;
