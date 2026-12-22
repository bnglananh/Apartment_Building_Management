import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { NzAutocompleteModule } from 'ng-zorro-antd/auto-complete';
import { NzBadgeModule } from 'ng-zorro-antd/badge';
import { NzBreadCrumbModule } from 'ng-zorro-antd/breadcrumb';
import { NzDropdownModule } from 'ng-zorro-antd/dropdown';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzLayoutModule } from 'ng-zorro-antd/layout';
import { NzPopoverModule } from 'ng-zorro-antd/popover';
import { NzTooltipModule } from 'ng-zorro-antd/tooltip';
import { filter, map } from 'rxjs';

import { DemoStore } from '../../core/api/demo-store';
import { ROLE_LABEL } from '../../core/api/models';
import { AuthService } from '../../core/auth/auth.service';
import { Fmt } from '../../core/format';
import { Icon } from '../../shared/components/icon';
import { ADMIN_MENU, findMenuItem } from './admin-menu';

@Component({
  selector: 'kv-admin-layout',
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    NzLayoutModule,
    NzBreadCrumbModule,
    NzBadgeModule,
    NzDropdownModule,
    NzPopoverModule,
    NzTooltipModule,
    NzInputModule,
    NzAutocompleteModule,
    Icon,
  ],
  templateUrl: './admin-layout.html',
  styleUrl: './admin-layout.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminLayout {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly auth = inject(AuthService);
  protected readonly store = inject(DemoStore);

  protected readonly menu = ADMIN_MENU;
  protected readonly collapsed = signal(localStorage.getItem('kv.sider') === 'collapsed');
  protected readonly user = this.auth.currentUser;
  protected readonly roleLabel = computed(() => (this.user() ? ROLE_LABEL[this.user()!.role] : ''));
  protected readonly initials = computed(() => Fmt.initials(this.user()?.fullName ?? 'K V'));
  protected readonly fmt = Fmt;

  /** Mục menu ứng với route hiện tại → breadcrumb. */
  private readonly menuPath = toSignal(
    this.router.events.pipe(
      filter((e) => e instanceof NavigationEnd),
      map(() => this.currentMenu()),
    ),
    { initialValue: this.currentMenu() },
  );
  protected readonly crumb = computed(() => findMenuItem(this.menuPath() ?? ''));

  // Tìm nhanh căn hộ / chủ hộ
  protected readonly query = signal('');
  protected readonly suggestions = computed(() => {
    const q = this.query().trim().toLowerCase();
    if (q.length < 2) return [];
    return this.store
      .apartments()
      .filter((a) => a.code.toLowerCase().includes(q) || a.owner?.toLowerCase().includes(q))
      .slice(0, 6);
  });

  // Chuông: lắc 1 lần (±8°, 400ms) khi mở trang nếu có tin chưa đọc
  protected readonly ring = signal(false);

  constructor() {
    if (this.store.unreadCount() > 0) {
      setTimeout(() => this.ring.set(true), 700);
    }
  }

  private currentMenu(): string | undefined {
    let r = this.route.snapshot;
    while (r.firstChild) r = r.firstChild;
    return r.data['menu'];
  }

  protected toggle() {
    this.collapsed.update((c) => !c);
    localStorage.setItem('kv.sider', this.collapsed() ? 'collapsed' : 'open');
  }

  protected openApartment(code: string) {
    this.query.set('');
    void this.router.navigate(['/admin/apartments'], { queryParams: { q: code } });
  }

  protected openNotification(link: string, id: string) {
    this.store.notifications.update((list) => list.map((n) => (n.id === id ? { ...n, read: true } : n)));
    void this.router.navigateByUrl(link);
  }

  protected logout() {
    this.auth.logout();
    void this.router.navigateByUrl('/login');
  }
}
