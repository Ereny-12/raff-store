import { Component, computed, inject, input } from '@angular/core';
import { PriceService } from '../../../services/price-service';

@Component({
  selector: 'app-price',
  standalone: true,
  template: `<span class="price-text" dir="ltr">{{ formatted() }}</span>`,
  styles: `
    .price-text {
      font-variant-numeric: tabular-nums;
      white-space: nowrap;
      display: inline-block;
    }
  `,
})
export class PriceComponent {
  private readonly priceService = inject(PriceService);
  readonly amount = input.required<number>();
  readonly formatted = computed(() => this.priceService.format(this.amount()));
}
