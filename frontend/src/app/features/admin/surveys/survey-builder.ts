import { CdkDrag, CdkDragDrop, CdkDragHandle, CdkDragPlaceholder, CdkDropList, moveItemInArray } from '@angular/cdk/drag-drop';
import { ChangeDetectionStrategy, Component, ElementRef, computed, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzDatePickerModule } from 'ng-zorro-antd/date-picker';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalModule, NzModalService } from 'ng-zorro-antd/modal';
import { NzRadioModule } from 'ng-zorro-antd/radio';
import { NzSwitchModule } from 'ng-zorro-antd/switch';
import { NzTooltipModule } from 'ng-zorro-antd/tooltip';

import { AppStore } from '../../../core/api/app-store';
import { QUESTION_TYPE, QuestionType, SurveyQuestionDraft } from '../../../core/api/models';
import { Fmt } from '../../../core/format';
import { Icon, IconName } from '../../../shared/components/icon';
import { PageHeader } from '../../../shared/components/page-header';

type Audience = 'all' | 'A' | 'B';

const TYPE_ICON: Record<QuestionType, IconName> = { single: 'check', multiple: 'checkbox', text: 'edit' };

let seq = 0;
const uid = () => `q${Date.now().toString(36)}${seq++}`;

const blank = (type: QuestionType = 'single'): SurveyQuestionDraft => ({
  id: uid(),
  text: '',
  type,
  options: type === 'text' ? [] : ['', ''],
  required: true,
});

const SAMPLE: SurveyQuestionDraft[] = [
  {
    id: uid(),
    text: 'Anh/chị đánh giá thế nào về chất lượng vệ sinh khu vực chung?',
    type: 'single',
    options: ['Rất hài lòng', 'Hài lòng', 'Bình thường', 'Chưa hài lòng'],
    required: true,
  },
  {
    id: uid(),
    text: 'Những tiện ích nào anh/chị muốn BQL ưu tiên nâng cấp trong năm tới?',
    type: 'multiple',
    options: ['Hồ bơi', 'Phòng gym', 'Sân chơi trẻ em', 'Bãi đỗ xe', 'Khu BBQ'],
    required: true,
  },
  { id: uid(), text: 'Góp ý khác cho Ban quản lý', type: 'text', options: [], required: false },
];

/** Tạo khảo sát: soạn câu hỏi bên trái (kéo để sắp xếp), xem trước giao diện app cư dân bên phải. */
@Component({
  selector: 'kv-survey-builder',
  imports: [
    FormsModule,
    CdkDropList,
    CdkDrag,
    CdkDragHandle,
    CdkDragPlaceholder,
    NzButtonModule,
    NzDatePickerModule,
    NzInputModule,
    NzModalModule,
    NzRadioModule,
    NzSwitchModule,
    NzTooltipModule,
    PageHeader,
    Icon,
  ],
  templateUrl: './survey-builder.html',
  styleUrl: './survey-builder.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'kv-page' },
})
export class SurveyBuilder {
  private readonly store = inject(AppStore);
  private readonly message = inject(NzMessageService);
  private readonly modal = inject(NzModalService);
  private readonly host = viewChild.required<ElementRef<HTMLElement>>('editor');

  protected readonly TYPES = Object.keys(QUESTION_TYPE) as QuestionType[];
  protected readonly TYPE_LABEL = QUESTION_TYPE;
  protected readonly TYPE_ICON = TYPE_ICON;

  protected readonly title = signal('Khảo sát chất lượng dịch vụ quý IV/2026');
  protected readonly description = signal('Ý kiến của anh/chị giúp Ban quản lý cải thiện dịch vụ. Khảo sát mất khoảng 2 phút.');
  protected readonly audience = signal<Audience>('all');
  protected readonly deadline = signal<Date | null>(new Date(Date.now() + 14 * 86_400_000));
  protected readonly anonymous = signal(false);
  protected readonly questions = signal<SurveyQuestionDraft[]>(SAMPLE);
  protected readonly activeId = signal<string | null>(SAMPLE[0].id);
  protected readonly submitted = signal(false);

  protected readonly audienceLabel = computed(() => 'Toàn bộ cư dân · 224 căn');

  /** Lỗi theo câu hỏi (chỉ hiện sau khi bấm phát hành). */
  protected readonly errors = computed(() => {
    const map = new Map<string, string>();
    for (const q of this.questions()) {
      if (!q.text.trim()) map.set(q.id, 'Nhập nội dung câu hỏi');
      else if (q.type !== 'text' && q.options.filter((o) => o.trim()).length < 2) map.set(q.id, 'Cần ít nhất 2 lựa chọn');
    }
    return map;
  });

