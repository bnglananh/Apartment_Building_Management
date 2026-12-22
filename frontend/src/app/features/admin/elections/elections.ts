import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalModule, NzModalService } from 'ng-zorro-antd/modal';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzTooltipModule } from 'ng-zorro-antd/tooltip';
import { FormsModule } from '@angular/forms';

import { DemoStore } from '../../../core/api/demo-store';
import { Fmt } from '../../../core/format';
import { Icon } from '../../../shared/components/icon';
import { PageHeader } from '../../../shared/components/page-header';
import { KvDatePipe, NumPipe } from '../../../shared/pipes/format.pipes';

interface FeedItem {
  id: number;
  apartment: string;
  at: Date;
}

/** Bầu cử: quản lý ứng viên + kết quả trực tiếp (giả lập phiếu realtime, thanh kết quả chuyển động 400ms). */
@Component({
  selector: 'kv-elections',
  imports: [FormsModule, NzButtonModule, NzInputModule, NzModalModule, NzSelectModule, NzTooltipModule, PageHeader, Icon, NumPipe, KvDatePipe],
  templateUrl: './elections.html',
  styleUrl: './elections.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'kv-page' },
})
export class Elections {
  protected readonly store = inject(DemoStore);
  private readonly message = inject(NzMessageService);
  private readonly modal = inject(NzModalService);

  protected readonly e = this.store.election;
  protected readonly initials = Fmt.initials;

  protected readonly now = signal(new Date());
  protected readonly live = signal(true);
  protected readonly ended = signal(false);
  protected readonly feed = signal<FeedItem[]>([]);
  /** Id ứng viên vừa nhận phiếu — để nháy nhẹ. */
  protected readonly bumped = signal<ReadonlySet<string>>(new Set());

  protected readonly adding = signal(false);
  protected readonly newName = signal('');
  protected readonly newApt = signal<string | null>(null);
  protected readonly newBio = signal('');

  protected readonly residents = computed(() => this.store.apartments().filter((a) => a.owner));

  protected readonly results = computed(() => {
    const votes = this.store.votes();
    const ballots = this.store.ballots();
    const list = this.store
      .candidates()
      .map((c) => ({ ...c, votes: votes[c.id] ?? 0 }))
      .sort((a, b) => b.votes - a.votes || a.name.localeCompare(b.name));
    const max = Math.max(1, ...list.map((c) => c.votes));
    return list.map((c, i) => ({
      ...c,
      rank: i + 1,
      elected: i < this.e.seats && c.votes > 0,
      pct: ballots ? (c.votes / ballots) * 100 : 0,
      width: (c.votes / max) * 100,
    }));
  });

  protected readonly turnout = computed(() => (this.store.ballots() / this.e.totalApartments) * 100);

  protected readonly remaining = computed(() => {
    const ms = Math.max(0, +this.e.endAt - +this.now());
    const d = Math.floor(ms / 86_400_000);
    const h = Math.floor((ms % 86_400_000) / 3_600_000);
    const m = Math.floor((ms % 3_600_000) / 60_000);
    const s = Math.floor((ms % 60_000) / 1000);
    return { d, h, m, s };
  });

  constructor() {
    let seed = 1;
    const tick = setInterval(() => this.now.set(new Date()), 1000);
    const ballot = setInterval(() => {
      if (!this.live() || this.ended()) return;
      const before = this.store.votes();
      this.store.simulateBallot(seed++);
      const after = this.store.votes();
      this.bumped.set(new Set(Object.keys(after).filter((k) => after[k] !== before[k])));
      const pool = this.residents();
      const apt = pool[(seed * 37) % pool.length].code;
      this.feed.update((f) => [{ id: seed, apartment: apt, at: new Date() }, ...f].slice(0, 6));
    }, 2600);
    inject(DestroyRef).onDestroy(() => {
      clearInterval(tick);
      clearInterval(ballot);
    });
  }

  protected pad(n: number) {
    return String(n).padStart(2, '0');
  }

  protected toggleLive() {
    this.live.update((v) => !v);
    this.message.info(this.live() ? 'Đã tiếp tục nhận phiếu.' : 'Đã tạm dừng nhận phiếu.');
  }

  protected endEarly() {
    this.modal.confirm({
      nzTitle: 'Kết thúc bầu cử sớm?',
      nzContent: `Hiện có ${this.store.ballots()} / ${this.e.totalApartments} căn đã bỏ phiếu (${this.turnout().toFixed(1)}%). Sau khi kết thúc, kết quả sẽ được công bố đến cư dân.`,
      nzOkText: 'Kết thúc & công bố',
      nzOkDanger: true,
      nzCancelText: 'Hủy',
      nzOnOk: () => {
        this.ended.set(true);
        this.message.success('Đã kết thúc bầu cử và công bố kết quả.');
      },
    });
  }

  protected addCandidate() {
    const name = this.newName().trim();
    const apt = this.newApt();
    if (!name || !apt) {
      this.message.warning('Nhập họ tên và chọn căn hộ của ứng viên.');
      return;
    }
    this.store.addCandidate({ id: `c${Date.now()}`, name, apartment: apt, bio: this.newBio().trim() || 'Chưa có giới thiệu.' });
    this.message.success(`Đã thêm ứng viên ${name}.`);
    this.newName.set('');
    this.newApt.set(null);
    this.newBio.set('');
    this.adding.set(false);
  }

  protected pickResident(code: string | null) {
    this.newApt.set(code);
    const a = this.residents().find((x) => x.code === code);
    if (a && !this.newName().trim()) this.newName.set(a.owner!);
  }

  protected removeCandidate(id: string, name: string, votes: number) {
    this.modal.confirm({
      nzTitle: `Gỡ ứng viên ${name}?`,
      nzContent: votes ? `Ứng viên đã nhận ${votes} phiếu. Các phiếu này sẽ bị loại khỏi kết quả.` : 'Ứng viên chưa nhận phiếu nào.',
      nzOkText: 'Gỡ ứng viên',
      nzOkDanger: true,
      nzCancelText: 'Hủy',
      nzOnOk: () => {
        this.store.removeCandidate(id);
        this.message.success(`Đã gỡ ứng viên ${name}.`);
      },
    });
  }
}
