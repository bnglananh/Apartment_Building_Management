import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzDrawerModule } from 'ng-zorro-antd/drawer';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalModule, NzModalService } from 'ng-zorro-antd/modal';

import { DemoStore } from '../../../core/api/demo-store';
import { AuthService } from '../../../core/auth/auth.service';
import { INVOICE_STATUS, Invoice } from '../../../core/api/models';
import { PageHeader } from '../../../shared/components/page-header';
import { StatusTag } from '../../../shared/components/status-tag';
import { DatePipeKv, PeriodPipe, VndPipe } from '../../../shared/pipes/format.pipes';

@Component({
  selector: 'kv-resident-invoices',
  imports: [NzButtonModule, NzDrawerModule, NzModalModule, PageHeader, StatusTag, VndPipe, DatePipeKv, PeriodPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="kv-page">
      <kv-page-header title="Hóa đơn của căn hộ" [subtitle]="'Danh sách hóa đơn phí quản lý, điện, nước, gửi xe của căn ' + apt()" />

      <div class="list">
        @for (inv of myInvoices(); track inv.code; let i = $index) {
          <article class="kv-card kv-card--hover kv-stagger row" [style.--i]="i" (click)="selected.set(inv)">
            <div>
              <div class="row__top">
                <strong class="kv-h2">{{ inv.period | kvPeriod }}</strong>
                <kv-status [meta]="invoiceStatus[inv.status]" />
              </div>
              <div class="kv-caption kv-num">Mã HĐ: {{ inv.code }} · Hạn thanh toán: {{ inv.dueDate | kvDate }}</div>
            </div>
            <div class="row__right">
              <div class="total kv-num">{{ inv.total | vnd }}</div>
              @if (inv.status === 'unpaid' || inv.status === 'overdue') {
                <button nz-button nzType="primary" nzSize="small" (click)="payOnline(inv, $event)">Thanh toán VNPay</button>
              } @else {
                <span class="kv-caption">{{ inv.method || 'Đã thanh toán' }}</span>
              }
            </div>
          </article>
        }
      </div>

      <nz-drawer
        [nzVisible]="!!selected()"
        [nzTitle]="selected() ? 'Chi tiết hóa đơn ' + selected()!.code : ''"
        [nzWidth]="480"
        (nzOnClose)="selected.set(null)"
      >
        <ng-container *nzDrawerContent>
          @if (selected(); as inv) {
            <div class="detail-head">
              <div>
                <div class="kv-overline">{{ inv.period | kvPeriod }}</div>
                <div class="kv-display kv-num">{{ inv.total | vnd }}</div>
              </div>
              <kv-status [meta]="invoiceStatus[inv.status]" />
            </div>
            <div class="items">
              @for (it of inv.items; track it.name) {
                <div class="item">
                  <div>
                    <strong>{{ it.name }}</strong>
                    <div class="kv-caption">{{ it.detail }}</div>
                  </div>
                  <strong class="kv-num">{{ it.amount | vnd }}</strong>
                </div>
              }
            </div>
            @if (inv.status === 'unpaid' || inv.status === 'overdue') {
              <button nz-button nzType="primary" nzSize="large" nzBlock (click)="payOnline(inv)">
                Thanh toán online qua VNPay
              </button>
            }
          }
        </ng-container>
      </nz-drawer>
    </div>
  `,
  styles: `
    .list { display: flex; flex-direction: column; gap: var(--kv-space-4); }
    .row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: var(--kv-space-4);
      flex-wrap: wrap;
    }
    .row__top { display: flex; align-items: center; gap: var(--kv-space-3); margin-bottom: 4px; }
    .row__right { display: flex; flex-direction: column; align-items: flex-end; gap: 6px; }
    .total { font: 600 20px/1.2 var(--kv-font-display); color: var(--kv-espresso); }
    .detail-head {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      padding-bottom: var(--kv-space-4);
      border-bottom: 1px solid var(--kv-sand);
      margin-bottom: var(--kv-space-4);
    }
    .items { display: flex; flex-direction: column; gap: var(--kv-space-3); margin-bottom: var(--kv-space-6); }
    .item {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: var(--kv-space-3);
      padding-bottom: var(--kv-space-3);
      border-bottom: 1px solid var(--kv-sand-soft);
    }
  `,
})
export class ResidentInvoices {
  private readonly store = inject(DemoStore);
  private readonly auth = inject(AuthService);
  private readonly msg = inject(NzMessageService);
  private readonly modal = inject(NzModalService);

  protected readonly invoiceStatus = INVOICE_STATUS;
  protected readonly apt = computed(() => this.auth.currentUser()?.apartment || 'A-05.03');
  protected readonly myInvoices = computed(() => {
    const mine = this.store.invoices().filter((i) => i.apartment === this.apt());
    return mine.length ? mine : this.store.invoices().slice(0, 4);
  });
  protected readonly selected = signal<Invoice | null>(null);

  protected payOnline(inv: Invoice, ev?: Event) {
    ev?.stopPropagation();
    this.modal.confirm({
      nzTitle: 'Thanh toán hóa đơn qua VNPay',
      nzContent: `Xác nhận thanh toán ${inv.total.toLocaleString('vi-VN')} ₫ cho hóa đơn ${inv.code}?`,
      nzOkText: 'Thanh toán ngay',
      nzCancelText: 'Để sau',
      nzOnOk: () => {
        this.store.setInvoiceStatus(inv.code, 'paid');
        this.selected.set(null);
        this.msg.success(`Thanh toán thành công hóa đơn ${inv.code}.`);
      },
    });
  }
}
