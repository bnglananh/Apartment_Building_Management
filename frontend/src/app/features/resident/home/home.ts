import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';

import { DemoStore } from '../../../core/api/demo-store';
import { AuthService } from '../../../core/auth/auth.service';
import { INVOICE_STATUS } from '../../../core/api/models';
import { Icon, IconName } from '../../../shared/components/icon';
import { StatusTag } from '../../../shared/components/status-tag';
import { DatePipeKv, PeriodPipe, VndPipe } from '../../../shared/pipes/format.pipes';

@Component({
  selector: 'kv-resident-home',
  imports: [RouterLink, NzButtonModule, Icon, StatusTag, VndPipe, DatePipeKv, PeriodPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="kv-page">
      <section class="hero">
        <div>
          <div class="hero__greet">Khuông Việt Residence · Căn hộ của bạn</div>
          <h1 class="hero__apt kv-num">{{ apartmentCode() }} · Block {{ apartmentCode()[0] }}</h1>
          <p class="hero__owner">{{ user()?.fullName }} · {{ user()?.householdHead ? 'Chủ hộ' : 'Thành viên hộ gia đình' }}</p>
        </div>
        <div class="hero__actions">
          <a nz-button routerLink="/resident/declaration">Kê khai nhân khẩu</a>
          <a nz-button nzType="primary" class="gold-cta" routerLink="/resident/elections">Bầu cử BQT</a>
        </div>
      </section>

      <div class="grid">
        @if (currentInvoice(); as inv) {
          <section class="kv-card inv-card">
            <div class="inv-card__top">
              <span class="kv-overline">Hóa đơn {{ inv.period | kvPeriod }}</span>
              <kv-status [meta]="invoiceStatus[inv.status]" />
            </div>
            <div class="inv-card__total kv-display kv-num">{{ inv.total | vnd }}</div>
            <p class="kv-caption">Hạn thanh toán: <strong class="kv-num">{{ inv.dueDate | kvDate }}</strong></p>
            <div class="inv-card__foot">
              <a nz-button nzType="primary" routerLink="/resident/invoices">
                {{ inv.status === 'paid' ? 'Xem hóa đơn' : 'Thanh toán ngay' }}
              </a>
              <a nz-button routerLink="/resident/invoices">Lịch sử hóa đơn</a>
            </div>
          </section>
        }

        <section class="kv-card">
          <h2 class="kv-card__title">Dịch vụ nhanh</h2>
          <div class="shortcuts">
            @for (s of shortcuts; track s.path) {
              <a class="shortcut" [routerLink]="['/resident', s.path]">
                <span class="shortcut__icon"><kv-icon [name]="s.icon" [size]="20" /></span>
                <span>{{ s.label }}</span>
              </a>
            }
          </div>
        </section>
      </div>

      <section class="kv-card news">
        <div class="news__head">
          <h2 class="kv-h2">Thông báo mới từ Ban quản lý</h2>
          <a class="link" routerLink="/resident/announcements">Xem tất cả</a>
        </div>
        <div class="news__list">
          @for (a of announcements(); track a.id) {
            <article class="news__item">
              <div class="news__top">
                @if (a.pinned) { <span class="pin">Ghim</span> }
                <strong>{{ a.title }}</strong>
                <span class="kv-caption kv-num">{{ a.createdAt | kvDate }}</span>
              </div>
              <p class="kv-secondary">{{ a.content }}</p>
            </article>
          }
        </div>
      </section>
    </div>
  `,
  styles: `
    .hero {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: var(--kv-space-4);
      padding: var(--kv-space-6) var(--kv-space-8);
      border-radius: var(--kv-radius-card);
      background: var(--kv-espresso);
      color: var(--kv-ivory);
      margin-bottom: var(--kv-space-6);
      flex-wrap: wrap;
    }
    .hero__greet { font-size: 13px; color: var(--kv-on-dark-subtle); margin-bottom: 4px; }
    .hero__apt { font: 600 28px/1.2 var(--kv-font-display); color: var(--kv-gold-light); margin: 0 0 6px; }
    .hero__owner { margin: 0; color: var(--kv-sidebar-text); font-size: 14px; }
    .hero__actions { display: flex; gap: var(--kv-space-2); }
    .gold-cta {
      background: var(--kv-gold-surface) !important;
      border-color: var(--kv-gold-border) !important;
      color: var(--kv-on-gold) !important;
      font-weight: 600;
    }
    .grid {
      display: grid;
      grid-template-columns: minmax(0, 1fr) minmax(0, 1.3fr);
      gap: var(--kv-space-6);
      margin-bottom: var(--kv-space-6);
    }
    .inv-card__top { display: flex; justify-content: space-between; align-items: center; margin-bottom: var(--kv-space-3); }
    .inv-card__total { margin-bottom: var(--kv-space-2); color: var(--kv-espresso); }
    .inv-card__foot { display: flex; gap: var(--kv-space-2); margin-top: var(--kv-space-4); }
    .shortcuts {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: var(--kv-space-3);
    }
    .shortcut {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 8px;
      padding: var(--kv-space-3) var(--kv-space-2);
      border-radius: var(--kv-radius-control);
      border: 1px solid var(--kv-sand-soft);
      color: var(--kv-espresso);
      text-decoration: none;
      font-size: 13px;
      font-weight: 500;
      text-align: center;
      transition: background var(--kv-dur-fast) var(--kv-ease), border-color var(--kv-dur-fast) var(--kv-ease);
      &:hover { background: var(--kv-linen-hover); border-color: var(--kv-gold); }
    }
    .shortcut__icon {
      width: 40px;
      height: 40px;
      border-radius: var(--kv-radius-control);
      background: var(--kv-linen);
      color: var(--kv-walnut);
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }
    .news__head { display: flex; justify-content: space-between; align-items: center; margin-bottom: var(--kv-space-4); }
    .link { color: var(--kv-gold-deep); font-weight: 600; font-size: 13px; }
    .news__list { display: flex; flex-direction: column; gap: var(--kv-space-4); }
    .news__item {
      padding-bottom: var(--kv-space-4);
      border-bottom: 1px solid var(--kv-sand-soft);
      &:last-child { padding-bottom: 0; border-bottom: 0; }
      p { margin: 6px 0 0; line-height: 1.55; }
    }
    .news__top { display: flex; align-items: center; gap: var(--kv-space-2); flex-wrap: wrap; span.kv-caption { margin-left: auto; } }
    .pin {
      padding: 1px 7px;
      border-radius: 4px;
      background: var(--kv-gold-surface);
      color: var(--kv-on-gold);
      border: 1px solid var(--kv-gold-border);
      font-size: 11px;
      font-weight: 700;
    }
    @media (max-width: 820px) {
      .grid { grid-template-columns: 1fr; }
      .shortcuts { grid-template-columns: repeat(2, 1fr); }
    }
  `,
})
export class ResidentHome {
  private readonly store = inject(DemoStore);
  private readonly auth = inject(AuthService);

  protected readonly user = this.auth.currentUser;
  protected readonly apartmentCode = computed(() => this.user()?.apartment || 'A-05.03');
  protected readonly invoiceStatus = INVOICE_STATUS;

  protected readonly currentInvoice = computed(() => {
    const code = this.apartmentCode();
    return this.store.invoices().find((i) => i.apartment === code) ?? this.store.invoices()[0];
  });

  protected readonly announcements = computed(() => this.store.announcements().slice(0, 3));

  protected readonly shortcuts: { path: string; label: string; icon: IconName }[] = [
    { path: 'requests', label: 'Phản ánh', icon: 'request' },
    { path: 'vehicles', label: 'Đăng ký xe', icon: 'vehicle' },
    { path: 'guests', label: 'Đăng ký khách', icon: 'guest' },
    { path: 'bookings', label: 'Đặt tiện ích', icon: 'booking' },
    { path: 'declaration', label: 'Kê khai', icon: 'declaration' },
    { path: 'surveys', label: 'Khảo sát', icon: 'survey' },
    { path: 'elections', label: 'Bầu cử BQT', icon: 'election' },
    { path: 'chat', label: 'Nhắn BQL', icon: 'chat' },
  ];
}
