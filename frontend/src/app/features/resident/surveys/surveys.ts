import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCheckboxModule } from 'ng-zorro-antd/checkbox';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzRadioModule } from 'ng-zorro-antd/radio';

import { AppStore } from '../../../core/api/app-store';
import { Survey } from '../../../core/api/models';
import { PageHeader } from '../../../shared/components/page-header';
import { StatusTag } from '../../../shared/components/status-tag';
import { DatePipeKv } from '../../../shared/pipes/format.pipes';

@Component({
  selector: 'kv-resident-surveys',
  imports: [FormsModule, NzButtonModule, NzCheckboxModule, NzInputModule, NzRadioModule, PageHeader, StatusTag, DatePipeKv],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="kv-page">
      <kv-page-header title="Khảo sát cư dân" subtitle="Đóng góp ý kiến để cải thiện chất lượng dịch vụ và tiện ích tại Khuông Việt" />

      <div class="list">
        @for (s of store.surveys(); track s.id; let i = $index) {
          <article class="kv-card kv-stagger" [style.--i]="i">
            <div class="top">
              <div>
                <h2 class="kv-h2">{{ s.title }}</h2>
                <div class="kv-caption kv-num">Hạn: {{ s.endAt | kvDate }} · {{ s.responsesCount }} lượt tham gia · {{ s.anonymous ? 'Ẩn danh' : 'Công khai' }}</div>
              </div>
              <kv-status [label]="s.answeredByMe ? 'Đã tham gia' : 'Đang mở'" [tone]="s.answeredByMe ? 'success' : 'info'" />
            </div>
            <p class="desc">{{ s.description }}</p>

            @if (activeId() === s.id && !s.answeredByMe) {
              <div class="questions">
                @for (q of s.questions; track q.id; let qi = $index) {
                  <div class="q">
                    <div class="q__title">{{ qi + 1 }}. {{ q.text }} @if (q.required) { <span class="req"></span> }</div>
                    @if (q.type === 'single') {
                      <nz-radio-group [(ngModel)]="answers[q.id]" class="opts">
                        @for (opt of q.options; track opt) {
                          <label nz-radio [nzValue]="opt">{{ opt }}</label>
                        }
                      </nz-radio-group>
                    } @else if (q.type === 'multiple') {
                      <div class="opts">
                        @for (opt of q.options; track opt) {
                          <label nz-checkbox (ngModelChange)="toggleMulti(q.id, opt, $event)" [ngModel]="isChecked(q.id, opt)">{{ opt }}</label>
                        }
                      </div>
                    } @else {
                      <textarea nz-input [(ngModel)]="answers[q.id]" rows="3" placeholder="Nhập ý kiến của bạn..."></textarea>
                    }
                  </div>
                }
                <div class="q-foot">
                  <button nz-button (click)="activeId.set(null)">Đóng</button>
                  <button nz-button nzType="primary" (click)="submit(s)">Gửi câu trả lời</button>
                </div>
              </div>
            } @else if (!s.answeredByMe) {
              <button nz-button nzType="primary" (click)="open(s)">Tham gia khảo sát</button>
            }
          </article>
        }
      </div>
    </div>
  `,
  styles: `
    .list { display: flex; flex-direction: column; gap: var(--kv-space-4); }
    .top { display: flex; justify-content: space-between; align-items: flex-start; gap: var(--kv-space-3); margin-bottom: var(--kv-space-2); }
    .desc { margin: 0 0 var(--kv-space-4); color: var(--kv-text-secondary); }
    .questions { display: flex; flex-direction: column; gap: var(--kv-space-4); padding-top: var(--kv-space-4); border-top: 1px solid var(--kv-sand); }
    .q__title { font-weight: 600; margin-bottom: var(--kv-space-2); display: flex; align-items: center; gap: 6px; }
    .req { width: 6px; height: 6px; border-radius: 50%; background: var(--kv-gold); display: inline-block; }
    .opts { display: flex; flex-direction: column; gap: 8px; }
    .q-foot { display: flex; justify-content: flex-end; gap: var(--kv-space-2); }
  `,
})
export class ResidentSurveys {
  protected readonly store = inject(AppStore);
  private readonly msg = inject(NzMessageService);

  protected readonly activeId = signal<string | null>(null);
  protected answers: Record<string, string> = {};
  protected multiAnswers: Record<string, string[]> = {};

  protected open(s: Survey) {
    this.activeId.set(s.id);
    this.answers = {};
    this.multiAnswers = {};
  }

  protected isChecked(qId: string, opt: string) {
    return (this.multiAnswers[qId] ?? []).includes(opt);
  }

  protected toggleMulti(qId: string, opt: string, checked: boolean) {
    const cur = this.multiAnswers[qId] ?? [];
    this.multiAnswers[qId] = checked ? [...cur, opt] : cur.filter((x) => x !== opt);
  }

  protected submit(s: Survey) {
    const missing = s.questions.find(
      (q) => q.required && (q.type === 'multiple' ? !(this.multiAnswers[q.id]?.length) : !this.answers[q.id]),
    );
    if (missing) {
      this.msg.warning('Vui lòng trả lời tất cả các câu hỏi bắt buộc.');
      return;
    }
    this.store.submitSurveyResponse(s.id, this.answers, this.multiAnswers);
    this.activeId.set(null);
    this.msg.success('Cảm ơn bạn đã hoàn thành khảo sát!');
  }
}
