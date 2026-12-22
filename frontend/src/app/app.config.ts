import { registerLocaleData } from '@angular/common';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import vi from '@angular/common/locales/vi';
import { ApplicationConfig, LOCALE_ID, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { provideRouter, withComponentInputBinding, withInMemoryScrolling } from '@angular/router';
import {
  CalendarOutline,
  CaretDownOutline,
  CaretUpOutline,
  CheckCircleFill,
  CheckOutline,
  CloseCircleFill,
  CloseOutline,
  DoubleLeftOutline,
  DoubleRightOutline,
  DownOutline,
  EllipsisOutline,
  ExclamationCircleFill,
  FilterFill,
  InfoCircleFill,
  LeftOutline,
  LoadingOutline,
  RightOutline,
  SearchOutline,
  SwapRightOutline,
  UpOutline,
  ClockCircleOutline,
  QuestionCircleOutline,
  PlusOutline,
  MinusOutline,
  ExclamationCircleOutline,
} from '@ant-design/icons-angular/icons';
import { provideNzConfig } from 'ng-zorro-antd/core/config';
import { provideNzNativeDateAdapter } from 'ng-zorro-antd/core/time';
import { vi_VN, provideNzI18n } from 'ng-zorro-antd/i18n';
import { provideNzIcons } from 'ng-zorro-antd/icon';

import { authInterceptor } from './core/auth/auth.interceptor';
import { routes } from './app.routes';

registerLocaleData(vi);

/**
 * Icon nội bộ của ng-zorro (mũi tên select, phân trang, lịch...) đăng ký tĩnh để không tải qua mạng.
 * Icon giao diện của ứng dụng dùng Lucide qua <kv-icon>.
 */
const NZ_ICONS = [
  CalendarOutline,
  CaretDownOutline,
  CaretUpOutline,
  CheckCircleFill,
  CheckOutline,
  CloseCircleFill,
  CloseOutline,
  DoubleLeftOutline,
  DoubleRightOutline,
  DownOutline,
  EllipsisOutline,
  ExclamationCircleFill,
  FilterFill,
  InfoCircleFill,
  LeftOutline,
  LoadingOutline,
  RightOutline,
  SearchOutline,
  SwapRightOutline,
  UpOutline,
  ClockCircleOutline,
  QuestionCircleOutline,
  PlusOutline,
  MinusOutline,
  ExclamationCircleOutline,
];

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withComponentInputBinding(), withInMemoryScrolling({ scrollPositionRestoration: 'top' })),
    provideHttpClient(withInterceptors([authInterceptor])),
    provideAnimationsAsync(),
    provideNzI18n(vi_VN),
    provideNzNativeDateAdapter({ locale: 'vi-VN', firstDayOfWeek: 1 }),
    provideNzIcons(NZ_ICONS),
    provideNzConfig({
      message: { nzTop: 72, nzDuration: 2600 },
      notification: { nzPlacement: 'topRight', nzTop: 72 },
      table: { nzSize: 'middle' },
    }),
    { provide: LOCALE_ID, useValue: 'vi' },
  ],
};
