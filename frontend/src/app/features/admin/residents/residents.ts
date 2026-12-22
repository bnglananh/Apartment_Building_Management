import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCheckboxModule } from 'ng-zorro-antd/checkbox';
import { NzDrawerModule } from 'ng-zorro-antd/drawer';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalModule, NzModalService } from 'ng-zorro-antd/modal';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzTableModule } from 'ng-zorro-antd/table';

import { DemoStore } from '../../../core/api/demo-store';
import { RELATION_LABEL, Relation, ResidentRecord } from '../../../core/api/models';
import { Icon } from '../../../shared/components/icon';
import { PageHeader } from '../../../shared/components/page-header';
import { StatusTag } from '../../../shared/components/status-tag';
import { DatePipeKv } from '../../../shared/pipes/format.pipes';

@Component({
  selector: 'kv-residents',
  imports: [
    FormsModule,
    NzButtonModule,
    NzCheckboxModule,
    NzDrawerModule,
    NzFormModule,
    NzInputModule,
    NzModalModule,
    NzSelectModule,
    NzTableModule,
    Icon,
    PageHeader,
    StatusTag,
    DatePipeKv,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="kv-page">
      <kv-page-header title="Nhân khẩu" subtitle="Quản lý danh sách cư dân, thông tin CCCD và chỉ định chủ hộ (mỗi căn 1 chủ hộ)">
        <button nz-button nzType="primary" (click)="openForm()">
          <kv-icon name="add" [size]="16" /> Thêm nhân khẩu
        </button>
      </kv-page-header>

      <div class="kv-table-card">
        <div class="toolbar">
          <nz-input-wrapper class="search">
            <kv-icon nzInputPrefix name="search" [size]="16" />
            <input nz-input placeholder="Tìm họ tên, mã căn, CCCD, SĐT..." [ngModel]="query()" (ngModelChange)="query.set($event)" />
          </nz-input-wrapper>
          <nz-select [ngModel]="onlyHead()" (ngModelChange)="onlyHead.set($event)" style="width: 180px">
            <nz-option [nzValue]="false" nzLabel="Tất cả nhân khẩu" />
            <nz-option [nzValue]="true" nzLabel="Chỉ chủ hộ" />
          </nz-select>
          <span class="kv-caption count">{{ filtered().length }} nhân khẩu</span>
        </div>

        <nz-table [nzData]="filtered()" [nzPageSize]="10">
          <thead>
            <tr>
              <th>Họ và tên</th>
              <th>Căn hộ</th>
              <th>Vai trò</th>
              <th>Ngày sinh</th>
              <th>CCCD</th>
              <th>Liên hệ</th>
              <th class="kv-right">Thao tác</th>
            </tr>
          </thead>
          <tbody>
            @for (r of filtered(); track r.id) {
              <tr>
                <td>
                  <div class="name-cell">
                    <strong>{{ r.fullName }}</strong>
                    @if (r.householdHead) {
                      <span class="head-badge">Chủ hộ</span>
                    }
                  </div>
                </td>
                <td class="kv-num"><strong>{{ r.apartment }}</strong></td>
                <td><kv-status [label]="relationLabel[r.relation]" [tone]="r.householdHead ? 'success' : 'neutral'" /></td>
                <td class="kv-num kv-secondary">{{ r.birthDate | kvDate }}</td>
                <td class="kv-num kv-secondary">{{ r.idNumber || '—' }}</td>
                <td class="kv-num">{{ r.phone || '—' }}</td>
                <td class="kv-right">
                  <div class="kv-row-actions">
                    <button nz-button nzType="text" nzSize="small" (click)="openForm(r)">
                      <kv-icon name="edit" [size]="16" />
                    </button>
                    <button nz-button nzType="text" nzSize="small" nzDanger (click)="confirmDelete(r)">
                      <kv-icon name="trash" [size]="16" />
                    </button>
                  </div>
                </td>
              </tr>
            }
          </tbody>
        </nz-table>
      </div>

      <nz-drawer
        [nzVisible]="drawerOpen()"
        [nzTitle]="editingId() ? 'Cập nhật nhân khẩu' : 'Thêm nhân khẩu mới'"
        [nzWidth]="460"
        (nzOnClose)="drawerOpen.set(false)"
        [nzFooter]="footerTpl"
      >
        <ng-container *nzDrawerContent>
          <form nz-form nzLayout="vertical">
            <nz-form-item>
              <nz-form-label nzRequired>Họ và tên</nz-form-label>
              <nz-form-control>
                <input nz-input [(ngModel)]="draft.fullName" name="fullName" placeholder="VD: Nguyễn Văn Minh" />
              </nz-form-control>
            </nz-form-item>
            <div class="two-col">
              <nz-form-item>
                <nz-form-label nzRequired>Mã căn hộ</nz-form-label>
                <nz-form-control>
                  <input nz-input [(ngModel)]="draft.apartment" name="apartment" placeholder="VD: A-05.03" />
                </nz-form-control>
              </nz-form-item>
              <nz-form-item>
                <nz-form-label nzRequired>Quan hệ</nz-form-label>
                <nz-form-control>
                  <nz-select [(ngModel)]="draft.relation" name="relation">
                    @for (rel of relations; track rel) {
                      <nz-option [nzValue]="rel" [nzLabel]="relationLabel[rel]" />
                    }
                  </nz-select>
                </nz-form-control>
              </nz-form-item>
            </div>
            <div class="two-col">
              <nz-form-item>
                <nz-form-label>Giới tính</nz-form-label>
                <nz-form-control>
                  <nz-select [(ngModel)]="draft.gender" name="gender">
                    <nz-option nzValue="Nam" nzLabel="Nam" />
                    <nz-option nzValue="Nữ" nzLabel="Nữ" />
                  </nz-select>
                </nz-form-control>
              </nz-form-item>
              <nz-form-item>
                <nz-form-label>Số CCCD</nz-form-label>
                <nz-form-control>
                  <input nz-input [(ngModel)]="draft.idNumber" name="idNumber" placeholder="12 chữ số" />
                </nz-form-control>
              </nz-form-item>
            </div>
            <div class="two-col">
              <nz-form-item>
                <nz-form-label>Số điện thoại</nz-form-label>
                <nz-form-control>
                  <input nz-input [(ngModel)]="draft.phone" name="phone" placeholder="0903 412 678" />
                </nz-form-control>
              </nz-form-item>
              <nz-form-item>
                <nz-form-label>Email</nz-form-label>
                <nz-form-control>
                  <input nz-input [(ngModel)]="draft.email" name="email" placeholder="email@domain.com" />
                </nz-form-control>
              </nz-form-item>
            </div>
            <label nz-checkbox [(ngModel)]="draft.householdHead" name="householdHead">
              Chỉ định làm chủ hộ (tự động gỡ chủ hộ cũ của căn này nếu có)
            </label>
          </form>
        </ng-container>
        <ng-template #footerTpl>
          <div class="drawer-foot">
            <button nz-button (click)="drawerOpen.set(false)">Hủy</button>
            <button nz-button nzType="primary" (click)="save()">Lưu nhân khẩu</button>
          </div>
        </ng-template>
      </nz-drawer>
    </div>
  `,
  styles: `
    .toolbar {
      display: flex;
      align-items: center;
      gap: var(--kv-space-3);
      padding: var(--kv-space-4) var(--kv-space-6);
      border-bottom: 1px solid var(--kv-sand-soft);
      flex-wrap: wrap;
    }
    .search { width: 280px; }
    .count { margin-left: auto; }
    .name-cell {
      display: flex;
      align-items: center;
      gap: var(--kv-space-2);
    }
    .head-badge {
      padding: 1px 7px;
      border-radius: 4px;
      background: var(--kv-gold-surface);
      color: var(--kv-on-gold);
      border: 1px solid var(--kv-gold-border);
      font-size: 11px;
      font-weight: 700;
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
export class Residents {
  private readonly store = inject(DemoStore);
  private readonly msg = inject(NzMessageService);
  private readonly modal = inject(NzModalService);

  protected readonly relationLabel = RELATION_LABEL;
  protected readonly relations: Relation[] = ['owner', 'spouse', 'child', 'parent', 'sibling', 'other'];

  protected readonly query = signal('');
  protected readonly onlyHead = signal(false);
  protected readonly drawerOpen = signal(false);
  protected readonly editingId = signal<string | null>(null);

  protected draft: Omit<ResidentRecord, 'id'> = {
    apartment: 'A-05.03',
    fullName: '',
    birthDate: new Date(1990, 0, 1),
    gender: 'Nam',
    idNumber: '',
    phone: '',
    email: '',
    relation: 'other',
    householdHead: false,
    moveInDate: new Date(),
  };

  protected readonly filtered = computed(() => {
    const q = this.query().trim().toLowerCase();
    return this.store.residentRecords().filter((r) => {
      if (this.onlyHead() && !r.householdHead) return false;
      if (!q) return true;
      return (
        r.fullName.toLowerCase().includes(q) ||
        r.apartment.toLowerCase().includes(q) ||
        (r.idNumber?.includes(q) ?? false) ||
        (r.phone?.includes(q) ?? false)
      );
    });
  });

  protected openForm(r?: ResidentRecord) {
    if (r) {
      this.editingId.set(r.id);
      this.draft = { ...r };
    } else {
      this.editingId.set(null);
      this.draft = {
        apartment: 'A-05.03',
        fullName: '',
        birthDate: new Date(1990, 0, 1),
        gender: 'Nam',
        idNumber: '',
        phone: '',
        email: '',
        relation: 'other',
        householdHead: false,
        moveInDate: new Date(),
      };
    }
    this.drawerOpen.set(true);
  }

  protected save() {
    if (!this.draft.fullName.trim() || !this.draft.apartment.trim()) {
      this.msg.warning('Vui lòng nhập họ tên và mã căn hộ.');
      return;
    }
    if (this.editingId()) {
      this.store.updateResident(this.editingId()!, { ...this.draft });
      this.msg.success('Đã cập nhật thông tin nhân khẩu.');
    } else {
      this.store.addResident({ id: `r${Date.now()}`, ...this.draft });
      this.msg.success('Đã thêm nhân khẩu mới.');
    }
    this.drawerOpen.set(false);
  }

  protected confirmDelete(r: ResidentRecord) {
    this.modal.confirm({
      nzTitle: `Xóa nhân khẩu ${r.fullName}?`,
      nzContent: `Nhân khẩu thuộc căn ${r.apartment} sẽ bị gỡ khỏi danh sách.`,
      nzOkText: 'Xóa',
      nzOkDanger: true,
      nzCancelText: 'Hủy',
      nzOnOk: () => {
        this.store.removeResident(r.id);
        this.msg.success(`Đã xóa ${r.fullName}.`);
      },
    });
  }
}
