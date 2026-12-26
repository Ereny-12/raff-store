import { Component, OnDestroy, computed, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IProduct } from '../../../models/iproduct';

/**
 * A 3D carousel: products sit on a ring, the ring spins on its own and can be
 * dragged with the pointer (or nudged with the arrow keys). The card facing the
 * viewer is highlighted; clicking any card opens its product page.
 */
@Component({
  selector: 'app-orbit-carousel',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div
      class="orbit"
      [class.orbit--dragging]="dragging()"
      tabindex="0"
      role="group"
      [attr.aria-label]="hint()"
      (pointerdown)="onPointerDown($event)"
      (pointermove)="onPointerMove($event)"
      (pointerup)="onPointerUp()"
      (pointercancel)="onPointerUp()"
      (pointerleave)="onPointerUp()"
      (keydown)="onKeydown($event)"
    >
      <div class="orbit__scene">
        <div class="orbit__ring" [style.transform]="ringTransform()">
          @for (item of items(); track item.id; let i = $index) {
            <a
              class="orbit__item"
              [class.orbit__item--front]="i === frontIndex()"
              [style.transform]="itemTransform(i)"
              [style.opacity]="itemOpacity(i)"
              [routerLink]="['/product', item.slug]"
              (click)="onItemClick($event)"
            >
              @if (item.imageUrl) {
                <img [src]="item.imageUrl" [alt]="item.name" loading="lazy" draggable="false" />
              } @else {
                <span class="orbit__fallback">{{ item.name }}</span>
              }
            </a>
          }
        </div>
        <span class="orbit__floor" aria-hidden="true"></span>
      </div>

    </div>
  `,
  styles: `
    .orbit {
      position: relative;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 4px;
      inline-size: 100%;
      outline: none;
      cursor: grab;
      touch-action: pan-y;
      user-select: none;
    }

    .orbit--dragging {
      cursor: grabbing;
    }

    .orbit__scene {
      position: relative;
      inline-size: 100%;
      block-size: 348px;
      perspective: 1150px;
      perspective-origin: 50% 45%;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .orbit__ring {
      position: relative;
      inline-size: 0;
      block-size: 0;
      transform-style: preserve-3d;
      will-change: transform;
    }

    .orbit__item {
      position: absolute;
      inline-size: 168px;
      block-size: 212px;
      margin-inline-start: -84px;
      margin-block-start: -106px;
      border-radius: 10px;
      overflow: hidden;
      background-color: var(--surface);
      border: 1px solid var(--hairline);
      transform-style: preserve-3d;
      backface-visibility: hidden;
      transition: border-color 300ms ease-out, box-shadow 300ms ease-out;
    }

    .orbit__item--front {
      border-color: var(--accent);
      box-shadow:
        0 0 0 1px var(--accent),
        0 26px 60px var(--accent-glow);
    }

    .orbit__item img {
      inline-size: 100%;
      block-size: 100%;
      object-fit: cover;
      pointer-events: none;
    }

    .orbit__fallback {
      display: flex;
      align-items: center;
      justify-content: center;
      inline-size: 100%;
      block-size: 100%;
      padding: 12px;
      text-align: center;
      font-size: 0.8125rem;
      color: var(--text-muted);
    }

    .orbit__floor {
      position: absolute;
      inset-block-end: 12px;
      inset-inline-start: 50%;
      inline-size: 74%;
      block-size: 64px;
      margin-inline-start: -37%;
      border-radius: 50%;
      background: radial-gradient(ellipse at center, var(--accent-glow), transparent 70%);
      filter: blur(6px);
      pointer-events: none;
    }

    .orbit__hint {
      font-size: 0.75rem;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      color: var(--text-muted);
    }

    @media (max-width: 991px) {
      .orbit__scene {
        block-size: 300px;
        transform: scale(0.86);
      }

      .orbit__item {
        inline-size: 138px;
        block-size: 174px;
        margin-inline-start: -69px;
        margin-block-start: -87px;
      }
    }

    @media (max-width: 599px) {
      .orbit__scene {
        block-size: 240px;
        transform: scale(0.56);
      }
    }
  `,
})
export class OrbitCarouselComponent implements OnDestroy {
  readonly items = input<IProduct[]>([]);
  readonly hint = input('');

  readonly angle = signal(0);
  readonly dragging = signal(false);

  private timer: ReturnType<typeof setInterval> | null = null;
  private lastX = 0;
  private moved = 0;

  readonly step = computed(() => 360 / Math.max(this.items().length, 1));

  readonly radius = computed(() => {
    const count = Math.max(this.items().length, 1);
    // Keep the ring tight enough to stay inside the hero column.
    return Math.round(Math.min(252, 92 + count * 20));
  });

  readonly ringTransform = computed(() => `rotateX(-7deg) rotateY(${this.angle().toFixed(2)}deg)`);

  readonly frontIndex = computed(() => {
    const count = this.items().length;
    if (count === 0) {
      return -1;
    }
    const step = 360 / count;
    const angle = this.angle();
    let best = 0;
    let bestDistance = Number.POSITIVE_INFINITY;
    for (let i = 0; i < count; i += 1) {
      const world = (((angle + i * step) % 360) + 360) % 360;
      const distance = Math.min(world, 360 - world);
      if (distance < bestDistance) {
        bestDistance = distance;
        best = i;
      }
    }
    return best;
  });

  readonly frontItem = computed<IProduct | null>(() => {
    const index = this.frontIndex();
    return index >= 0 ? (this.items()[index] ?? null) : null;
  });

  constructor() {
    const reduceMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (!reduceMotion) {
      this.timer = setInterval(() => {
        if (!this.dragging()) {
          this.angle.update((value) => value + 0.22);
        }
      }, 32);
    }
  }

  ngOnDestroy(): void {
    if (this.timer !== null) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  itemTransform(index: number): string {
    return `rotateY(${index * this.step()}deg) translateZ(${this.radius()}px)`;
  }

  itemOpacity(index: number): number {
    const count = this.items().length;
    if (count === 0) {
      return 1;
    }
    const step = 360 / count;
    const world = (((this.angle() + index * step) % 360) + 360) % 360;
    const cosine = Math.cos((world * Math.PI) / 180);
    return Number((0.22 + 0.78 * ((cosine + 1) / 2)).toFixed(3));
  }

  onPointerDown(event: PointerEvent): void {
    if (event.button !== 0 && event.pointerType === 'mouse') {
      return;
    }
    this.dragging.set(true);
    this.lastX = event.clientX;
    this.moved = 0;
  }

  onPointerMove(event: PointerEvent): void {
    if (!this.dragging()) {
      return;
    }
    const delta = event.clientX - this.lastX;
    this.lastX = event.clientX;
    this.moved += Math.abs(delta);
    this.angle.update((value) => value + delta * 0.35);
  }

  onPointerUp(): void {
    this.dragging.set(false);
  }

  onItemClick(event: Event): void {
    if (this.moved > 12) {
      event.preventDefault();
      event.stopPropagation();
    }
    this.moved = 0;
  }

  onKeydown(event: KeyboardEvent): void {
    if (event.key === 'ArrowRight') {
      this.angle.update((value) => value + this.step());
      event.preventDefault();
    } else if (event.key === 'ArrowLeft') {
      this.angle.update((value) => value - this.step());
      event.preventDefault();
    }
  }
}