  protected readonly disabledDate = (d: Date) => d.getTime() < Date.now() - 86_400_000;
  protected readonly fmtDate = Fmt.date;

  protected update(id: string, patch: Partial<SurveyQuestionDraft>) {
    this.questions.update((list) => list.map((q) => (q.id === id ? { ...q, ...patch } : q)));
  }

  protected setType(q: SurveyQuestionDraft, type: QuestionType) {
    const options = type === 'text' ? [] : q.options.length >= 2 ? q.options : ['', ''];
    this.update(q.id, { type, options });
  }

  protected setOption(q: SurveyQuestionDraft, i: number, value: string) {
    this.update(q.id, { options: q.options.map((o, k) => (k === i ? value : o)) });
  }

  protected addOption(q: SurveyQuestionDraft, focus = true) {
    this.update(q.id, { options: [...q.options, ''] });
    if (focus) this.focus(`[data-q="${q.id}"] .opt:last-of-type input`);
  }

  protected removeOption(q: SurveyQuestionDraft, i: number) {
    this.update(q.id, { options: q.options.filter((_, k) => k !== i) });
  }

  /** Enter trong ô lựa chọn cuối = thêm lựa chọn mới. */
  protected optionKey(ev: KeyboardEvent, q: SurveyQuestionDraft, i: number) {
    if (ev.key !== 'Enter') return;
    ev.preventDefault();
    if (i === q.options.length - 1) this.addOption(q);
    else this.focus(`[data-q="${q.id}"] .opt:nth-of-type(${i + 2}) input`);
  }

  protected add(type: QuestionType = 'single') {
    const q = blank(type);
    this.questions.update((list) => [...list, q]);
    this.activeId.set(q.id);
    this.focus(`[data-q="${q.id}"] .q__text`);
  }

  protected duplicate(q: SurveyQuestionDraft) {
    const copy = { ...q, id: uid(), options: [...q.options] };
    this.questions.update((list) => {
      const i = list.findIndex((x) => x.id === q.id);
      return [...list.slice(0, i + 1), copy, ...list.slice(i + 1)];
    });
    this.activeId.set(copy.id);
  }

  protected remove(q: SurveyQuestionDraft) {
    this.questions.update((list) => list.filter((x) => x.id !== q.id));
  }

  protected drop(ev: CdkDragDrop<SurveyQuestionDraft[]>) {
    this.questions.update((list) => {
      const next = [...list];
      moveItemInArray(next, ev.previousIndex, ev.currentIndex);
      return next;
    });
  }

  protected saveDraft() {
    this.message.success('Đã lưu nháp khảo sát.');
  }

  protected publish() {
    this.submitted.set(true);
    if (!this.title().trim()) {
      this.message.error('Vui lòng nhập tiêu đề khảo sát.');
      return;
    }
    if (!this.questions().length) {
      this.message.error('Khảo sát cần ít nhất 1 câu hỏi.');
      return;
    }
    const firstError = this.questions().find((q) => this.errors().has(q.id));
    if (firstError) {
      this.activeId.set(firstError.id);
      this.message.error(`Còn ${this.errors().size} câu hỏi chưa hợp lệ.`);
      this.focus(`[data-q="${firstError.id}"]`, false);
      return;
    }
    this.modal.confirm({
      nzTitle: 'Phát hành khảo sát?',
      nzContent: `${this.questions().length} câu hỏi · ${this.audienceLabel()} · hạn ${this.deadline() ? Fmt.date(this.deadline()!) : 'không giới hạn'}. Cư dân sẽ nhận thông báo trên ứng dụng.`,
      nzOkText: 'Phát hành',
      nzCancelText: 'Xem lại',
      nzOnOk: () => {
        void this.store
          .createSurvey({
            title: this.title().trim(),
            description: this.description().trim(),
            endAt: this.deadline() ?? new Date(Date.now() + 7 * 86_400_000),
            anonymous: this.anonymous(),
            questions: this.questions(),
          })
          .then(() => this.message.success('Đã phát hành khảo sát đến cư dân.'));
      },
    });
  }

  private focus(selector: string, select = true) {
    setTimeout(() => {
      const el = this.host().nativeElement.querySelector<HTMLElement>(selector);
      if (!el) return;
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      if (select) el.focus();
    });
  }
}
