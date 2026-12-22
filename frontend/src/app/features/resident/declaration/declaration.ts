import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzSelectModule } from 'ng-zorro-antd/select';

import { AppStore } from '../../../core/api/app-store';
import { AuthService } from '../../../core/auth/auth.service';
import { Member, RELATION_LABEL, Relation } from '../../../core/api/models';
import { Icon } from '../../../shared/components/icon';
import { PageHeader } from '../../../shared/components/page-header';
import { StatusTag } from '../../../shared/components/status-tag';

@Component({
  selector: 'kv-resident-declaration',
  imports: [FormsModule, NzButtonModule, NzFormModule, NzInputModule, NzSelectModule, Icon, PageHeader, StatusTag],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="kv-page">
      <kv-page-header title="Kê khai nhân khẩu định kỳ" subtitle="Đợt kê khai kỳ II/2026 (01/12/2026 – 31/12/2026) · Dành cho chủ hộ cập nhật danh sách cư trú" />

      <div class="kv-card">
        <div class="head">
          <div>
            <h2 class="kv-h2">Danh sách nhân khẩu căn {{ apt() }}</h2>
            <p class="kv-caption">Kiểm tra, bổ sung hoặc xóa thành viên trước khi nộp để Ban quản lý phê duyệt.</p>
          </div>
          <kv-status [label]="submitted() ? 'Đã nộp · Chờ duyệt' : 'Đang mở kê khai'" [tone]="submitted() ? 'warning' : 'success'" />
        </div>

        <div class="members">
          @for (m of members(); track m.id; let idx = $index) {
            <div class="member-row">
              <input nz-input [(ngModel)]="m.fullName" [name]="'name' + idx" placeholder="Họ và tên" />
              <nz-select [(ngModel)]="m.relation" [name]="'rel' + idx">
                @for (r of relations; track r) {
                  <nz-option [nzValue]="r" [nzLabel]="relationLabel[r]" />
                }
              </nz-select>
              <input nz-input [(ngModel)]="m.idNumber" [name]="'cccd' + idx" placeholder="Số CCCD (nếu có)" />
              <button nz-button nzType="text" nzDanger [disabled]="m.relation === 'owner'" (click)="remove(idx)">
                <kv-icon name="trash" [size]="16" />
              </button>
            </div>
          }
        </div>

        <button nz-button (click)="addMember()" class="add-btn">
          <kv-icon name="add" [size]="16" /> Thêm thành viên
        </button>

        <div class="contact">
          <nz-form-item>
            <nz-form-label nzRequired>Số điện thoại liên hệ chủ hộ</nz-form-label>
            <nz-form-control><input nz-input [(ngModel)]="contactPhone" placeholder="0903 412 678" /></nz-form-control>
          </nz-form-item>
          <nz-form-item>
            <nz-form-label>Ghi chú gửi Ban quản lý</nz-form-label>
            <nz-form-control><input nz-input [(ngModel)]="note" placeholder="VD: Bổ sung người thân mới chuyển đến..." /></nz-form-control>
          </nz-form-item>
        </div>

        <div class="foot">
          <button nz-button nzType="primary" nzSize="large" (click)="submit()">Nộp bản kê khai</button>
        </div>
      </div>
    </div>
  `,
  styles: `
    .head { display: flex; justify-content: space-between; align-items: flex-start; gap: var(--kv-space-4); margin-bottom: var(--kv-space-4); flex-wrap: wrap; }
    .members { display: flex; flex-direction: column; gap: var(--kv-space-2); margin-bottom: var(--kv-space-3); }
    .member-row { display: grid; grid-template-columns: 1.5fr 1fr 1.2fr auto; gap: var(--kv-space-2); align-items: center; }
    .add-btn { margin-bottom: var(--kv-space-6); }
    .contact { display: grid; grid-template-columns: 1fr 1.5fr; gap: var(--kv-space-4); }
    .foot { display: flex; justify-content: flex-end; margin-top: var(--kv-space-4); }
    @media (max-width: 720px) { .member-row, .contact { grid-template-columns: 1fr; } }
  `,
})
export class ResidentDeclaration {
  private readonly store = inject(AppStore);
  private readonly auth = inject(AuthService);
  private readonly msg = inject(NzMessageService);

  protected readonly relationLabel = RELATION_LABEL;
  protected readonly relations: Relation[] = ['owner', 'spouse', 'child', 'parent', 'sibling', 'other'];
  protected readonly apt = computed(() => this.auth.currentUser()?.apartment || 'A-05.03');

  protected readonly members = signal<Member[]>(
    this.store.membersOf(this.auth.currentUser()?.apartment || 'A-05.03').map((m) => ({ ...m })),
  );
  protected readonly submitted = signal(false);
  protected contactPhone = this.auth.currentUser()?.phone || '0903 412 678';
  protected note = '';

  protected addMember() {
    this.members.update((list) => [
      ...list,
      { id: `m${Date.now()}`, fullName: '', birthDate: new Date(2000, 0, 1), relation: 'other', idNumber: '' },
    ]);
  }

  protected remove(idx: number) {
    this.members.update((list) => list.filter((_, i) => i !== idx));
  }

  protected submit() {
    if (!this.contactPhone.trim() || this.members().some((m) => !m.fullName.trim())) {
      this.msg.warning('Vui lòng nhập đầy đủ họ tên các nhân khẩu và SĐT liên hệ.');
      return;
    }
    this.store.submitDeclaration(this.members(), this.contactPhone.trim(), this.note.trim());
    this.submitted.set(true);
    this.msg.success('Đã nộp bản kê khai nhân khẩu. Ban quản lý sẽ xem xét và phản hồi.');
  }
}
