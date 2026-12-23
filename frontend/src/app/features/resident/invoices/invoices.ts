import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzDrawerModule } from 'ng-zorro-antd/drawer';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { NzRadioModule } from 'ng-zorro-antd/radio';
import { FormsModule } from '@angular/forms';

import { AppStore } from '../../../core/api/app-store';
import { AuthService } from '../../../core/auth/auth.service';
import { INVOICE_STATUS, Invoice } from '../../../core/api/models';
import { PageHeader } from '../../../shared/components/page-header';
import { StatusTag } from '../../../shared/components/status-tag';
import { DatePipeKv, PeriodPipe, VndPipe } from '../../../shared/pipes/format.pipes';

interface VietQrInfo {
  txnRef: string;
  qrImageUrl: string;
  bankName: string;
  accountNumber: string;
  accountName: string;
  amount: number;
  transferContent: string;
}

@Component({
  selector: 'kv-resident-invoices',
  imports: [FormsModule, NzButtonModule, NzDrawerModule, NzModalModule, NzRadioModule, PageHeader, StatusTag, VndPipe, DatePipeKv, PeriodPipe],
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
                <button nz-button nzType="primary" nzSize="small" (click)="openPay(inv, $event)">Thanh toán</button>
              } @else {
                <span class="kv-caption">{{ methodLabel(inv.method) }}</span>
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
              <button nz-button nzType="primary" nzSize="large" nzBlock (click)="openPay(inv)">
                Thanh toán (VietQR / Tiền mặt)
              </button>
            }
          }
        </ng-container>
      </nz-drawer>

      <nz-modal
        [nzVisible]="!!payingInvoice()"
        [nzTitle]="payingInvoice() ? 'Thanh toán hóa đơn ' + payingInvoice()!.code : ''"
        [nzFooter]="null"
        (nzOnCancel)="closePay()"
      >
        <ng-container *nzModalContent>
          @if (payingInvoice(); as inv) {
            <nz-radio-group [ngModel]="payMethod()" (ngModelChange)="switchMethod($event)" nzButtonStyle="solid" class="method-tabs">
              <label nz-radio-button nzValue="VIETQR">Chuyển khoản VietQR</label>
              <label nz-radio-button nzValue="CASH">Tiền mặt tại quầy BQL</label>
            </nz-radio-group>

            @if (payMethod() === 'VIETQR') {
              @if (loadingQr()) {
                <p class="kv-caption center">Đang tạo mã VietQR...</p>
              } @else if (qrInfo(); as qr) {
                <div class="qr-box">
                  <img [src]="qr.qrImageUrl" alt="Mã VietQR thanh toán" class="qr-img" />
                  <div class="qr-meta">
                    <div><span>Ngân hàng</span><strong>{{ qr.bankName }}</strong></div>
                    <div><span>Số tài khoản</span><strong class="kv-num">{{ qr.accountNumber }}</strong></div>
                    <div><span>Chủ tài khoản</span><strong>{{ qr.accountName }}</strong></div>
                    <div><span>Số tiền</span><strong class="kv-num">{{ qr.amount | vnd }}</strong></div>
                    <div><span>Nội dung CK</span><strong class="kv-num">{{ qr.transferContent }}</strong></div>
                  </div>
                  <button nz-button nzType="primary" nzSize="large" nzBlock [nzLoading]="confirming()" (click)="confirmVietQr()">
                    Tôi đã chuyển khoản
                  </button>
                </div>
              }
            } @else {
              <div class="cash-box">
                <p>Quý cư dân vui lòng nộp tiền mặt trực tiếp tại <strong>Văn phòng Ban quản lý · Tầng trệt</strong> (08:00 – 17:30 hằng ngày).</p>
                <div class="qr-meta">
                  <div><span>Mã hóa đơn</span><strong class="kv-num">{{ inv.code }}</strong></div>
                  <div><span>Căn hộ</span><strong class="kv-num">{{ inv.apartment }}</strong></div>
                  <div><span>Số tiền cần nộp</span><strong class="kv-num">{{ inv.total | vnd }}</strong></div>
                </div>
                <p class="kv-caption">Sau khi thu ngân xác nhận, trạng thái hóa đơn sẽ tự động chuyển sang <strong>Đã thanh toán</strong>.</p>
                <button nz-button nzBlock (click)="closePay()">Đã hiểu</button>
              </div>
            }
          }
        </ng-container>
      </nz-modal>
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
    .method-tabs { display: flex; width: 100%; margin-bottom: var(--kv-space-4); }
    .method-tabs label { flex: 1; text-align: center; }
    .center { text-align: center; padding: var(--kv-space-6) 0; }
    .qr-box { display: flex; flex-direction: column; align-items: center; gap: var(--kv-space-4); }
    .qr-img { width: 220px; height: auto; border-radius: var(--kv-radius-control); border: 1px solid var(--kv-sand); }
    .qr-meta {
      width: 100%;
      padding: var(--kv-space-3);
      border-radius: var(--kv-radius-control);
      background: var(--kv-linen);
      display: flex;
      flex-direction: column;
      gap: 6px;
      div { display: flex; justify-content: space-between; gap: var(--kv-space-3); font-size: 13px; }
      span { color: var(--kv-text-secondary); }
    }
    .cash-box { display: flex; flex-direction: column; gap: var(--kv-space-4); }
  `,
})
export class ResidentInvoices {
  private readonly store = inject(AppStore);
  private readonly auth = inject(AuthService);
  private readonly msg = inject(NzMessageService);

  protected readonly invoiceStatus = INVOICE_STATUS;
  protected readonly apt = computed(() => this.auth.currentUser()?.apartment || '05.03');
  protected readonly myInvoices = computed(() => {
    const mine = this.store.invoices().filter((i) => i.apartment === this.apt());
    return mine.length ? mine : this.store.invoices().slice(0, 4);
  });
  protected readonly selected = signal<Invoice | null>(null);
  protected readonly payingInvoice = signal<Invoice | null>(null);
  protected readonly payMethod = signal<'VIETQR' | 'CASH'>('VIETQR');
  protected readonly loadingQr = signal(false);
  protected readonly confirming = signal(false);
  protected readonly qrInfo = signal<VietQrInfo | null>(null);

  protected methodLabel(m?: string) {
    if (m === 'VIETQR') return 'Đã chuyển khoản VietQR';
    if (m === 'CASH') return 'Đã thu tiền mặt';
    return m || 'Đã thanh toán';
  }

  protected async openPay(inv: Invoice, ev?: Event) {
    ev?.stopPropagation();
    this.payingInvoice.set(inv);
    this.payMethod.set('VIETQR');
    await this.loadQr(inv);
  }

  protected async switchMethod(m: 'VIETQR' | 'CASH') {
    this.payMethod.set(m);
    const inv = this.payingInvoice();
    if (m === 'VIETQR' && inv && !this.qrInfo()) {
      await this.loadQr(inv);
    }
  }

  private async loadQr(inv: Invoice) {
    this.loadingQr.set(true);
    this.qrInfo.set(null);
    try {
      const qr = await this.store.createVietQr(inv.code);
      this.qrInfo.set(qr);
    } catch {
      this.msg.error('Không thể tạo mã VietQR lúc này.');
    } finally {
      this.loadingQr.set(false);
    }
  }

  protected async confirmVietQr() {
    const inv = this.payingInvoice();
    if (!inv) return;
    this.confirming.set(true);
    try {
      await this.store.confirmVietQr(inv.code);
      this.msg.success(`Đã gửi báo chuyển khoản VietQR cho hóa đơn ${inv.code}. Kế toán sẽ đối soát và xác nhận.`);
      this.closePay();
      this.selected.set(null);
    } catch {
      this.msg.error('Xác nhận thanh toán thất bại.');
    } finally {
      this.confirming.set(false);
    }
  }

  protected closePay() {
    this.payingInvoice.set(null);
    this.qrInfo.set(null);
  }
}
