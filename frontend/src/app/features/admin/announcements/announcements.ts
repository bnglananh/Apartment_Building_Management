import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCheckboxModule } from 'ng-zorro-antd/checkbox';
import { NzDrawerModule } from 'ng-zorro-antd/drawer';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzInputNumberModule } from 'ng-zorro-antd/input-number';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalModule, NzModalService } from 'ng-zorro-antd/modal';
import { NzSelectModule } from 'ng-zorro-antd/select';

import { DemoStore } from '../../../core/api/demo-store';
import { ANNOUNCEMENT_SCOPE_LABEL, Announcement, AnnouncementScope } from '../../../core/api/models';
import { Icon } from '../../../shared/components/icon';
import { PageHeader } from '../../../shared/components/page-header';
import { StatusTag } from '../../../shared/components/status-tag';
import { DateTimePipeKv } from '../../../shared/pipes/format.pipes';

@Component({
  selector: 'kv-announcements',
  imports: [
    FormsModule,
    NzButtonModule,
    NzCheckboxModule,
    NzDrawerModule,
    NzFormModule,
    NzInputModule,
    NzInputNumberModule,
    NzModalModule,
    NzSelectModule,
    Icon,
    PageHeader,
    StatusTag,
    DateTimePipeKv,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="kv-page">
      <kv-page-header title="Thông báo" subtitle="Đăng và ghim thông báo theo phạm vi toàn chung cư, tòa nhà, tầng hoặc căn hộ">
        <button nz-button nzType="primary" (click)="openForm()">
          <kv-icon name="add" [size]="16" /> Đăng thông báo
        </button>
      </kv-page-header>

      <div class="filters">
        <nz-input-wrapper class="search">
          <kv-icon nzInputPrefix name="search" [size]="16" />
          <input nz-input placeholder="Tìm tiêu đề, nội dung..." [ngModel]="query()" (ngModelChange)="query.set($event)" />
        </nz-input-wrapper>
        <nz-select [ngModel]="scopeFilter()" (ngModelChange)="scopeFilter.set($event)" nzAllowClear nzPlaceHolder="Tất cả phạm vi" style="width: 190px">
          @for (s of scopes; track s) {
            <nz-option [nzValue]="s" [nzLabel]="scopeLabel[s]" />
          }
        </nz-select>
      </div>

      <div class="list">
        @for (a of filtered(); track a.id; let i = $index) {
          <article class="kv-card kv-stagger item" [style.--i]="i">
            <div class="item__top">
              <div class="badges">
                @if (a.pinned) {
                  <span class="pin-badge">Đã ghim</span>
                }
                <kv-status [label]="formatScope(a)" tone="info" />
              </div>
              <span class="kv-caption kv-num">{{ a.createdAt | kvDateTime }} · {{ a.author }}</span>
            </div>
            <h2 class="kv-h2 item__title">{{ a.title }}</h2>
            <p class="item__body">{{ a.content }}</p>
            <div class="item__actions">
              <button nz-button nzSize="small" (click)="store.togglePinAnnouncement(a.id)">
                {{ a.pinned ? 'Bỏ ghim' : 'Ghim lên đầu' }}
              </button>
              <button nz-button nzSize="small" nzDanger (click)="confirmDelete(a)">
                <kv-icon name="trash" [size]="14" /> Xóa
              </button>
            </div>
          </article>
        }
      </div>

      <nz-drawer
        [nzVisible]="drawerOpen()"
        nzTitle="Đăng thông báo mới"
        [nzWidth]="500"
        (nzOnClose)="drawerOpen.set(false)"
        [nzFooter]="footerTpl"
      >
        <ng-container *nzDrawerContent>
          <form nz-form nzLayout="vertical">
            <nz-form-item>
              <nz-form-label nzRequired>Tiêu đề</nz-form-label>
              <nz-form-control>
                <input nz-input [(ngModel)]="draft.title" name="title" placeholder="VD: Lịch bảo trì định kỳ hệ thống PCCC" />
              </nz-form-control>
            </nz-form-item>
            <nz-form-item>
              <nz-form-label nzRequired>Phạm vi gửi</nz-form-label>
              <nz-form-control>
                <nz-select [(ngModel)]="draft.scope" name="scope">
                  @for (s of scopes; track s) {
                    <nz-option [nzValue]="s" [nzLabel]="scopeLabel[s]" />
                  }
                </nz-select>
              </nz-form-control>
            </nz-form-item>
            @if (draft.scope === 'BUILDING' || draft.scope === 'FLOOR') {
              <div class="two-col">
                <nz-form-item>
                  <nz-form-label nzRequired>Tòa nhà</nz-form-label>
                  <nz-form-control>
                    <nz-select [(ngModel)]="draft.building" name="building">
                      @for (b of store.buildingList(); track b.code) {
                        <nz-option [nzValue]="b.code" [nzLabel]="b.name" />
                      }
                    </nz-select>
                  </nz-form-control>
                </nz-form-item>
                @if (draft.scope === 'FLOOR') {
                  <nz-form-item>
                    <nz-form-label nzRequired>Tầng</nz-form-label>
                    <nz-form-control>
                      <nz-input-number [(ngModel)]="draft.floor" name="floor" [nzMin]="1" [nzMax]="40" style="width: 100%" />
                    </nz-form-control>
                  </nz-form-item>
                }
              </div>
            }
            @if (draft.scope === 'APARTMENT') {
              <nz-form-item>
                <nz-form-label nzRequired>Mã căn hộ</nz-form-label>
                <nz-form-control>
                  <input nz-input [(ngModel)]="draft.apartment" name="apartment" placeholder="VD: A-05.03" />
                </nz-form-control>
              </nz-form-item>
            }
            <nz-form-item>
              <nz-form-label nzRequired>Nội dung thông báo</nz-form-label>
              <nz-form-control>
                <textarea nz-input [(ngModel)]="draft.content" name="content" rows="5" placeholder="Nhập nội dung chi tiết gửi tới cư dân..."></textarea>
              </nz-form-control>
            </nz-form-item>
            <label nz-checkbox [(ngModel)]="draft.pinned" name="pinned">Ghim thông báo ở đầu bảng tin cư dân</label>
          </form>
        </ng-container>
        <ng-template #footerTpl>
          <div class="drawer-foot">
            <button nz-button (click)="drawerOpen.set(false)">Hủy</button>
            <button nz-button nzType="primary" (click)="publish()">Đăng & gửi thông báo</button>
          </div>
        </ng-template>
      </nz-drawer>
    </div>
  `,
  styles: `
    .filters {
      display: flex;
      gap: var(--kv-space-3);
      margin-bottom: var(--kv-space-4);
      flex-wrap: wrap;
    }
    .search { width: 300px; }
    .list {
      display: flex;
      flex-direction: column;
      gap: var(--kv-space-4);
    }
    .item__top {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: var(--kv-space-3);
      margin-bottom: var(--kv-space-2);
      flex-wrap: wrap;
    }
    .badges {
      display: flex;
      align-items: center;
      gap: var(--kv-space-2);
    }
    .pin-badge {
      padding: 2px 8px;
      border-radius: 4px;
      background: var(--kv-gold-surface);
      color: var(--kv-on-gold);
      border: 1px solid var(--kv-gold-border);
      font-size: 11px;
      font-weight: 700;
    }
    .item__title { margin-bottom: var(--kv-space-2); }
    .item__body {
      margin: 0 0 var(--kv-space-4);
      color: var(--kv-text-secondary);
      line-height: 1.6;
    }
    .item__actions {
      display: flex;
      gap: var(--kv-space-2);
      justify-content: flex-end;
    }
    .two-col {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: var(--kv-space-3);
    }
    .drawer-foot {
      display: flex;
      justify-content: flex-end;
      gap: var(--kv-space-2);
    }
  `,
})
export class Announcements {
  protected readonly store = inject(DemoStore);
  private readonly msg = inject(NzMessageService);
  private readonly modal = inject(NzModalService);

  protected readonly scopeLabel = ANNOUNCEMENT_SCOPE_LABEL;
  protected readonly scopes: AnnouncementScope[] = ['ALL', 'BUILDING', 'FLOOR', 'APARTMENT'];

  protected readonly query = signal('');
  protected readonly scopeFilter = signal<AnnouncementScope | null>(null);
  protected readonly drawerOpen = signal(false);

  protected draft: Omit<Announcement, 'id' | 'author' | 'createdAt'> = {
    title: '',
    content: '',
    scope: 'ALL',
    building: 'A',
    floor: 5,
    apartment: '',
    pinned: false,
  };

  protected readonly filtered = computed(() => {
    const q = this.query().trim().toLowerCase();
    const s = this.scopeFilter();
    return [...this.store.announcements()]
      .filter((a) => {
        if (s && a.scope !== s) return false;
        if (!q) return true;
        return a.title.toLowerCase().includes(q) || a.content.toLowerCase().includes(q);
      })
      .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.createdAt.getTime() - a.createdAt.getTime());
  });

  protected formatScope(a: Announcement) {
    if (a.scope === 'BUILDING') return `Block ${a.building}`;
    if (a.scope === 'FLOOR') return `Block ${a.building} · Tầng ${a.floor}`;
    if (a.scope === 'APARTMENT') return `Căn ${a.apartment}`;
    return 'Toàn chung cư';
  }

  protected openForm() {
    this.draft = { title: '', content: '', scope: 'ALL', building: 'A', floor: 5, apartment: '', pinned: false };
    this.drawerOpen.set(true);
  }

  protected publish() {
    if (!this.draft.title.trim() || !this.draft.content.trim()) {
      this.msg.warning('Vui lòng nhập tiêu đề và nội dung thông báo.');
      return;
    }
    this.store.addAnnouncement({
      id: `an${Date.now()}`,
      ...this.draft,
      author: 'Ban quản lý',
      createdAt: new Date(),
    });
    this.msg.success('Đã đăng thông báo và gửi realtime tới cư dân.');
    this.drawerOpen.set(false);
  }

  protected confirmDelete(a: Announcement) {
    this.modal.confirm({
      nzTitle: 'Xóa thông báo này?',
      nzContent: a.title,
      nzOkText: 'Xóa',
      nzOkDanger: true,
      nzCancelText: 'Hủy',
      nzOnOk: () => {
        this.store.removeAnnouncement(a.id);
        this.msg.success('Đã xóa thông báo.');
      },
    });
  }
}
