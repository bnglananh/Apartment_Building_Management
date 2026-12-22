import { IconName } from '../../shared/components/icon';

export interface MenuItem {
  path: string;
  label: string;
  icon: IconName;
  /** Màn hình đã thiết kế xong; false → trang "đang thiết kế". */
  ready: boolean;
}

export interface MenuGroup {
  label: string | null;
  items: MenuItem[];
}

/** Nhóm menu theo đặc tả: Tổng quan · Căn hộ & Cư dân · Tài chính · Vận hành · Cộng đồng. */
export const ADMIN_MENU: MenuGroup[] = [
  { label: null, items: [{ path: 'dashboard', label: 'Tổng quan', icon: 'dashboard', ready: true }] },
  {
    label: 'Căn hộ & Cư dân',
    items: [
      { path: 'buildings', label: 'Tòa nhà', icon: 'building', ready: true },
      { path: 'apartments', label: 'Căn hộ', icon: 'apartment', ready: true },
      { path: 'residents', label: 'Nhân khẩu', icon: 'residents', ready: true },
      { path: 'users', label: 'Tài khoản', icon: 'users', ready: true },
    ],
  },
  {
    label: 'Tài chính',
    items: [
      { path: 'fee-types', label: 'Loại phí', icon: 'feeTypes', ready: true },
      { path: 'meter-readings', label: 'Chỉ số điện nước', icon: 'meter', ready: true },
      { path: 'invoices', label: 'Hóa đơn', icon: 'invoices', ready: true },
    ],
  },
  {
    label: 'Vận hành',
    items: [
      { path: 'requests', label: 'Phản ánh', icon: 'request', ready: true },
      { path: 'vehicles', label: 'Xe', icon: 'vehicle', ready: true },
      { path: 'guests', label: 'Khách', icon: 'guest', ready: true },
      { path: 'amenities', label: 'Tiện ích', icon: 'booking', ready: true },
    ],
  },
  {
    label: 'Cộng đồng',
    items: [
      { path: 'announcements', label: 'Thông báo', icon: 'announcement', ready: true },
      { path: 'chat', label: 'Chat', icon: 'chat', ready: true },
      { path: 'declarations', label: 'Kê khai', icon: 'declaration', ready: true },
      { path: 'surveys', label: 'Khảo sát', icon: 'survey', ready: true },
      { path: 'elections', label: 'Bầu cử', icon: 'election', ready: true },
    ],
  },
];

export const findMenuItem = (path: string) => {
  for (const g of ADMIN_MENU) {
    const item = g.items.find((i) => i.path === path);
    if (item) return { group: g.label, item };
  }
  return null;
};
