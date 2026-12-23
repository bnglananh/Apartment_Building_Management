import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../../core/theme/app_icons.dart';
import '../../core/theme/app_theme.dart';
import '../../core/theme/tokens.dart';
import '../../providers/auth_provider.dart';
import '../../widgets/labeled_field.dart';
import '../../widgets/page_title.dart';
import '../home/home_screen.dart';

class LoginScreen extends StatefulWidget {
  const LoginScreen({super.key});

  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> {
  final _formKey = GlobalKey<FormState>();
  final _username = TextEditingController();
  final _password = TextEditingController();
  bool _obscure = true;
  bool _loading = false;

  @override
  void dispose() {
    _username.dispose();
    _password.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (!_formKey.currentState!.validate()) return;
    setState(() => _loading = true);
    final ok = await AuthProvider.instance.login(_username.text, _password.text);
    if (!mounted) return;
    setState(() => _loading = false);
    if (!ok) {
      ScaffoldMessenger.of(context)
        ..hideCurrentSnackBar()
        ..showSnackBar(SnackBar(content: Text(AuthProvider.instance.error ?? 'Đăng nhập thất bại')));
      return;
    }
    Navigator.of(context).pushReplacement(MaterialPageRoute(builder: (_) => const HomeScreen()));
  }

  @override
  Widget build(BuildContext context) {
    return AnnotatedRegion<SystemUiOverlayStyle>(
      value: SystemUiOverlayStyle.light,
      child: Scaffold(
        backgroundColor: AppColors.ivory,
        body: SingleChildScrollView(
          child: Column(
            children: [
              const _BrandPanel(),
              Padding(
                padding: const EdgeInsets.fromLTRB(AppSpace.s6, AppSpace.s8, AppSpace.s6, AppSpace.s6),
                child: Form(
                  key: _formKey,
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      const PageTitle(
                        'Đăng nhập',
                        subtitle: 'Dùng tài khoản do ban quản lý cấp cho căn hộ của bạn.',
                      ),
                      const SizedBox(height: AppSpace.s6),
                      LabeledField(
                        label: 'Số điện thoại hoặc tên đăng nhập',
                        required: true,
                        child: TextFormField(
                          controller: _username,
                          keyboardType: TextInputType.text,
                          textInputAction: TextInputAction.next,
                          autofillHints: const [AutofillHints.username],
                          decoration: const InputDecoration(
                            hintText: 'Ví dụ: 0903412678',
                            prefixIcon: Icon(AppIcons.user, size: 20),
                          ),
                          validator: (v) =>
                              (v == null || v.trim().isEmpty) ? 'Vui lòng nhập tên đăng nhập' : null,
                        ),
                      ),
                      const SizedBox(height: AppSpace.s4),
                      LabeledField(
                        label: 'Mật khẩu',
                        required: true,
                        child: TextFormField(
                          controller: _password,
                          obscureText: _obscure,
                          textInputAction: TextInputAction.done,
                          autofillHints: const [AutofillHints.password],
                          onFieldSubmitted: (_) => _submit(),
                          decoration: InputDecoration(
                            hintText: 'Nhập mật khẩu',
                            prefixIcon: const Icon(AppIcons.lock, size: 20),
                            suffixIcon: IconButton(
                              tooltip: _obscure ? 'Hiện mật khẩu' : 'Ẩn mật khẩu',
                              icon: Icon(_obscure ? AppIcons.eye : AppIcons.eyeOff, size: 20),
                              onPressed: () => setState(() => _obscure = !_obscure),
                            ),
                          ),
                          validator: (v) => (v == null || v.isEmpty) ? 'Vui lòng nhập mật khẩu' : null,
                        ),
                      ),
                      Align(
                        alignment: Alignment.centerRight,
                        child: TextButton(onPressed: () {}, child: const Text('Quên mật khẩu?')),
                      ),
                      const SizedBox(height: AppSpace.s2),
                      FilledButton(
                        onPressed: _loading ? null : _submit,
                        child: AnimatedSwitcher(
                          duration: AppMotion.fast,
                          child: _loading
                              ? const SizedBox(
                                  key: ValueKey('loading'),
                                  width: 20,
                                  height: 20,
                                  child: CircularProgressIndicator(strokeWidth: 2, color: AppColors.ivory),
                                )
                              : const Text('Đăng nhập', key: ValueKey('label')),
                        ),
                      ),
                      const SizedBox(height: AppSpace.s8),
                      Row(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          const Icon(AppIcons.location, size: 14, color: AppColors.textSecondary),
                          const SizedBox(width: 6),
                          Text('Đường Khuông Việt, Tân Phú, TP. Hồ Chí Minh', style: AppText.caption),
                        ],
                      ),
                    ],
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _BrandPanel extends StatelessWidget {
  const _BrandPanel();

  @override
  Widget build(BuildContext context) {
    final topInset = MediaQuery.paddingOf(context).top;
    return Container(
      width: double.infinity,
      color: AppColors.espresso,
      padding: EdgeInsets.fromLTRB(AppSpace.s6, topInset + AppSpace.s12, AppSpace.s6, AppSpace.s8),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            'KHUÔNG VIỆT',
            style: AppText.display.copyWith(color: AppColors.goldLight, fontWeight: FontWeight.w700, letterSpacing: 4),
          ),
          const SizedBox(height: AppSpace.s1),
          const Overline('Residence', color: AppColors.ivory),
          const SizedBox(height: AppSpace.s6),
          const GoldRule(width: 32),
          const SizedBox(height: AppSpace.s4),
          Text(
            'Một nơi để về, một cộng đồng để sống.',
            style: AppText.body.copyWith(color: AppColors.ivory, height: 1.5),
          ),
        ],
      ),
    );
  }
}
