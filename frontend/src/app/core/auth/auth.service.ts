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

export interface LoginResult {
  user: StaffUser | null;
  error?: string;
}

/**
 * Xác thực trực tiếp qua Backend Spring Boot (`POST /api/auth/login`), lưu JWT Bearer token.
 * Không còn chế độ đăng nhập mock/demo.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly user = signal<StaffUser | null>(this.restore());

  readonly currentUser = this.user.asReadonly();
  readonly isLoggedIn = computed(() => this.user() !== null && !!this.token);
  readonly isResidentOnly = computed(() => this.user()?.role === 'RESIDENT');

  get token(): string | null {
    return sessionStorage.getItem(TOKEN_KEY);
  }

  async loginAsync(username: string, password: string): Promise<LoginResult> {
    if (!username.trim() || !password) {
      return { user: null, error: 'Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu.' };
    }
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
      return { user };
    } catch (err: unknown) {
      const httpErr = err as { status?: number; error?: { message?: string } };
      if (httpErr?.status === 0 || httpErr?.status === 504 || httpErr?.status === 502) {
        return { user: null, error: 'Không thể kết nối máy chủ Backend (http://localhost:8080). Vui lòng khởi chạy Backend.' };
      }
      return {
        user: null,
        error: httpErr?.error?.message || 'Tên đăng nhập hoặc mật khẩu không đúng.',
      };
    }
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
    if (!sessionStorage.getItem(TOKEN_KEY)) return null;
    try {
      return JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? 'null');
    } catch {
      return null;
    }
  }
}
