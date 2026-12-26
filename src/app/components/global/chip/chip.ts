import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-chip',
  standalone: true,
  template: `
    @if (interactive()) {
      <button
        type="button"
        class="chip"
        [class.chip--active]="active()"
        [attr.aria-pressed]="active()"
        (click)="selected.emit()"
      >
        <span>{{ label() }}</span>
        @if (count() !== null) {
          <span class="chip__count">{{ count() }}</span>
        }
      </button>
    } @else {
      <span class="chip chip--static" [class.chip--active]="active()">
        <span>{{ label() }}</span>
      </span>
    }
  `,
  styles: `
    .chip {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding-block: 7px;
      padding-inline: 14px;
      border-radius: var(--radius-pill);
      border: 1px solid var(--hairline-strong);
      background-color: var(--surface);
      color: var(--text);
      font-size: 0.875rem;
      font-weight: 500;
      line-height: 1.2;
      white-space: nowrap;
      transition: background-color var(--motion-fast), border-color var(--motion-fast), color var(--motion-fast);
    }

    button.chip:hover {
      border-color: var(--text);
      background-color: var(--surface-hover);
    }

    .chip--active,
    button.chip--active:hover {
      background-color: var(--accent);
      border-color: var(--accent);
      color: var(--on-accent);
      font-weight: 600;
    }

    .chip--static {
      padding-block: 4px;
      padding-inline: 10px;
      font-size: 0.75rem;
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }

    .chip__count {
      font-size: 0.75rem;
      opacity: 0.78;
      font-variant-numeric: tabular-nums;
    }
  `,
})
export class ChipComponent {
  readonly label = input.required<string>();
  readonly active = input<boolean>(false);
  readonly interactive = input<boolean>(true);
  readonly count = input<number | null>(null);
  readonly selected = output<void>();
}
