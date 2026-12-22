import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';

import 'tokens.dart';

/// Thang chữ — khớp bảng TYPOGRAPHY trong docs/design-tokens.json (cỡ mobile).
abstract final class AppText {
  static const _tnum = [FontFeature.tabularFigures(), FontFeature.liningFigures()];

  // Playfair mặc định dùng số old-style (cao thấp lệch nhau); ép số thẳng hàng.
  static TextStyle _display(double size, {Color color = AppColors.espresso}) => GoogleFonts.playfairDisplay(
    fontSize: size,
    fontWeight: FontWeight.w600,
    color: color,
    height: 1.25,
  ).copyWith(fontFeatures: const [FontFeature.liningFigures()]);

  static TextStyle _body(
    double size, {
    FontWeight weight = FontWeight.w400,
    Color color = AppColors.espresso,
    double height = 1.45,
    double? letterSpacing,
  }) => GoogleFonts.beVietnamPro(
    fontSize: size,
    fontWeight: weight,
    color: color,
    height: height,
    letterSpacing: letterSpacing,
  );

  static TextStyle get display => _display(28);
  static TextStyle get h1 => _display(22);
  static TextStyle get h2 => _body(17, weight: FontWeight.w600, height: 1.4);
  static TextStyle get h3 => _body(15, weight: FontWeight.w600);
  static TextStyle get body => _body(15);
  static TextStyle get bodySecondary => _body(14, color: AppColors.textSecondary);
  static TextStyle get caption =>
      _body(12, weight: FontWeight.w500, color: AppColors.textSecondary, letterSpacing: 0.24);
  static TextStyle get overline =>
      _body(11, weight: FontWeight.w600, color: AppColors.walnut, letterSpacing: 0.88);

  /// Số tiền, chỉ số, mã căn: số đều độ rộng để thẳng cột.
  static TextStyle numeric(
    double size, {
    FontWeight weight = FontWeight.w600,
    Color color = AppColors.espresso,
  }) => _body(size, weight: weight, color: color, height: 1.3).copyWith(fontFeatures: _tnum);

  /// Số KPI / tổng tiền lớn dùng serif.
  static TextStyle figure(double size, {Color color = AppColors.espresso}) =>
      _display(size, color: color).copyWith(fontFeatures: _tnum);
}

