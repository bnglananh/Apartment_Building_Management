import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { Role, StaffUser } from '../api/models';

const STORAGE_KEY = 'kv.user';
const TOKEN_KEY = 'kv.token';

interface LoginResponse {
  token: string;
  username: string;
  fullName: string;
  roles: string[];
  apartmentCode?: string;
  householdHead?: boolean;
  phone?: string;
  email?: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly user = signal<StaffUser | null>(this.restore());

  readonly currentUser = this.user.asReadonly();
  readonly isLoggedIn = computed(() => this.user() !== null);
  readonly isResidentOnly = computed(() => this.user()?.role === 'RESIDENT');

  get token(): string | null {
    return sessionStorage.getItem(TOKEN_KEY);
  }

  /**
   * Ưu tiên đăng nhập qua backend `/api/auth/login`.
   * Nếu backend chưa chạy (lỗi mạng), tự động chuyển sang chế độ demo cục bộ để xem giao diện.
   */
  async loginAsync(username: string, password: string): Promise<StaffUser | null> {
    if (!username.trim() || !password) return null;
    try {
      const res = await firstValueFrom(
        this.http.post<LoginResponse>('/api/auth/login', { username: username.trim(), password }),
      );
      const role = this.mapBackendRole(res.roles);
      const user: StaffUser = {
        username: res.username,
        fullName: res.fullName,
        role,
        apartment: res.apartmentCode,
        householdHead: res.householdHead,
        phone: res.phone,
        email: res.email,
      };
      sessionStorage.setItem(TOKEN_KEY, res.token);
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(user));
      this.user.set(user);
      return user;
    } catch (err: unknown) {
      // Nếu backend trả 401/403 thật sự thì báo lỗi sai mật khẩu
      const status = (err as { status?: number })?.status;
      if (status === 401 || status === 403) return null;
      // Backend offline → fallback demo mode
      return this.loginDemo(username, password);
    }
  }

  loginDemo(username: string, password: string): StaffUser | null {
    if (!username.trim() || !password) return null;
    const u = username.trim().toLowerCase();
    const role: Role = u.includes('cudan') || u.includes('resident') || /^[ab]-?\d/i.test(u)
      ? 'RESIDENT'
      : u.includes('ketoan')
        ? 'ACCOUNTANT'
        : u.includes('kythuat')
          ? 'TECHNICIAN'
          : u.includes('baove')
            ? 'SECURITY'
            : u.includes('bqt')
              ? 'BOARD'
              : 'MANAGER';
    const user: StaffUser =
      role === 'RESIDENT'
        ? {
            username: u,
            fullName: 'Nguyễn Văn Minh',
            role: 'RESIDENT',
            apartment: 'A-05.03',
            householdHead: true,
            phone: '0903 412 678',
            email: 'minh.nguyen@gmail.com',
          }
        : { username: u, fullName: 'Lê Thị Thu Hà', role };
    this.user.set(user);
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(user));
    return user;
  }

  logout() {
    this.user.set(null);
    sessionStorage.removeItem(STORAGE_KEY);
    sessionStorage.removeItem(TOKEN_KEY);
  }

  private mapBackendRole(roles: string[]): Role {
    if (roles.includes('ADMIN') || roles.includes('MANAGER')) return 'MANAGER';
    if (roles.includes('ACCOUNTANT')) return 'ACCOUNTANT';
    if (roles.includes('TECHNICIAN')) return 'TECHNICIAN';
    if (roles.includes('SECURITY')) return 'SECURITY';
    if (roles.includes('BOARD')) return 'BOARD';
    return 'RESIDENT';
  }

  private restore(): StaffUser | null {
    try {
      return JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? 'null');
    } catch {
      return null;
    }
  }
}
