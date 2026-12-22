import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCheckboxModule } from 'ng-zorro-antd/checkbox';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalModule, NzModalService } from 'ng-zorro-antd/modal';

import { DemoStore } from '../../../core/api/demo-store';
import { PageHeader } from '../../../shared/components/page-header';
import { StatusTag } from '../../../shared/components/status-tag';

@Component({
  selector: 'kv-resident-elections',
  imports: [NzButtonModule, NzCheckboxModule, NzModalModule, PageHeader, StatusTag],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="kv-page">
      <kv-page-header [title]="store.election.title" subtitle="Mỗi căn hộ có 1 phiếu bầu (do chủ hộ thực hiện), chọn tối đa 3 ứng viên. Kết quả cập nhật trực tiếp." />

      <div class="kv-card banner">
        <div>
          <span class="kv-overline">Tiến độ bỏ phiếu</span>
          <div class="kv-h2 kv-num">{{ store.ballots() }} / {{ store.election.totalApartments }} căn hộ đã bỏ phiếu</div>
        </div>
        <kv-status [label]="voted() ? 'Căn hộ đã bỏ phiếu' : 'Đang mở bỏ phiếu'" [tone]="voted() ? 'success' : 'warning'" />
      </div>

      @if (!voted()) {
        <div class="list">
          @for (c of store.candidates(); track c.id; let i = $index) {
            <div class="kv-card kv-stagger cand" [class.on]="selected().includes(c.id)" [style.--i]="i" (click)="toggle(c.id)">
              <div class="cand__av">{{ initials(c.name) }}</div>
              <div class="cand__body">
                <div class="cand__top">
                  <strong class="kv-h2">{{ c.name }}</strong>
                  <span class="kv-caption kv-num">Căn {{ c.apartment }}</span>
                </div>
                <p class="kv-secondary">{{ c.bio }}</p>
              </div>
              <label nz-checkbox [nzChecked]="selected().includes(c.id)" (click)="$event.stopPropagation()" (nzCheckedChange)="toggle(c.id)"></label>
            </div>
          }
        </div>
        <div class="foot">
          <span class="kv-caption kv-num">Đã chọn {{ selected().length }} / {{ store.election.seats }} ứng viên</span>
          <button nz-button nzType="primary" nzSize="large" [disabled]="selected().length === 0" (click)="confirmVote()">
            Gửi phiếu bầu
          </button>
        </div>
      } @else {
        <section class="kv-card">
          <h2 class="kv-card__title">Kết quả kiểm phiếu trực tiếp</h2>
          <div class="results">
            @for (row of ranked(); track row.id; let idx = $index) {
              <div class="res">
                <div class="res__top">
                  <span class="rank kv-num">#{{ idx + 1 }}</span>
                  <strong>{{ row.name }}</strong>
                  <span class="kv-caption kv-num">Căn {{ row.apartment }}</span>
                  @if (idx < store.election.seats) {
                    <span class="seat">Nhóm trúng cử</span>
                  }
                  <strong class="votes kv-num">{{ row.votes }} phiếu</strong>
                </div>
                <div class="bar"><span [style.width.%]="row.pct" [class.top]="idx < store.election.seats"></span></div>
              </div>
            }
          </div>
        </section>
      }
    </div>
  `,
  styles: `
    .banner { display: flex; justify-content: space-between; align-items: center; margin-bottom: var(--kv-space-4); flex-wrap: wrap; gap: var(--kv-space-3); }
    .list { display: flex; flex-direction: column; gap: var(--kv-space-3); margin-bottom: var(--kv-space-4); }
    .cand {
      display: flex;
      align-items: center;
      gap: var(--kv-space-4);
      cursor: pointer;
      transition: border-color var(--kv-dur-fast) var(--kv-ease);
      &.on { border-color: var(--kv-gold); box-shadow: inset 3px 0 0 var(--kv-gold); }
    }
    .cand__av {
      width: 44px;
      height: 44px;
      border-radius: 50%;
      background: var(--kv-espresso);
      color: var(--kv-gold-light);
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: 600;
      flex-shrink: 0;
    }
    .cand__body { flex: 1; p { margin: 4px 0 0; } }
    .cand__top { display: flex; align-items: baseline; gap: var(--kv-space-2); }
    .foot { display: flex; justify-content: space-between; align-items: center; }
    .results { display: flex; flex-direction: column; gap: var(--kv-space-4); }
    .res__top { display: flex; align-items: center; gap: var(--kv-space-2); margin-bottom: 6px; flex-wrap: wrap; }
    .rank { font-weight: 700; color: var(--kv-walnut); width: 28px; }
    .seat {
      padding: 1px 7px;
      border-radius: 4px;
      background: var(--kv-gold-surface);
      color: var(--kv-on-gold);
      border: 1px solid var(--kv-gold-border);
      font-size: 11px;
      font-weight: 700;
    }
    .votes { margin-left: auto; color: var(--kv-espresso); }
    .bar { height: 10px; border-radius: 5px; background: var(--kv-linen); overflow: hidden; span { display: block; height: 100%; background: var(--kv-chart-5); border-radius: 5px; transition: width 400ms var(--kv-ease); &.top { background: var(--kv-gold); } } }
  `,
})
export class ResidentElections {
  protected readonly store = inject(DemoStore);
  private readonly msg = inject(NzMessageService);
  private readonly modal = inject(NzModalService);

  protected readonly selected = signal<string[]>([]);
  protected readonly voted = computed(() => this.store.myVotedElection() !== null);

  protected readonly ranked = computed(() => {
    const v = this.store.votes();
    const max = Math.max(1, ...Object.values(v));
    return [...this.store.candidates()]
      .map((c) => ({ ...c, votes: v[c.id] ?? 0, pct: Math.round(((v[c.id] ?? 0) / max) * 100) }))
      .sort((a, b) => b.votes - a.votes);
  });

  protected initials(name: string) {
    const p = name.trim().split(/\s+/);
    return (p[0]?.[0] ?? '') + (p[p.length - 1]?.[0] ?? '');
  }

  protected toggle(id: string) {
    const cur = this.selected();
    if (cur.includes(id)) {
      this.selected.set(cur.filter((x) => x !== id));
    } else if (cur.length < this.store.election.seats) {
      this.selected.set([...cur, id]);
    } else {
      this.msg.warning(`Chỉ được chọn tối đa ${this.store.election.seats} ứng viên.`);
    }
  }

  protected confirmVote() {
    this.modal.confirm({
      nzTitle: 'Xác nhận gửi phiếu bầu?',
      nzContent: 'Mỗi căn hộ chỉ được bỏ phiếu 1 lần và không thể thay đổi sau khi gửi.',
      nzOkText: 'Gửi phiếu',
      nzCancelText: 'Xem lại',
      nzOnOk: () => {
        this.store.castResidentVote(this.selected());
        this.msg.success('Ghi nhận phiếu bầu thành công!');
      },
    });
  }
}
