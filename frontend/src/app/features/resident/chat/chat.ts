import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';

import { DemoStore } from '../../../core/api/demo-store';
import { AuthService } from '../../../core/auth/auth.service';
import { Icon } from '../../../shared/components/icon';
import { PageHeader } from '../../../shared/components/page-header';
import { DateTimePipeKv } from '../../../shared/pipes/format.pipes';

@Component({
  selector: 'kv-resident-chat',
  imports: [FormsModule, NzButtonModule, NzInputModule, Icon, PageHeader, DateTimePipeKv],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="kv-page">
      <kv-page-header title="Cộng đồng & hỗ trợ" subtitle="Kênh thông báo tòa nhà, nhóm cư dân cùng tầng và hỗ trợ trực tiếp với Ban quản lý" />

      <div class="kv-card chat-box">
        <aside class="rooms">
          @for (r of rooms(); track r.id) {
            <button type="button" class="room" [class.on]="activeId() === r.id" (click)="selectRoom(r.id)">
              <div class="room__head">
                <strong>{{ r.name }}</strong>
                @if (r.unread > 0) {
                  <span class="badge">{{ r.unread }}</span>
                }
              </div>
              <span class="kv-caption">{{ r.type === 'building' ? 'Chỉ BQT/BQL gửi' : r.type === 'floor' ? 'Nhóm tầng' : 'Hỗ trợ riêng' }}</span>
            </button>
          }
        </aside>

        <section class="conv">
          @if (activeRoom(); as room) {
            <header class="conv__head">
              <div>
                <strong>{{ room.name }}</strong>
                <div class="kv-caption">{{ room.description }}</div>
              </div>
            </header>

            <div class="msgs">
              @for (m of roomMessages(); track m.id) {
                <div class="msg" [class.mine]="!m.mine">
                  <div class="msg__meta">
                    <strong>{{ m.mine ? 'Ban quản lý' : m.sender }}</strong>
                    @if (m.mine) { <span class="bqt">BQT</span> }
                    <span class="kv-caption kv-num">{{ m.at | kvDateTime }}</span>
                  </div>
                  <div class="bubble">{{ m.content }}</div>
                </div>
              }
            </div>

            @if (room.type === 'building') {
              <div class="readonly-banner">
                <kv-icon name="lock" [size]="16" /> Kênh chung tòa nhà chỉ Ban quản trị / Ban quản lý được gửi tin.
              </div>
            } @else {
              <form class="composer" (ngSubmit)="send()">
                <input nz-input [(ngModel)]="draft" name="draft" placeholder="Nhập tin nhắn..." />
                <button nz-button nzType="primary" type="submit"><kv-icon name="send" [size]="16" /> Gửi</button>
              </form>
            }
          }
        </section>
      </div>
    </div>
  `,
  styles: `
    .chat-box {
      padding: 0;
      display: grid;
      grid-template-columns: 280px minmax(0, 1fr);
      min-height: 540px;
      overflow: hidden;
    }
    .rooms { border-right: 1px solid var(--kv-sand); background: var(--kv-linen); padding: var(--kv-space-3); display: flex; flex-direction: column; gap: 4px; }
    .room {
      width: 100%;
      text-align: left;
      padding: 10px 12px;
      border: 0;
      border-radius: var(--kv-radius-control);
      background: transparent;
      cursor: pointer;
      &:hover { background: var(--kv-white); }
      &.on { background: var(--kv-white); box-shadow: var(--kv-shadow-1), inset 3px 0 0 var(--kv-gold); }
    }
    .room__head { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
    .badge {
      padding: 0 6px;
      border-radius: 10px;
      background: var(--kv-gold-surface);
      color: var(--kv-on-gold);
      border: 1px solid var(--kv-gold-border);
      font-size: 11px;
      font-weight: 700;
    }
    .conv { display: flex; flex-direction: column; min-height: 0; }
    .conv__head { padding: var(--kv-space-4) var(--kv-space-6); border-bottom: 1px solid var(--kv-sand); }
    .msgs { flex: 1; padding: var(--kv-space-4) var(--kv-space-6); overflow-y: auto; display: flex; flex-direction: column; gap: var(--kv-space-3); background: var(--kv-ivory); }
    .msg { display: flex; flex-direction: column; align-items: flex-start; max-width: 75%; &.mine { align-self: flex-end; align-items: flex-end; } }
    .msg__meta { display: flex; align-items: center; gap: 6px; font-size: 12px; margin-bottom: 4px; }
    .bqt {
      padding: 1px 6px;
      border-radius: 4px;
      background: var(--kv-gold-surface);
      color: var(--kv-on-gold);
      border: 1px solid var(--kv-gold-border);
      font-size: 10px;
      font-weight: 700;
    }
    .bubble {
      padding: 10px 14px;
      border-radius: var(--kv-radius-card);
      background: var(--kv-white);
      border: 1px solid var(--kv-sand);
      color: var(--kv-espresso);
      line-height: 1.5;
    }
    .msg.mine .bubble { background: var(--kv-espresso); border-color: var(--kv-espresso); color: var(--kv-ivory); }
    .readonly-banner {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      padding: var(--kv-space-3);
      background: var(--kv-linen);
      border-top: 1px solid var(--kv-sand);
      color: var(--kv-text-secondary);
      font-size: 13px;
    }
    .composer { display: flex; gap: var(--kv-space-2); padding: var(--kv-space-3) var(--kv-space-4); border-top: 1px solid var(--kv-sand); background: var(--kv-white); }
    @media (max-width: 768px) { .chat-box { grid-template-columns: 1fr; } .rooms { border-right: 0; border-bottom: 1px solid var(--kv-sand); } }
  `,
})
export class ResidentChat {
  private readonly store = inject(DemoStore);
  private readonly auth = inject(AuthService);

  protected readonly rooms = computed(() => this.store.chatRooms().slice(0, 4));
  protected readonly activeId = signal(this.rooms()[0]?.id ?? '');
  protected readonly activeRoom = computed(() => this.rooms().find((r) => r.id === this.activeId()));
  protected readonly roomMessages = computed(() => this.store.messages().filter((m) => m.roomId === this.activeId()));
  protected draft = '';

  protected selectRoom(id: string) {
    this.activeId.set(id);
    this.store.markRoomRead(id);
  }

  protected send() {
    const content = this.draft.trim();
    if (!content || !this.activeId()) return;
    this.store.messages.update((list) => [
      ...list,
      {
        id: `m${Date.now()}`,
        roomId: this.activeId(),
        sender: this.auth.currentUser()?.fullName || 'Nguyễn Văn Minh',
        apartment: this.auth.currentUser()?.apartment || 'A-05.03',
        content,
        at: new Date(),
        mine: false,
      },
    ]);
    this.draft = '';
  }
}
