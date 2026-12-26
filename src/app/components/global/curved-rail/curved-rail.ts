import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IProduct } from '../../../models/iproduct';
import { PriceComponent } from '../price/price';

/**
 * Products arranged along a gentle arc. Hovering one lifts and enlarges it while
 * the rest dim, so a single piece gets the spotlight.
 */
@Component({
  selector: 'app-curved-rail',
  standalone: true,
  imports: [RouterLink, PriceComponent],
  template: `
    <div class="rail" [style.--rail-count]="items().length">
      @for (product of items(); track product.id; let i = $index) {
        <a
          class="rail__item"
          [style.--offset]="i - middle()"
          [routerLink]="['/product', product.slug]"
        >
          <span class="rail__card">
            <span class="rail__media">
              @if (product.imageUrl) {
                <img [src]="product.imageUrl" [alt]="product.name" loading="lazy" />
              } @else {
                <span class="rail__fallback">{{ product.name }}</span>
              }
            </span>
            <span class="rail__name">{{ product.name }}</span>
            <span class="rail__price"><app-price [amount]="product.price" /></span>
          </span>
        </a>
      }
    </div>
  `,
  styles: `
    :host {
      /* 1 in LTR, -1 in RTL: keeps the row centred and the products in reading order. */
      --rail-flip: 1;
    }

    :host-context([dir='rtl']) {
      --rail-flip: -1;
    }

    .rail {
      --rail-gap: clamp(74px, 11.5vw, 152px);
      --rail-curve: clamp(5px, 0.9vw, 13px);
      position: relative;
      block-size: clamp(268px, 33vw, 372px);
      margin-block-end: 8px;
    }

    .rail__item {
      position: absolute;
      inset-block-start: 50%;
      inset-inline-start: 50%;
      inline-size: clamp(92px, 9.6vw, 126px);
      transform: translate(calc(-50% * var(--rail-flip)), -50%)
        translate(
          calc(var(--offset) * var(--rail-gap) * var(--rail-flip)),
          calc(var(--offset) * var(--offset) * var(--rail-curve))
        )
        rotate(calc(var(--offset) * 2.4deg * var(--rail-flip)));
      transition: opacity 320ms ease-out, filter 320ms ease-out;
    }

    .rail:hover .rail__item:not(:hover) {
      opacity: 0.42;
      filter: saturate(0.35) blur(0.4px);
    }

    .rail__card {
      display: flex;
      flex-direction: column;
      gap: 8px;
      transition: transform 420ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 420ms ease-out;
    }

    .rail__item:hover .rail__card,
    .rail__item:focus-visible .rail__card {
      transform: translateY(-20px) scale(1.14);
    }

    .rail__media {
      display: block;
      aspect-ratio: 4 / 5;
      border-radius: 10px;
      overflow: hidden;
      background-color: var(--surface);
      border: 1px solid var(--hairline);
      box-shadow: var(--shadow-card);
      transition: border-color 320ms ease-out, box-shadow 420ms ease-out;
    }

    .rail__item:hover .rail__media {
      border-color: var(--accent);
      box-shadow: 0 26px 60px var(--accent-glow);
    }

    .rail__media img {
      inline-size: 100%;
      block-size: 100%;
      object-fit: cover;
    }

    .rail__fallback {
      display: flex;
      align-items: center;
      justify-content: center;
      block-size: 100%;
      padding: 8px;
      text-align: center;
      font-size: 0.75rem;
      color: var(--text-muted);
    }

    .rail__name {
      font-size: 0.8125rem;
      font-weight: 600;
      line-height: 1.3;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }

    .rail__price {
      font-size: 0.75rem;
      font-weight: 700;
      color: var(--text-muted);
    }

    @media (max-width: 899px) {
      .rail {
        block-size: 260px;
      }

      .rail__item {
        inline-size: 92px;
      }

      .rail__name {
        font-size: 0.6875rem;
      }
    }

    @media (max-width: 599px) {
      .rail {
        --rail-gap: 46px;
        block-size: 230px;
      }

      .rail__item {
        inline-size: 76px;
      }
    }
  `,
})
export class CurvedRailComponent {
  readonly items = input<IProduct[]>([]);
  readonly middle = computed(() => (this.items().length - 1) / 2);
}
