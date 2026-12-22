import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCheckboxModule } from 'ng-zorro-antd/checkbox';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzInputModule } from 'ng-zorro-antd/input';

import { AuthService } from '../../../core/auth/auth.service';
import { Icon } from '../../../shared/components/icon';

/** Đăng nhập: nửa trái espresso có logo serif gold và slogan, nửa phải là form trên nền ivory. */
@Component({
  selector: 'kv-login',
  imports: [ReactiveFormsModule, NzFormModule, NzInputModule, NzButtonModule, NzCheckboxModule, Icon],
  templateUrl: './login.html',
  styleUrl: './login.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Login {
  /** ?next=/admin/... từ authGuard */
  readonly next = input<string>();

  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly showPassword = signal(false);
  protected readonly submitting = signal(false);
  protected readonly error = signal('');

  protected readonly form = inject(NonNullableFormBuilder).group({
    username: ['', Validators.required],
    password: ['', Validators.required],
    remember: [true],
  });

  protected async submit() {
    this.error.set('');
    if (this.form.invalid) {
      Object.values(this.form.controls).forEach((c) => {
        c.markAsDirty();
        c.updateValueAndValidity();
      });
      return;
    }
    this.submitting.set(true);
    const { username, password } = this.form.getRawValue();
    const { user, error } = await this.auth.loginAsync(username, password);
    this.submitting.set(false);
    if (!user) {
      this.error.set(error || 'Tên đăng nhập hoặc mật khẩu không đúng.');
      return;
    }
    const target = this.next() || (user.role === 'RESIDENT' ? '/resident/home' : '/admin/dashboard');
    void this.router.navigateByUrl(target);
  }
}