abstract final class AppTheme {
  static ThemeData light() {
    const scheme = ColorScheme(
      brightness: Brightness.light,
      primary: AppColors.espresso,
      onPrimary: AppColors.ivory,
      secondary: AppColors.gold,
      onSecondary: AppColors.onGold,
      secondaryContainer: AppColors.goldSurface,
      onSecondaryContainer: AppColors.onGold,
      tertiary: AppColors.sage,
      onTertiary: AppColors.white,
      error: AppColors.error,
      onError: AppColors.white,
      surface: AppColors.white,
      onSurface: AppColors.espresso,
      onSurfaceVariant: AppColors.textSecondary,
      surfaceContainerLowest: AppColors.white,
      surfaceContainerLow: AppColors.linen,
      surfaceContainer: AppColors.linen,
      surfaceContainerHigh: AppColors.linen,
      outline: AppColors.sand,
      outlineVariant: AppColors.sandSoft,
      surfaceTint: Colors.transparent,
    );

    final baseText = GoogleFonts.beVietnamProTextTheme().apply(
      bodyColor: AppColors.espresso,
      displayColor: AppColors.espresso,
    );

    const controlShape = RoundedRectangleBorder(borderRadius: AppRadius.controlAll);
    const buttonSize = Size(64, 48);

    OutlineInputBorder border(Color c, [double w = 1]) => OutlineInputBorder(
      borderRadius: AppRadius.controlAll,
      borderSide: BorderSide(color: c, width: w),
    );

    return ThemeData(
      useMaterial3: true,
      colorScheme: scheme,
      scaffoldBackgroundColor: AppColors.ivory,
      textTheme: baseText.copyWith(
        displaySmall: AppText.display,
        headlineSmall: AppText.h1,
        titleLarge: AppText.h2,
        titleMedium: AppText.h3,
        bodyLarge: AppText.body,
        bodyMedium: AppText.body,
        bodySmall: AppText.caption,
        labelSmall: AppText.overline,
      ),
      splashFactory: InkRipple.splashFactory,
      splashColor: AppColors.ripple,
      highlightColor: Colors.transparent,
      dividerTheme: const DividerThemeData(color: AppColors.sand, thickness: 1, space: 1),
      iconTheme: const IconThemeData(color: AppColors.walnut, size: 22),
      appBarTheme: AppBarTheme(
        backgroundColor: AppColors.ivory,
        foregroundColor: AppColors.espresso,
        elevation: 0,
        scrolledUnderElevation: 0,
        surfaceTintColor: Colors.transparent,
        centerTitle: false,
        titleTextStyle: AppText.h1,
      ),
      filledButtonTheme: FilledButtonThemeData(
        style: FilledButton.styleFrom(
          backgroundColor: AppColors.espresso,
          foregroundColor: AppColors.ivory,
          disabledBackgroundColor: AppColors.sand,
          disabledForegroundColor: AppColors.textSecondary,
          minimumSize: buttonSize,
          shape: controlShape,
          textStyle: AppText.h3,
          animationDuration: AppMotion.fast,
        ).copyWith(overlayColor: const WidgetStatePropertyAll(Color(0x1AFAF7F2))),
      ),
      outlinedButtonTheme: OutlinedButtonThemeData(
        style: OutlinedButton.styleFrom(
          backgroundColor: AppColors.white,
          foregroundColor: AppColors.espresso,
          side: const BorderSide(color: AppColors.sand),
          minimumSize: buttonSize,
          shape: controlShape,
          textStyle: AppText.h3,
        ),
      ),
      textButtonTheme: TextButtonThemeData(
        style: TextButton.styleFrom(
          foregroundColor: AppColors.goldDeep,
          minimumSize: const Size(44, 44),
          shape: controlShape,
          textStyle: AppText.h3.copyWith(fontSize: 14),
        ),
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: AppColors.white,
        contentPadding: const EdgeInsets.symmetric(horizontal: AppSpace.s4, vertical: 14),
        hintStyle: AppText.body.copyWith(color: AppColors.textSecondary),
        prefixIconColor: AppColors.walnut,
        suffixIconColor: AppColors.walnut,
        border: border(AppColors.sand),
        enabledBorder: border(AppColors.sand),
        focusedBorder: border(AppColors.gold, 1.5),
        errorBorder: border(AppColors.error),
        focusedErrorBorder: border(AppColors.error, 1.5),
        disabledBorder: border(AppColors.sand),
        errorStyle: AppText.caption.copyWith(color: AppColors.error),
      ),
      checkboxTheme: CheckboxThemeData(
        shape: const RoundedRectangleBorder(borderRadius: BorderRadius.all(Radius.circular(4))),
        side: const BorderSide(color: AppColors.sand, width: 1.5),
        fillColor: WidgetStateProperty.resolveWith(
          (s) => s.contains(WidgetState.selected) ? AppColors.espresso : AppColors.white,
        ),
        checkColor: const WidgetStatePropertyAll(AppColors.ivory),
      ),
      chipTheme: ChipThemeData(
        backgroundColor: AppColors.white,
        selectedColor: AppColors.espresso,
        disabledColor: AppColors.linen,
        side: const BorderSide(color: AppColors.sand),
        shape: const RoundedRectangleBorder(borderRadius: AppRadius.controlAll),
        showCheckmark: false,
        labelStyle: AppText.body.copyWith(
          fontSize: 14,
          color: WidgetStateColor.resolveWith((s) {
            if (s.contains(WidgetState.selected)) return AppColors.ivory;
            if (s.contains(WidgetState.disabled)) return AppColors.textSecondary;
            return AppColors.espresso;
          }),
        ),
        padding: const EdgeInsets.symmetric(horizontal: AppSpace.s2, vertical: AppSpace.s2),
      ),
      tabBarTheme: TabBarThemeData(
        labelColor: AppColors.espresso,
        unselectedLabelColor: AppColors.textSecondary,
        labelStyle: AppText.h3,
        unselectedLabelStyle: AppText.h3.copyWith(fontWeight: FontWeight.w500),
        indicatorSize: TabBarIndicatorSize.label,
        indicator: const UnderlineTabIndicator(borderSide: BorderSide(color: AppColors.gold, width: 2)),
        dividerColor: AppColors.sand,
        overlayColor: const WidgetStatePropertyAll(AppColors.ripple),
      ),
      radioTheme: RadioThemeData(
        fillColor: WidgetStateProperty.resolveWith(
          (s) => s.contains(WidgetState.selected) ? AppColors.espresso : AppColors.sand,
        ),
      ),
      datePickerTheme: const DatePickerThemeData(
        backgroundColor: AppColors.white,
        surfaceTintColor: Colors.transparent,
        headerBackgroundColor: AppColors.espresso,
        headerForegroundColor: AppColors.ivory,
        shape: RoundedRectangleBorder(borderRadius: AppRadius.cardAll),
      ),
      dialogTheme: DialogThemeData(
        backgroundColor: AppColors.white,
        surfaceTintColor: Colors.transparent,
        shape: const RoundedRectangleBorder(borderRadius: AppRadius.cardAll),
        titleTextStyle: AppText.h2,
        contentTextStyle: AppText.body,
      ),
      bottomSheetTheme: const BottomSheetThemeData(
        backgroundColor: AppColors.white,
        surfaceTintColor: Colors.transparent,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.vertical(top: Radius.circular(AppRadius.sheet)),
        ),
      ),
      snackBarTheme: SnackBarThemeData(
        backgroundColor: AppColors.espresso,
        contentTextStyle: AppText.body.copyWith(color: AppColors.ivory),
        behavior: SnackBarBehavior.floating,
        shape: const RoundedRectangleBorder(borderRadius: AppRadius.controlAll),
      ),
      progressIndicatorTheme: const ProgressIndicatorThemeData(
        color: AppColors.gold,
        linearTrackColor: AppColors.linen,
      ),
      pageTransitionsTheme: const PageTransitionsTheme(
        builders: {
          TargetPlatform.android: _FadeRiseTransitionsBuilder(),
          TargetPlatform.iOS: _FadeRiseTransitionsBuilder(),
        },
      ),
    );
  }
}

/// Chuyển trang: mờ dần + trượt lên 8px, 320ms. Giảm chuyển động → chỉ mờ dần.
class _FadeRiseTransitionsBuilder extends PageTransitionsBuilder {
  const _FadeRiseTransitionsBuilder();

  @override
  Duration get transitionDuration => AppMotion.slow;

  @override
  Duration get reverseTransitionDuration => AppMotion.exit;

  @override
  Widget buildTransitions<T>(
    PageRoute<T> route,
    BuildContext context,
    Animation<double> animation,
    Animation<double> secondaryAnimation,
    Widget child,
  ) {
    final curved = CurvedAnimation(
      parent: animation,
      curve: AppMotion.standard,
      reverseCurve: AppMotion.exitCurve,
    );
    final fade = FadeTransition(opacity: curved, child: child);
    if (AppMotion.reduced(context)) return fade;
    return AnimatedBuilder(
      animation: curved,
      builder: (context, child) =>
          Transform.translate(offset: Offset(0, 8 * (1 - curved.value)), child: child),
      child: fade,
    );
  }
}
