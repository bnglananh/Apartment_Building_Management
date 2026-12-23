import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { NzBadgeModule } from 'ng-zorro-antd/badge';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzDropdownModule } from 'ng-zorro-antd/dropdown';

import { AppStore } from '../../core/api/app-store';
import { AuthService } from '../../core/auth/auth.service';
import { Icon, IconName } from '../../shared/components/icon';

interface ResidentNav {
  path: string;
  label: string;
  icon: IconName;
}

@Component({
  selector: 'kv-resident-layout',
  imports: [RouterLink, RouterLinkActive, RouterOutlet, NzBadgeModule, NzButtonModule, NzDropdownModule, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="shell">
      <header class="topbar">
        <div class="topbar__inner">
          <a class="brand" routerLink="/resident/home">
            <span class="brand__name">KHUÔNG VIỆT</span>
            <span class="brand__sub">CƯ DÂN</span>
          </a>

          <nav class="nav" aria-label="Điều hướng cư dân">
            @for (item of nav; track item.path) {
              <a class="nav__link" [routerLink]="['/resident', item.path]" routerLinkActive="on">
                <kv-icon [name]="item.icon" [size]="16" />
                <span>{{ item.label }}</span>
              </a>
            }
          </nav>

          <div class="right">
            <a class="apt-pill" routerLink="/resident/profile">
              <kv-icon name="apartment" [size]="14" />
              <span class="kv-num">{{ user()?.apartment || 'A-05.03' }}</span>
            </a>

            <a class="bell" routerLink="/resident/notifications" aria-label="Thông báo">
              <nz-badge [nzCount]="store.unreadCount()" nzSize="small">
                <kv-icon name="bell" [size]="20" />
              </nz-badge>
            </a>

            <button class="me" nz-dropdown [nzDropdownMenu]="menu" nzTrigger="click">
              <span class="me__av">{{ initials() }}</span>
              <span class="me__name">{{ user()?.fullName }}</span>
              <kv-icon name="chevronDown" [size]="14" />
            </button>
            <nz-dropdown-menu #menu="nzDropdownMenu">
              <ul nz-menu>
                <li nz-menu-item routerLink="/resident/profile">Hồ sơ & đổi mật khẩu</li>
                <li nz-menu-item routerLink="/resident/declaration">Kê khai nhân khẩu</li>
                <li nz-menu-item routerLink="/resident/surveys">Khảo sát ý kiến</li>
                <li nz-menu-item routerLink="/resident/elections">Bầu cử Ban quản trị</li>
                <li nz-menu-divider></li>
                <li nz-menu-item (click)="logout()">Đăng xuất</li>
              </ul>
            </nz-dropdown-menu>
          </div>
        </div>
      </header>

      <main class="main">
        <div class="container">
          <router-outlet />
        </div>
      </main>
    </div>
  `,
  styles: `
    .shell {
      min-height: 100vh;
      display: flex;
      flex-direction: column;
      background: var(--kv-ivory);
    }
    .topbar {
      position: sticky;
      top: 0;
      z-index: 20;
      background: var(--kv-espresso);
      border-bottom: 1px solid rgba(212, 176, 106, 0.2);
    }
    .topbar__inner {
      max-width: var(--kv-content-max);
      margin: 0 auto;
      padding: 0 var(--kv-space-6);
      height: 64px;
      display: flex;
      align-items: center;
      gap: var(--kv-space-6);
    }
    .brand {
      display: flex;
      flex-direction: column;
      text-decoration: none;
      line-height: 1.1;
      flex-shrink: 0;
    }
    .brand__name {
      font: 700 17px/1.2 var(--kv-font-display);
      letter-spacing: 0.14em;
      color: var(--kv-gold-light);
      text-shadow: 0 1px 2px rgba(0, 0, 0, 0.35);
    }
    .brand__sub {
      font: 600 10px/1.2 var(--kv-font-body);
      letter-spacing: 0.24em;
      color: var(--kv-ivory);
      opacity: 0.9;
    }
    .nav {
      display: flex;
      align-items: center;
      gap: 4px;
      flex: 1;
      overflow-x: auto;
    }
    .nav__link {
      position: relative;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 8px 12px;
      border-radius: var(--kv-radius-control);
      color: var(--kv-sidebar-text);
      font-size: 14px;
      font-weight: 500;
      text-decoration: none;
      white-space: nowrap;
      transition: background var(--kv-dur-fast) var(--kv-ease), color var(--kv-dur-fast) var(--kv-ease);

      &:hover {
        background: rgba(255, 255, 255, 0.06);
        color: var(--kv-ivory);
      }
      &.on {
        background: var(--kv-gold-tint);
        color: var(--kv-ivory);
        kv-icon { color: var(--kv-gold-light); }
        &::after {
          content: '';
          position: absolute;
          left: 12px;
          right: 12px;
          bottom: 0;
          height: 2px;
          background: var(--kv-gold);
          border-radius: 2px;
        }
      }
    }
    .right {
      display: flex;
      align-items: center;
      gap: var(--kv-space-3);
      flex-shrink: 0;
    }
    .apt-pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 4px 10px;
      border-radius: var(--kv-radius-control);
      background: var(--kv-gold-surface);
      color: var(--kv-on-gold);
      border: 1px solid var(--kv-gold-border);
      font-size: 12px;
      font-weight: 700;
      text-decoration: none;
    }
    .bell {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 38px;
      height: 38px;
      border-radius: var(--kv-radius-control);
      color: var(--kv-ivory);
      transition: background var(--kv-dur-fast) var(--kv-ease), color var(--kv-dur-fast) var(--kv-ease);

      ::ng-deep .ant-badge {
        color: var(--kv-ivory);
        display: inline-flex;
      }
      kv-icon {
        color: var(--kv-ivory);
      }
      &:hover {
        background: rgba(255, 255, 255, 0.12);
        kv-icon { color: var(--kv-gold-light); }
      }
    }
    .me {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 4px 8px;
      border: 0;
      border-radius: var(--kv-radius-control);
      background: none;
      color: var(--kv-ivory);
      cursor: pointer;
      &:hover { background: rgba(255, 255, 255, 0.08); }
    }
    .me__av {
      width: 30px;
      height: 30px;
      border-radius: 50%;
      background: var(--kv-gold-surface);
      color: var(--kv-on-gold);
      font: 700 12px/30px var(--kv-font-body);
      text-align: center;
    }
    .me__name { font-size: 13px; font-weight: 500; }
    .main { flex: 1; }
    .container {
      max-width: 1200px;
      margin: 0 auto;
      padding: var(--kv-space-8) var(--kv-space-6);
    }
    @media (max-width: 900px) {
      .me__name { display: none; }
      .topbar__inner { padding: 0 var(--kv-space-4); }
      .container { padding: var(--kv-space-6) var(--kv-space-4); }
    }
  `,
})
export class ResidentLayout {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  protected readonly store = inject(AppStore);

  protected readonly user = this.auth.currentUser;
  protected readonly initials = computed(() => {
    const parts = (this.user()?.fullName ?? 'CD').trim().split(/\s+/);
    return (parts[0]?.[0] ?? '') + (parts[parts.length - 1]?.[0] ?? '');
  });

  protected readonly nav: ResidentNav[] = [
    { path: 'home', label: 'Trang chủ', icon: 'home' },
    { path: 'invoices', label: 'Hóa đơn', icon: 'invoices' },
    { path: 'requests', label: 'Phản ánh', icon: 'request' },
    { path: 'bookings', label: 'Tiện ích', icon: 'booking' },
    { path: 'vehicles', label: 'Xe', icon: 'vehicle' },
    { path: 'guests', label: 'Khách', icon: 'guest' },
    { path: 'chat', label: 'Cộng đồng', icon: 'chat' },
    { path: 'announcements', label: 'Bảng tin', icon: 'announcement' },
  ];

  protected logout() {
    this.auth.logout();
    void this.router.navigateByUrl('/login');
  }
}
