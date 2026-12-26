import { Component, OnInit, inject, signal } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { I18nService } from '../../../services/i18n-service';

type InfoPageKey = 'about' | 'contact' | 'returns';

@Component({
  selector: 'app-info-page',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="container info-page">
      <h1 class="info-title">{{ i18n.t('pages.' + page() + '.title') }}</h1>
      <p class="info-lead">{{ i18n.t('pages.' + page() + '.lead') }}</p>

      @for (section of sections(); track section) {
        <section class="info-section">
          <h2 class="info-section__title">{{ i18n.t('pages.' + page() + '.' + section + 't') }}</h2>
          <p class="info-section__body">{{ i18n.t('pages.' + page() + '.' + section + 'b') }}</p>
        </section>
      }

      @if (page() === 'contact') {
        <dl class="info-contact">
          <div class="info-contact__row">
            <dt>{{ i18n.t('pages.contact.emailLabel') }}</dt>
            <dd dir="ltr">hello@raff.store</dd>
          </div>
          <div class="info-contact__row">
            <dt>{{ i18n.t('pages.contact.phoneLabel') }}</dt>
            <dd dir="ltr">+20 100 000 0000</dd>
          </div>
          <div class="info-contact__row">
            <dt>{{ i18n.t('pages.contact.hoursLabel') }}</dt>
            <dd>{{ i18n.t('pages.contact.hours') }}</dd>
          </div>
        </dl>
      }

      <a class="btn btn-secondary info-back" routerLink="/shop">{{ i18n.t('controls.backToShop') }}</a>
    </div>
  `,
  styles: `
    .info-page {
      padding-block: 56px 96px;
      max-inline-size: 760px;
      display: flex;
      flex-direction: column;
      gap: 18px;
    }

    .info-title {
      font-size: clamp(1.875rem, 4vw, 2.75rem);
    }

    .info-lead {
      color: var(--text-muted);
      font-size: 1.0625rem;
      line-height: 1.7;
    }

    .info-section {
      display: flex;
      flex-direction: column;
      gap: 6px;
      padding-block-start: 18px;
      border-block-start: 1px solid var(--hairline);
    }

    .info-section__title {
      font-size: 1.125rem;
    }

    .info-section__body {
      color: var(--text-muted);
      line-height: 1.75;
      font-size: 0.9375rem;
    }

    .info-contact {
      display: flex;
      flex-direction: column;
      gap: 12px;
      margin: 8px 0 0;
      padding: 20px;
      border: 1px solid var(--hairline);
      border-radius: var(--radius-sm);
      background-color: var(--surface);
    }

    .info-contact__row {
      display: flex;
      justify-content: space-between;
      gap: 16px;
      font-size: 0.9375rem;
    }

    .info-contact__row dt {
      color: var(--text-muted);
    }

    .info-contact__row dd {
      margin: 0;
      font-weight: 600;
    }

    .info-back {
      align-self: flex-start;
      margin-block-start: 8px;
    }
  `,
})
export class InfoPageComponent implements OnInit {
  readonly i18n = inject(I18nService);
  private readonly route = inject(ActivatedRoute);
  private readonly title = inject(Title);

  readonly page = signal<InfoPageKey>('about');
  readonly sections = signal<string[]>(['s1', 's2', 's3']);

  ngOnInit(): void {
    const key = (this.route.snapshot.data['page'] as InfoPageKey) ?? 'about';
    this.page.set(key);
    this.sections.set(key === 'contact' ? ['s1', 's2'] : ['s1', 's2', 's3']);
    this.title.setTitle(`${this.i18n.t('pages.' + key + '.title')} — ${this.i18n.t('brand.name')}`);
  }
}
