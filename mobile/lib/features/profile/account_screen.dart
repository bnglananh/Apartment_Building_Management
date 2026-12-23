import 'package:flutter/material.dart';

import '../../core/app_store.dart';
import '../../core/theme/app_icons.dart';
import '../../core/theme/app_theme.dart';
import '../../core/theme/tokens.dart';
import '../../providers/auth_provider.dart';
import '../../widgets/page_title.dart';
import '../../widgets/section_card.dart';
import '../auth/login_screen.dart';

class AccountScreen extends StatelessWidget {
  const AccountScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final p = AppStore.profile;
    final initials = p.fullName.split(' ').last.characters.first;

    return SafeArea(
      bottom: false,
      child: ListView(
        padding: const EdgeInsets.fromLTRB(AppSpace.s4, AppSpace.s6, AppSpace.s4, AppSpace.s6),
        children: [
          const PageTitle('Tài khoản'),
          const SizedBox(height: AppSpace.s6),
          SectionCard(
            child: Row(
              children: [
                CircleAvatar(
                  radius: 28,
                  backgroundColor: AppColors.linen,
                  child: Text(initials, style: AppText.h1.copyWith(color: AppColors.walnut)),
                ),
                const SizedBox(width: AppSpace.s4),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(p.fullName, style: AppText.h2),
                      const SizedBox(height: 2),
                      Text(
                        '${p.apartmentCode} · ${p.building}',
                        style: AppText.numeric(14, color: AppColors.goldDeep),
                      ),
                      const SizedBox(height: 2),
                      Text(p.phone, style: AppText.caption),
                    ],
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: AppSpace.s6),
          const Overline('Cài đặt'),
          const SizedBox(height: AppSpace.s3),
          SectionCard(
            padding: EdgeInsets.zero,
            child: Column(
              children: const [
                _Row(icon: AppIcons.user, label: 'Thông tin cá nhân'),
                Divider(indent: 52),
                _Row(icon: AppIcons.building, label: 'Căn hộ và nhân khẩu'),
                Divider(indent: 52),
                _Row(icon: AppIcons.lock, label: 'Đổi mật khẩu'),
                Divider(indent: 52),
                _Row(icon: AppIcons.bell, label: 'Cài đặt thông báo'),
              ],
            ),
          ),
          const SizedBox(height: AppSpace.s6),
          OutlinedButton.icon(
            onPressed: () {
              AuthProvider.instance.logout();
              Navigator.of(
                context,
              ).pushAndRemoveUntil(MaterialPageRoute(builder: (_) => const LoginScreen()), (_) => false);
            },
            icon: const Icon(AppIcons.logout, size: 18),
            label: const Text('Đăng xuất'),
          ),
        ],
      ),
    );
  }
}

class _Row extends StatelessWidget {
  const _Row({required this.icon, required this.label});

  final IconData icon;
  final String label;

  @override
  Widget build(BuildContext context) {
    return InkWell(
      onTap: () {},
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: AppSpace.s4, vertical: 14),
        child: Row(
          children: [
            Icon(icon, size: 20, color: AppColors.walnut),
            const SizedBox(width: AppSpace.s4),
            Expanded(child: Text(label, style: AppText.body)),
            const Icon(AppIcons.chevronRight, size: 18, color: AppColors.textSecondary),
          ],
        ),
      ),
    );
  }
}
