import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzMessageService } from 'ng-zorro-antd/message';

import { firstValueFrom } from 'rxjs';
import { ApiService } from '../../../core/api/api.service';
import { AuthService } from '../../../core/auth/auth.service';
import { PageHeader } from '../../../shared/components/page-header';

@Component({
  selector: 'kv-resident-profile',
  imports: [FormsModule, NzButtonModule, NzFormModule, NzInputModule, PageHeader],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="kv-page">
      <kv-page-header title="Hồ sơ cá nhân" subtitle="Cập nhật thông tin liên hệ và bảo mật tài khoản cư dân" />

      <div class="grid">
        <section class="kv-card">
          <h2 class="kv-card__title">Thông tin cư dân</h2>
          <form nz-form nzLayout="vertical">
            <nz-form-item>
              <nz-form-label>Họ và tên</nz-form-label>
              <nz-form-control><input nz-input [(ngModel)]="fullName" name="fullName" /></nz-form-control>
            </nz-form-item>
            <nz-form-item>
              <nz-form-label>Căn hộ</nz-form-label>
              <nz-form-control><input nz-input [ngModel]="user()?.apartment || 'A-05.03'" name="apt" disabled /></nz-form-control>
            </nz-form-item>
            <nz-form-item>
              <nz-form-label>Số điện thoại</nz-form-label>
              <nz-form-control><input nz-input [(ngModel)]="phone" name="phone" /></nz-form-control>
            </nz-form-item>
            <nz-form-item>
              <nz-form-label>Email</nz-form-label>
              <nz-form-control><input nz-input [(ngModel)]="email" name="email" /></nz-form-control>
            </nz-form-item>
            <button nz-button nzType="primary" (click)="saveProfile()">Cập nhật hồ sơ</button>
          </form>
        </section>

        <section class="kv-card">
          <h2 class="kv-card__title">Đổi mật khẩu</h2>
          <form nz-form nzLayout="vertical">
            <nz-form-item>
              <nz-form-label nzRequired>Mật khẩu hiện tại</nz-form-label>
              <nz-form-control><input nz-input type="password" [(ngModel)]="oldPassword" name="oldPassword" /></nz-form-control>
            </nz-form-item>
            <nz-form-item>
              <nz-form-label nzRequired>Mật khẩu mới</nz-form-label>
              <nz-form-control><input nz-input type="password" [(ngModel)]="newPassword" name="newPassword" /></nz-form-control>
            </nz-form-item>
            <nz-form-item>
              <nz-form-label nzRequired>Xác nhận mật khẩu mới</nz-form-label>
              <nz-form-control><input nz-input type="password" [(ngModel)]="confirmPassword" name="confirmPassword" /></nz-form-control>
            </nz-form-item>
            <button nz-button nzType="primary" (click)="changePassword()">Đổi mật khẩu</button>
          </form>
        </section>
      </div>
    </div>
  `,
  styles: `
    .grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--kv-space-6); }
    @media (max-width: 768px) { .grid { grid-template-columns: 1fr; } }
  `,
})
export class ResidentProfile {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);
  private readonly msg = inject(NzMessageService);

  protected readonly user = this.auth.currentUser;
  protected fullName = this.user()?.fullName || 'Nguyễn Văn Minh';
  protected phone = this.user()?.phone || '0903 412 678';
  protected email = this.user()?.email || 'minh.nguyen@gmail.com';

  protected oldPassword = '';
  protected newPassword = '';
  protected confirmPassword = '';

  protected async saveProfile() {
    try {
      await firstValueFrom(this.api.put('/auth/profile', { fullName: this.fullName, phone: this.phone, email: this.email }));
      this.msg.success('Đã cập nhật thông tin liên hệ.');
    } catch {
      this.msg.error('Không thể cập nhật hồ sơ. Vui lòng thử lại.');
    }
  }

  protected async changePassword() {
    if (!this.oldPassword || !this.newPassword || this.newPassword !== this.confirmPassword) {
      this.msg.warning('Vui lòng kiểm tra lại mật khẩu mới và xác nhận.');
      return;
    }
    try {
      await firstValueFrom(this.api.post('/auth/change-password', { oldPassword: this.oldPassword, newPassword: this.newPassword }));
      this.oldPassword = '';
      this.newPassword = '';
      this.confirmPassword = '';
      this.msg.success('Đổi mật khẩu thành công.');
    } catch (err: any) {
      this.msg.error(err?.error?.message || 'Mật khẩu hiện tại không đúng.');
    }
  }
}
