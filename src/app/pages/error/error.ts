import { Component, OnInit, inject } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { I18nService } from '../../services/i18n-service';

@Component({
  selector: 'app-not-found-page',
  standalone: true,
  imports: [RouterLink],
  template: `
    <section class="container not-found">
      <span class="not-found__code">{{ i18n.t('notFound.code') }}</span>
      <h1 class="not-found__title">{{ i18n.t('notFound.title') }}</h1>
      <p class="not-found__body">{{ i18n.t('notFound.body') }}</p>
      <div class="not-found__actions">
        <a class="btn btn-primary" routerLink="/">{{ i18n.t('notFound.cta') }}</a>
        <a class="btn btn-secondary" routerLink="/shop">{{ i18n.t('notFound.shopCta') }}</a>
      </div>
    </section>
  `,
  styles: `
    .not-found {
      padding-block: 112px;
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      gap: 16px;
    }

    .not-found__code {
      font-family: var(--font-heading);
      font-size: clamp(4rem, 12vw, 7rem);
      font-weight: 700;
      line-height: 1;
      color: var(--text-muted);
      letter-spacing: -0.04em;
    }

    .not-found__title {
      font-size: clamp(1.5rem, 3.5vw, 2.25rem);
    }

    .not-found__body {
      color: var(--text-muted);
      max-inline-size: 46ch;
    }

    .not-found__actions {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 12px;
      margin-block-start: 12px;
    }
  `,
})
export class NotFoundPageComponent implements OnInit {
  readonly i18n = inject(I18nService);
  private readonly title = inject(Title);

  ngOnInit(): void {
    this.title.setTitle(`404 — ${this.i18n.t('brand.name')}`);
  }
}
