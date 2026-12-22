import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../../core/theme/app_icons.dart';
import '../../widgets/app_bottom_nav.dart';
import '../chat/chat_rooms_screen.dart';
import '../invoices/invoices_screen.dart';
import '../profile/account_screen.dart';
import 'home_tab.dart';
import 'utilities_tab.dart';

/// Khung chính sau đăng nhập: 5 tab với thanh điều hướng dưới.
class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  int _index = 0;

  static const _items = [
    AppNavItem(AppIcons.home, 'Trang chủ'),
    AppNavItem(AppIcons.invoices, 'Hóa đơn'),
    AppNavItem(AppIcons.community, 'Cộng đồng'),
    AppNavItem(AppIcons.utilities, 'Tiện ích'),
    AppNavItem(AppIcons.account, 'Tài khoản'),
  ];

  void _go(int i) => setState(() => _index = i);

  @override
  Widget build(BuildContext context) {
    // Tab Trang chủ có header espresso → icon thanh trạng thái sáng; các tab khác nền ivory → icon tối.
    return AnnotatedRegion<SystemUiOverlayStyle>(
      value: _index == 0 ? SystemUiOverlayStyle.light : SystemUiOverlayStyle.dark,
      child: Scaffold(
        body: IndexedStack(
          index: _index,
          children: [
            HomeTab(onOpenInvoices: () => _go(1)),
            const InvoicesScreen(),
            const ChatRoomsScreen(),
            const UtilitiesTab(),
            const AccountScreen(),
          ],
        ),
        bottomNavigationBar: AppBottomNav(items: _items, currentIndex: _index, onChanged: _go),
      ),
    );
  }
}
