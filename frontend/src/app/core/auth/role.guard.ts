import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { AuthService } from './auth.service';

/** Chưa đăng nhập → về /login, giữ lại đường dẫn để quay lại sau khi đăng nhập. */
export const authGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  if (auth.isLoggedIn()) return true;
  return inject(Router).createUrlTree(['/login'], { queryParams: { next: state.url } });
};

/** Chỉ nhân viên / ban quản trị mới vào /admin; cư dân tự chuyển sang /resident. */
export const adminGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  if (!auth.isResidentOnly()) return true;
  return inject(Router).createUrlTree(['/resident/home']);
};

/** Cổng cư dân /resident: cho phép cư dân và Ban quản trị (vì BQT cũng là cư dân). */
export const residentGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const role = auth.currentUser()?.role;
  if (role === 'RESIDENT' || role === 'BOARD' || role === 'MANAGER') return true;
  return inject(Router).createUrlTree(['/admin/dashboard']);
};
