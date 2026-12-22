import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzDrawerModule } from 'ng-zorro-antd/drawer';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalModule, NzModalService } from 'ng-zorro-antd/modal';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzSwitchModule } from 'ng-zorro-antd/switch';
import { NzTableModule } from 'ng-zorro-antd/table';

import { DemoStore } from '../../../core/api/demo-store';
import { ROLE_LABEL, Role, UserAccount } from '../../../core/api/models';
import { Icon } from '../../../shared/components/icon';
import { PageHeader } from '../../../shared/components/page-header';
import { StatusTag } from '../../../shared/components/status-tag';
import { DatePipeKv } from '../../../shared/pipes/format.pipes';

@Component({
  selector: 'kv-users',
  imports: [
    FormsModule,
    NzButtonModule,
    NzDrawerModule,
    NzFormModule,
    NzInputModule,
    NzModalModule,
    NzSelectModule,
    NzSwitchModule,
    NzTableModule,
    Icon,
    PageHeader,
    StatusTag,
    DatePipeKv,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="kv-page">
      <kv-page-header title="Tài khoản & phân quyền" subtitle="Quản lý tài khoản nhân viên, ban quản trị và cư dân; khóa hoặc đặt lại mật khẩu">
        <button nz-button nzType="primary" (click)="openForm()">
          <kv-icon name="add" [size]="16" /> Tạo tài khoản
        </button>
      </kv-page-header>

      <div class="kv-table-card">
        <div class="toolbar">
          <nz-input-wrapper class="search">
            <kv-icon nzInputPrefix name="search" [size]="16" />
            <input nz-input placeholder="Tìm username, họ tên, căn hộ..." [ngModel]="query()" (ngModelChange)="query.set($event)" />
          </nz-input-wrapper>
          <nz-select [ngModel]="roleFilter()" (ngModelChange)="roleFilter.set($event)" nzAllowClear nzPlaceHolder="Lọc theo vai trò" style="width: 190px">
            @for (r of allRoles; track r) {
              <nz-option [nzValue]="r" [nzLabel]="roleLabel[r]" />
            }
          </nz-select>
          <span class="kv-caption count">{{ filtered().length }} tài khoản</span>
        </div>

        <nz-table [nzData]="filtered()" [nzPageSize]="10">
          <thead>
            <tr>
              <th>Tài khoản</th>
              <th>Họ và tên</th>
              <th>Vai trò</th>
              <th>Căn hộ</th>
              <th>Trạng thái</th>
              <th>Ngày tạo</th>
              <th class="kv-right">Thao tác</th>
            </tr>
          </thead>
          <tbody>
            @for (u of filtered(); track u.id) {
              <tr>
                <td><strong class="kv-num">{{ u.username }}</strong></td>
                <td>
                  <div>{{ u.fullName }}</div>
                  <div class="kv-caption">{{ u.phone || u.email || '—' }}</div>
                </td>
                <td>
                  <div class="roles">
                    @for (r of u.roles; track r) {
                      <span class="role-chip" [class.board]="r === 'BOARD'">{{ roleLabel[r] }}</span>
                    }
                  </div>
                </td>
                <td class="kv-num">{{ u.apartment || '—' }}</td>
                <td>
                  <kv-status [label]="u.enabled ? 'Hoạt động' : 'Đã khóa'" [tone]="u.enabled ? 'success' : 'error'" />
                </td>
                <td class="kv-num kv-secondary">{{ u.createdAt | kvDate }}</td>
                <td class="kv-right">
                  <div class="kv-row-actions">
                    <button nz-button nzType="text" nzSize="small" title="Sửa" (click)="openForm(u)">
                      <kv-icon name="edit" [size]="16" />
                    </button>
                    <button nz-button nzType="text" nzSize="small" title="Đặt lại mật khẩu" (click)="resetPassword(u)">
                      <kv-icon name="users" [size]="16" />
                    </button>
                    <button nz-button nzType="text" nzSize="small" [title]="u.enabled ? 'Khóa tài khoản' : 'Mở khóa'" (click)="toggleEnabled(u)">
                      <kv-icon [name]="u.enabled ? 'lock' : 'checkCircle'" [size]="16" />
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
        [nzTitle]="editingId() ? 'Cập nhật tài khoản' : 'Tạo tài khoản mới'"
        [nzWidth]="460"
        (nzOnClose)="drawerOpen.set(false)"
        [nzFooter]="footerTpl"
      >
        <ng-container *nzDrawerContent>
          <form nz-form nzLayout="vertical">
            <nz-form-item>
              <nz-form-label nzRequired>Tên đăng nhập</nz-form-label>
              <nz-form-control>
                <input nz-input [(ngModel)]="draft.username" name="username" [disabled]="!!editingId()" placeholder="VD: cudan.a0503" />
              </nz-form-control>
            </nz-form-item>
            <nz-form-item>
              <nz-form-label nzRequired>Họ và tên</nz-form-label>
              <nz-form-control>
                <input nz-input [(ngModel)]="draft.fullName" name="fullName" placeholder="VD: Nguyễn Văn Minh" />
              </nz-form-control>
            </nz-form-item>
            <nz-form-item>
              <nz-form-label nzRequired>Vai trò</nz-form-label>
              <nz-form-control>
                <nz-select nzMode="multiple" [(ngModel)]="draft.roles" name="roles" nzPlaceHolder="Chọn một hoặc nhiều vai trò">
                  @for (r of allRoles; track r) {
                    <nz-option [nzValue]="r" [nzLabel]="roleLabel[r]" />
                  }
                </nz-select>
              </nz-form-control>
            </nz-form-item>
            <nz-form-item>
              <nz-form-label>Căn hộ gắn kết (dành cho cư dân / BQT)</nz-form-label>
              <nz-form-control>
                <input nz-input [(ngModel)]="draft.apartment" name="apartment" placeholder="VD: A-05.03" />
              </nz-form-control>
            </nz-form-item>
            <div class="two-col">
              <nz-form-item>
                <nz-form-label>Số điện thoại</nz-form-label>
                <nz-form-control>
                  <input nz-input [(ngModel)]="draft.phone" name="phone" />
                </nz-form-control>
              </nz-form-item>
              <nz-form-item>
                <nz-form-label>Email</nz-form-label>
                <nz-form-control>
                  <input nz-input [(ngModel)]="draft.email" name="email" />
                </nz-form-control>
              </nz-form-item>
            </div>
            @if (!editingId()) {
              <p class="kv-caption">Mật khẩu mặc định khi tạo mới là <code>KhuongViet@2026</code>.</p>
            }
          </form>
        </ng-container>
        <ng-template #footerTpl>
          <div class="drawer-foot">
            <button nz-button (click)="drawerOpen.set(false)">Hủy</button>
            <button nz-button nzType="primary" (click)="save()">Lưu tài khoản</button>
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
    .roles {
      display: flex;
      flex-wrap: wrap;
      gap: 4px;
    }
    .role-chip {
      padding: 2px 8px;
      border-radius: 4px;
      background: var(--kv-linen);
      color: var(--kv-espresso);
      font-size: 12px;
      font-weight: 500;
      &.board {
        background: var(--kv-gold-surface);
        color: var(--kv-on-gold);
        border: 1px solid var(--kv-gold-border);
        font-weight: 700;
      }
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
export class Users {
  private readonly store = inject(DemoStore);
  private readonly msg = inject(NzMessageService);
  private readonly modal = inject(NzModalService);

  protected readonly roleLabel = ROLE_LABEL;
  protected readonly allRoles: Role[] = ['MANAGER', 'ACCOUNTANT', 'TECHNICIAN', 'SECURITY', 'BOARD', 'RESIDENT'];

  protected readonly query = signal('');
  protected readonly roleFilter = signal<Role | null>(null);
  protected readonly drawerOpen = signal(false);
  protected readonly editingId = signal<string | null>(null);

  protected draft: Omit<UserAccount, 'id' | 'createdAt'> = {
    username: '',
    fullName: '',
    roles: ['RESIDENT'],
    apartment: '',
    phone: '',
    email: '',
    enabled: true,
  };

  protected readonly filtered = computed(() => {
    const q = this.query().trim().toLowerCase();
    const role = this.roleFilter();
    return this.store.userAccounts().filter((u) => {
      if (role && !u.roles.includes(role)) return false;
      if (!q) return true;
      return (
        u.username.toLowerCase().includes(q) ||
        u.fullName.toLowerCase().includes(q) ||
        (u.apartment?.toLowerCase().includes(q) ?? false)
      );
    });
  });

  protected openForm(u?: UserAccount) {
    if (u) {
      this.editingId.set(u.id);
      this.draft = { username: u.username, fullName: u.fullName, roles: [...u.roles], apartment: u.apartment ?? '', phone: u.phone ?? '', email: u.email ?? '', enabled: u.enabled };
    } else {
      this.editingId.set(null);
      this.draft = { username: '', fullName: '', roles: ['RESIDENT'], apartment: '', phone: '', email: '', enabled: true };
    }
    this.drawerOpen.set(true);
  }

  protected save() {
    if (!this.draft.username.trim() || !this.draft.fullName.trim() || !this.draft.roles.length) {
      this.msg.warning('Vui lòng nhập đầy đủ tên đăng nhập, họ tên và ít nhất 1 vai trò.');
      return;
    }
    if (this.editingId()) {
      this.store.updateUserAccount(this.editingId()!, { ...this.draft });
      this.msg.success('Đã cập nhật tài khoản.');
    } else {
      this.store.addUserAccount({ id: `u${Date.now()}`, ...this.draft, createdAt: new Date() });
      this.msg.success(`Đã tạo tài khoản ${this.draft.username}.`);
    }
    this.drawerOpen.set(false);
  }

  protected toggleEnabled(u: UserAccount) {
    this.store.updateUserAccount(u.id, { enabled: !u.enabled });
    this.msg.success(u.enabled ? `Đã khóa tài khoản ${u.username}.` : `Đã mở khóa tài khoản ${u.username}.`);
  }

  protected resetPassword(u: UserAccount) {
    this.modal.confirm({
      nzTitle: `Đặt lại mật khẩu cho ${u.username}?`,
      nzContent: 'Mật khẩu sẽ được đặt lại về KhuongViet@2026.',
      nzOkText: 'Đặt lại',
      nzCancelText: 'Hủy',
      nzOnOk: () => this.msg.success(`Đã đặt lại mật khẩu cho ${u.username}.`),
    });
  }
}
