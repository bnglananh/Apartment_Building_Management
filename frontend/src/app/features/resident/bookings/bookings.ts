import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzDrawerModule } from 'ng-zorro-antd/drawer';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzMessageService } from 'ng-zorro-antd/message';

import { DemoStore } from '../../../core/api/demo-store';
import { AuthService } from '../../../core/auth/auth.service';
import { Amenity, BOOKING_STATUS } from '../../../core/api/models';
import { PageHeader } from '../../../shared/components/page-header';
import { StatusTag } from '../../../shared/components/status-tag';
import { VndPipe } from '../../../shared/pipes/format.pipes';

const SLOTS = ['08:00-10:00', '10:00-12:00', '14:00-16:00', '16:00-18:00', '18:00-20:00', '20:00-21:00'];

@Component({
  selector: 'kv-resident-bookings',
  imports: [FormsModule, NzButtonModule, NzDrawerModule, NzFormModule, NzInputModule, PageHeader, StatusTag, VndPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="kv-page">
      <kv-page-header title="Đặt tiện ích nội khu" subtitle="Chọn tiện ích và khung giờ trống; hệ thống tự động chặn khung giờ đã có cư dân đặt" />

      <div class="grid">
        @for (a of activeAmenities(); track a.id; let i = $index) {
          <article class="kv-card kv-stagger" [style.--i]="i">
            <h2 class="kv-h2">{{ a.name }}</h2>
            <div class="kv-caption">{{ a.location }} · {{ a.openTime }}–{{ a.closeTime }}</div>
            <p class="desc">{{ a.description }}</p>
            <div class="foot">
              <strong class="kv-num">{{ a.pricePerHour ? (a.pricePerHour | vnd) + '/giờ' : 'Miễn phí' }}</strong>
              <button nz-button nzType="primary" nzSize="small" (click)="openBook(a)">Đặt lịch</button>
            </div>
          </article>
        }
      </div>

      <section class="kv-card my-bookings">
        <h2 class="kv-card__title">Lịch đã đặt của căn {{ apt() }}</h2>
        @for (b of myBookings(); track b.id) {
          <div class="bk-row">
            <div>
              <strong>{{ b.amenityName }}</strong>
              <div class="kv-caption kv-num">{{ b.date }} · {{ b.startTime }} – {{ b.endTime }}</div>
            </div>
            <div class="bk-right">
              <kv-status [meta]="bookingStatus[b.status]" />
              @if (b.status === 'confirmed') {
                <button nz-button nzSize="small" nzDanger (click)="cancel(b.id)">Hủy</button>
              }
            </div>
          </div>
        } @empty {
          <p class="kv-caption">Bạn chưa có lịch đặt tiện ích nào.</p>
        }
      </section>

      <nz-drawer [nzVisible]="!!bookingAmenity()" [nzTitle]="bookingAmenity() ? 'Đặt ' + bookingAmenity()!.name : ''" [nzWidth]="440" (nzOnClose)="bookingAmenity.set(null)" [nzFooter]="footTpl">
        <ng-container *nzDrawerContent>
          <form nz-form nzLayout="vertical">
            <nz-form-item>
              <nz-form-label nzRequired>Ngày sử dụng</nz-form-label>
              <nz-form-control><input nz-input type="date" [(ngModel)]="date" name="date" /></nz-form-control>
            </nz-form-item>
            <nz-form-item>
              <nz-form-label nzRequired>Chọn khung giờ</nz-form-label>
              <div class="slots">
                @for (slot of slots; track slot) {
                  <button
                    type="button"
                    class="slot"
                    [class.on]="selectedSlot() === slot"
                    [class.busy]="isTaken(slot)"
                    [disabled]="isTaken(slot)"
                    (click)="selectedSlot.set(slot)"
                  >
                    {{ slot }}
                  </button>
                }
              </div>
            </nz-form-item>
            <nz-form-item>
              <nz-form-label>Ghi chú</nz-form-label>
              <nz-form-control><input nz-input [(ngModel)]="note" name="note" placeholder="VD: Sinh nhật gia đình" /></nz-form-control>
            </nz-form-item>
          </form>
        </ng-container>
        <ng-template #footTpl>
          <div class="drawer-foot">
            <button nz-button (click)="bookingAmenity.set(null)">Hủy</button>
            <button nz-button nzType="primary" (click)="confirmBook()">Xác nhận đặt</button>
          </div>
        </ng-template>
      </nz-drawer>
    </div>
  `,
  styles: `
    .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: var(--kv-space-4); margin-bottom: var(--kv-space-6); }
    .desc { margin: var(--kv-space-2) 0 var(--kv-space-4); color: var(--kv-text-secondary); font-size: 13px; line-height: 1.5; }
    .foot { display: flex; justify-content: space-between; align-items: center; }
    .bk-row { display: flex; justify-content: space-between; align-items: center; padding: var(--kv-space-3) 0; border-bottom: 1px solid var(--kv-sand-soft); &:last-child { border-bottom: 0; } }
    .bk-right { display: flex; align-items: center; gap: var(--kv-space-2); }
    .slots { display: grid; grid-template-columns: repeat(2, 1fr); gap: var(--kv-space-2); }
    .slot {
      padding: 10px;
      border: 1px solid var(--kv-sand);
      border-radius: var(--kv-radius-control);
      background: var(--kv-white);
      color: var(--kv-espresso);
      font-weight: 500;
      cursor: pointer;
      &.on { background: var(--kv-espresso); color: var(--kv-ivory); border-color: var(--kv-espresso); }
      &.busy { background: var(--kv-linen); color: var(--kv-text-secondary); text-decoration: line-through; cursor: not-allowed; }
    }
    .drawer-foot { display: flex; justify-content: flex-end; gap: var(--kv-space-2); }
  `,
})
export class ResidentBookings {
  private readonly store = inject(DemoStore);
  private readonly auth = inject(AuthService);
  private readonly msg = inject(NzMessageService);

  protected readonly bookingStatus = BOOKING_STATUS;
  protected readonly slots = SLOTS;
  protected readonly apt = computed(() => this.auth.currentUser()?.apartment || 'A-05.03');
  protected readonly activeAmenities = computed(() => this.store.amenities().filter((a) => a.active));
  protected readonly myBookings = computed(() => this.store.amenityBookings().filter((b) => b.apartment === this.apt()));

  protected readonly bookingAmenity = signal<Amenity | null>(null);
  protected readonly selectedSlot = signal<string>('');
  protected date = new Date().toISOString().slice(0, 10);
  protected note = '';

  protected openBook(a: Amenity) {
    this.bookingAmenity.set(a);
    this.selectedSlot.set('');
    this.note = '';
  }

  protected isTaken(slot: string): boolean {
    const a = this.bookingAmenity();
    if (!a) return false;
    const [startTime, endTime] = slot.split('-');
    return this.store.amenityBookings().some(
      (b) => b.status === 'confirmed' && b.amenityId === a.id && b.date === this.date && b.startTime < endTime && startTime < b.endTime,
    );
  }

  protected confirmBook() {
    const a = this.bookingAmenity();
    if (!a || !this.selectedSlot()) {
      this.msg.warning('Vui lòng chọn khung giờ.');
      return;
    }
    const [startTime, endTime] = this.selectedSlot().split('-');
    const res = this.store.addBooking({
      id: `bk${Date.now()}`,
      amenityId: a.id,
      amenityName: a.name,
      apartment: this.apt(),
      userName: this.auth.currentUser()?.fullName || 'Nguyễn Văn Minh',
      date: this.date,
      startTime,
      endTime,
      status: 'confirmed',
      note: this.note.trim() || undefined,
    });
    if (!res.ok) {
      this.msg.error(res.error!);
      return;
    }
    this.msg.success(`Đã đặt ${a.name} (${this.date} · ${startTime}–${endTime}).`);
    this.bookingAmenity.set(null);
  }

  protected cancel(id: string) {
    this.store.cancelBooking(id);
    this.msg.info('Đã hủy lịch đặt tiện ích.');
  }
}
