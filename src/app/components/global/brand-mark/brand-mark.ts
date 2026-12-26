import { Component, input } from '@angular/core';

/**
 * RAFF brand mark: three products standing on a shelf.
 * The products inherit the text colour, the shelf uses the accent colour,
 * so the mark works in both themes.
 */
@Component({
  selector: 'app-brand-mark',
  standalone: true,
  template: `
    <svg
      [attr.width]="size()"
      [attr.height]="size()"
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <rect x="6" y="12" width="5" height="8" rx="1.2" fill="currentColor" opacity="0.55" />
      <rect x="13.5" y="7" width="5" height="13" rx="1.2" fill="currentColor" />
      <rect x="21" y="14" width="5" height="6" rx="1.2" fill="currentColor" opacity="0.55" />
      <rect x="3.5" y="20" width="25" height="3.4" rx="1.7" fill="var(--accent)" />
      <path
        d="M7.2 23.4V27M24.8 23.4V27"
        stroke="var(--accent)"
        stroke-width="2.4"
        stroke-linecap="round"
      />
    </svg>
  `,
  styles: `
    :host {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      color: var(--text);
    }
  `,
})
export class BrandMarkComponent {
  readonly size = input(22);
}
