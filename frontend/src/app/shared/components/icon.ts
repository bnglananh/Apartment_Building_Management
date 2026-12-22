import { ChangeDetectionStrategy, Component, ElementRef, Renderer2, effect, inject, input } from '@angular/core';
import {
  Bell,
  Building2,
  Calendar,
  CalendarCheck,
  Car,
  ChartBar,
  Check,
  CheckCheck,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  CircleCheck,
  CircleHelp,
  ClipboardCheck,
  ClipboardList,
  Clock,
  Columns3,
  Copy,
  CreditCard,
  Download,
  Droplet,
  Eye,
  FileText,
  Filter,
  Gauge,
  GripVertical,
  Headset,
  House,
  IdCard,
  Inbox,
  KeyRound,
  Layers,
  LayoutDashboard,
  LayoutGrid,
  List,
  LockKeyhole,
  LogOut,
  MapPin,
  Megaphone,
  MessageCircle,
  MoveRight,
  PanelLeftClose,
  PanelLeftOpen,
  Pencil,
  Phone,
  Plus,
  Printer,
  Receipt,
  ReceiptText,
  Search,
  Send,
  Settings2,
  ShieldCheck,
  Sparkles,
  SquareCheck,
  Tag,
  Trash2,
  TrendingDown,
  TrendingUp,
  User,
  UserPlus,
  UserRound,
  Users,
  Vote,
  Wrench,
  X,
  Zap,
  type IconNode,
} from 'lucide';

/** Bộ icon duy nhất của web — cùng tên ý nghĩa với AppIcons bên Flutter. */
export const ICONS = {
  dashboard: LayoutDashboard,
  home: House,
  building: Building2,
  apartment: LayoutGrid,
  residents: Users,
  users: KeyRound,
  feeTypes: Tag,
  meter: Gauge,
  invoices: ReceiptText,
  receipt: Receipt,
  request: Wrench,
  vehicle: Car,
  guest: UserPlus,
  booking: CalendarCheck,
  announcement: Megaphone,
  chat: MessageCircle,
  declaration: ClipboardList,
  survey: ChartBar,
  election: Vote,
  bell: Bell,
  search: Search,
  chevronRight: ChevronRight,
  chevronLeft: ChevronLeft,
  chevronDown: ChevronDown,
  collapse: PanelLeftClose,
  expand: PanelLeftOpen,
  logout: LogOut,
  user: User,
  account: UserRound,
  lock: LockKeyhole,
  location: MapPin,
  add: Plus,
  edit: Pencil,
  trash: Trash2,
  close: X,
  check: Check,
  checkCircle: CircleCheck,
  readAll: CheckCheck,
  alert: CircleAlert,
  question: CircleHelp,
  approved: ClipboardCheck,
  clock: Clock,
  calendar: Calendar,
  send: Send,
  phone: Phone,
  idCard: IdCard,
  card: CreditCard,
  empty: Inbox,
  list: List,
  kanban: Columns3,
  grid: LayoutGrid,
  floor: Layers,
  filter: Filter,
  download: Download,
  print: Printer,
  eye: Eye,
  document: FileText,
  trendUp: TrendingUp,
  trendDown: TrendingDown,
  shield: ShieldCheck,
  support: Headset,
  electric: Zap,
  water: Droplet,
  drag: GripVertical,
  copy: Copy,
  settings: Settings2,
  checkbox: SquareCheck,
  arrowRight: MoveRight,
  sparkle: Sparkles,
} satisfies Record<string, IconNode>;

export type IconName = keyof typeof ICONS;

const SVG_NS = 'http://www.w3.org/2000/svg';

/** Icon nét mảnh 1.5px, màu theo `currentColor` (mặc định walnut qua CSS cha). */
@Component({
  selector: 'kv-icon',
  template: '',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    'aria-hidden': 'true',
    '[style.width.px]': 'size()',
    '[style.height.px]': 'size()',
  },
  styles: `
    :host {
      display: inline-flex;
      flex-shrink: 0;
      vertical-align: middle;
      line-height: 0;
    }
  `,
})
export class Icon {
  readonly name = input.required<IconName>();
  readonly size = input(18);
  readonly stroke = input(1.5);

  private readonly host = inject(ElementRef<HTMLElement>).nativeElement as HTMLElement;
  private readonly r = inject(Renderer2);

  constructor() {
    effect(() => {
      const node = ICONS[this.name()];
      const size = this.size();
      const svg = this.r.createElement('svg', SVG_NS) as SVGElement;
      const attrs: Record<string, string> = {
        width: `${size}`,
        height: `${size}`,
        viewBox: '0 0 24 24',
        fill: 'none',
        stroke: 'currentColor',
        'stroke-width': `${this.stroke()}`,
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round',
      };
      for (const [k, v] of Object.entries(attrs)) svg.setAttribute(k, v);
      for (const [tag, a] of node) {
        const el = this.r.createElement(tag, SVG_NS) as SVGElement;
        for (const [k, v] of Object.entries(a)) {
          if (v !== undefined) el.setAttribute(k, String(v));
        }
        svg.appendChild(el);
      }
      this.host.replaceChildren(svg);
    });
  }
}
