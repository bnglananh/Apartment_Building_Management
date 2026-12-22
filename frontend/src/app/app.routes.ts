import { Routes } from '@angular/router';

import { adminGuard, authGuard, residentGuard } from './core/auth/role.guard';
import { ADMIN_MENU } from './layout/admin-layout/admin-menu';

/** Tất cả 17 màn hình quản trị. */
const ADMIN_SCREENS: Record<string, Routes[number]['loadComponent']> = {
  dashboard: () => import('./features/admin/dashboard/dashboard').then((m) => m.Dashboard),
  buildings: () => import('./features/admin/buildings/buildings').then((m) => m.Buildings),
  apartments: () => import('./features/admin/apartments/apartments').then((m) => m.Apartments),
  residents: () => import('./features/admin/residents/residents').then((m) => m.Residents),
  users: () => import('./features/admin/users/users').then((m) => m.Users),
  'fee-types': () => import('./features/admin/fee-types/fee-types').then((m) => m.FeeTypes),
  'meter-readings': () => import('./features/admin/meter-readings/meter-readings').then((m) => m.MeterReadings),
  invoices: () => import('./features/admin/invoices/invoices').then((m) => m.Invoices),
  requests: () => import('./features/admin/requests/requests').then((m) => m.Requests),
  vehicles: () => import('./features/admin/vehicles/vehicles').then((m) => m.Vehicles),
  guests: () => import('./features/admin/guests/guests').then((m) => m.Guests),
  amenities: () => import('./features/admin/amenities/amenities').then((m) => m.Amenities),
  announcements: () => import('./features/admin/announcements/announcements').then((m) => m.Announcements),
  chat: () => import('./features/admin/chat/chat').then((m) => m.Chat),
  declarations: () => import('./features/admin/declarations/declarations').then((m) => m.Declarations),
  surveys: () => import('./features/admin/surveys/survey-builder').then((m) => m.SurveyBuilder),
  elections: () => import('./features/admin/elections/elections').then((m) => m.Elections),
};

const comingSoon = () => import('./features/admin/coming-soon').then((m) => m.ComingSoon);

export const routes: Routes = [
  { path: 'login', loadComponent: () => import('./features/auth/login/login').then((m) => m.Login), title: 'Đăng nhập · Khuông Việt' },
  {
    path: 'admin',
    canActivate: [authGuard, adminGuard],
    loadComponent: () => import('./layout/admin-layout/admin-layout').then((m) => m.AdminLayout),
    children: [
      ...ADMIN_MENU.flatMap((g) => g.items).map((item) => ({
        path: item.path,
        loadComponent: ADMIN_SCREENS[item.path] ?? comingSoon,
        title: `${item.label} · Khuông Việt`,
        data: { menu: item.path },
      })),
      { path: '', pathMatch: 'full' as const, redirectTo: 'dashboard' },
    ],
  },
  {
    path: 'resident',
    canActivate: [authGuard, residentGuard],
    loadComponent: () => import('./layout/resident-layout/resident-layout').then((m) => m.ResidentLayout),
    children: [
      { path: 'home', loadComponent: () => import('./features/resident/home/home').then((m) => m.ResidentHome), title: 'Trang chủ cư dân · Khuông Việt' },
      { path: 'invoices', loadComponent: () => import('./features/resident/invoices/invoices').then((m) => m.ResidentInvoices), title: 'Hóa đơn · Khuông Việt' },
      { path: 'requests', loadComponent: () => import('./features/resident/requests/requests').then((m) => m.ResidentRequests), title: 'Phản ánh · Khuông Việt' },
      { path: 'announcements', loadComponent: () => import('./features/resident/announcements/announcements').then((m) => m.ResidentAnnouncements), title: 'Bảng tin · Khuông Việt' },
      { path: 'notifications', loadComponent: () => import('./features/resident/notifications/notifications').then((m) => m.ResidentNotifications), title: 'Thông báo · Khuông Việt' },
      { path: 'vehicles', loadComponent: () => import('./features/resident/vehicles/vehicles').then((m) => m.ResidentVehicles), title: 'Xe & thẻ gửi xe · Khuông Việt' },
      { path: 'guests', loadComponent: () => import('./features/resident/guests/guests').then((m) => m.ResidentGuests), title: 'Khách đến thăm · Khuông Việt' },
      { path: 'bookings', loadComponent: () => import('./features/resident/bookings/bookings').then((m) => m.ResidentBookings), title: 'Đặt tiện ích · Khuông Việt' },
      { path: 'chat', loadComponent: () => import('./features/resident/chat/chat').then((m) => m.ResidentChat), title: 'Cộng đồng · Khuông Việt' },
      { path: 'declaration', loadComponent: () => import('./features/resident/declaration/declaration').then((m) => m.ResidentDeclaration), title: 'Kê khai nhân khẩu · Khuông Việt' },
      { path: 'surveys', loadComponent: () => import('./features/resident/surveys/surveys').then((m) => m.ResidentSurveys), title: 'Khảo sát · Khuông Việt' },
      { path: 'elections', loadComponent: () => import('./features/resident/elections/elections').then((m) => m.ResidentElections), title: 'Bầu cử BQT · Khuông Việt' },
      { path: 'profile', loadComponent: () => import('./features/resident/profile/profile').then((m) => m.ResidentProfile), title: 'Hồ sơ cá nhân · Khuông Việt' },
      { path: '', pathMatch: 'full' as const, redirectTo: 'home' },
    ],
  },
  { path: '', pathMatch: 'full', redirectTo: 'login' },
  { path: '**', redirectTo: 'login' },
];
