import 'dart:io';

import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';

import '../../core/demo_store.dart';
import '../../core/models.dart';
import '../../core/theme/app_icons.dart';
import '../../core/theme/app_theme.dart';
import '../../core/theme/tokens.dart';
import '../../widgets/bottom_action_bar.dart';
import '../../widgets/labeled_field.dart';

class RequestCreateScreen extends StatefulWidget {
  const RequestCreateScreen({super.key});

  @override
  State<RequestCreateScreen> createState() => _RequestCreateScreenState();
}

class _RequestCreateScreenState extends State<RequestCreateScreen> {
  static const _maxImages = 4;

  final _formKey = GlobalKey<FormState>();
  final _title = TextEditingController();
  final _description = TextEditingController();
  final _picker = ImagePicker();
  RequestCategory? _category;
  final _images = <String>[];
  bool _categoryError = false;
  bool _submitting = false;

  @override
  void dispose() {
    _title.dispose();
    _description.dispose();
    super.dispose();
  }

  Future<void> _pick(ImageSource source) async {
    Navigator.of(context).pop();
    try {
      if (source == ImageSource.gallery) {
        final files = await _picker.pickMultiImage(imageQuality: 80, limit: _maxImages - _images.length);
        setState(() => _images.addAll(files.take(_maxImages - _images.length).map((f) => f.path)));
      } else {
        final file = await _picker.pickImage(source: source, imageQuality: 80);
        if (file != null) setState(() => _images.add(file.path));
      }
    } catch (_) {
      if (!mounted) return;
      ScaffoldMessenger.of(
        context,
      ).showSnackBar(const SnackBar(content: Text('Không mở được ảnh. Vui lòng thử lại.')));
    }
  }

  void _openPickerSheet() {
    showModalBottomSheet<void>(
      context: context,
      showDragHandle: true,
      builder: (context) => SafeArea(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            ListTile(
              leading: const Icon(AppIcons.camera),
              title: Text('Chụp ảnh', style: AppText.body),
              onTap: () => _pick(ImageSource.camera),
            ),
            ListTile(
              leading: const Icon(AppIcons.images),
              title: Text('Chọn từ thư viện', style: AppText.body),
              onTap: () => _pick(ImageSource.gallery),
            ),
            const SizedBox(height: AppSpace.s2),
          ],
        ),
      ),
    );
  }

  Future<void> _submit() async {
    final formOk = _formKey.currentState!.validate();
    setState(() => _categoryError = _category == null);
    if (!formOk || _category == null) return;

    setState(() => _submitting = true);
    await Future.delayed(const Duration(milliseconds: 500)); // TODO: POST /api/requests (multipart)
    DemoStore.addRequest(
      title: _title.text.trim(),
      description: _description.text.trim(),
      category: _category!,
      imagePaths: List.of(_images),
    );
    if (!mounted) return;
    final messenger = ScaffoldMessenger.of(context);
    Navigator.of(context).pop();
    messenger.showSnackBar(const SnackBar(content: Text('Đã gửi phản ánh. Ban quản lý sẽ phản hồi sớm.')));
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text('Gửi phản ánh', style: AppText.h2)),
      body: Form(
        key: _formKey,
        child: ListView(
          padding: const EdgeInsets.fromLTRB(AppSpace.s4, AppSpace.s2, AppSpace.s4, AppSpace.s6),
          children: [
            LabeledField(
              label: 'Danh mục',
              required: true,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Wrap(
                    spacing: AppSpace.s2,
                    runSpacing: AppSpace.s2,
                    children: [
                      for (final c in RequestCategory.values)
                        ChoiceChip(
                          label: Text(c.label),
                          selected: _category == c,
                          onSelected: (_) => setState(() {
                            _category = c;
                            _categoryError = false;
                          }),
                        ),
                    ],
                  ),
                  if (_categoryError) ...[
                    const SizedBox(height: AppSpace.s2),
                    Text('Vui lòng chọn danh mục', style: AppText.caption.copyWith(color: AppColors.error)),
                  ],
                ],
              ),
            ),
            const SizedBox(height: AppSpace.s6),
            LabeledField(
              label: 'Tiêu đề',
              required: true,
              child: TextFormField(
                controller: _title,
                maxLength: 80,
                textInputAction: TextInputAction.next,
                decoration: const InputDecoration(
                  hintText: 'Ví dụ: Vòi sen phòng tắm rò nước',
                  counterText: '',
                ),
                validator: (v) => (v == null || v.trim().length < 5) ? 'Tiêu đề cần ít nhất 5 ký tự' : null,
              ),
            ),
            const SizedBox(height: AppSpace.s4),
            LabeledField(
              label: 'Mô tả chi tiết',
              required: true,
              child: TextFormField(
                controller: _description,
                minLines: 4,
                maxLines: 8,
                decoration: const InputDecoration(hintText: 'Vị trí, thời điểm phát hiện, mức độ ảnh hưởng…'),
                validator: (v) => (v == null || v.trim().length < 10) ? 'Mô tả cần ít nhất 10 ký tự' : null,
              ),
            ),
            const SizedBox(height: AppSpace.s6),
            LabeledField(
              label: 'Ảnh đính kèm (tối đa $_maxImages)',
              child: _ImageGrid(
                images: _images,
                canAdd: _images.length < _maxImages,
                onAdd: _openPickerSheet,
                onRemove: (i) => setState(() => _images.removeAt(i)),
              ),
            ),
          ],
        ),
      ),
      bottomNavigationBar: BottomActionBar(
        child: FilledButton(
          onPressed: _submitting ? null : _submit,
          child: _submitting
              ? const SizedBox(
                  width: 20,
                  height: 20,
                  child: CircularProgressIndicator(strokeWidth: 2, color: AppColors.ivory),
                )
              : const Text('Gửi phản ánh'),
        ),
      ),
    );
  }
}

class _ImageGrid extends StatelessWidget {
  const _ImageGrid({required this.images, required this.canAdd, required this.onAdd, required this.onRemove});

  final List<String> images;
  final bool canAdd;
  final VoidCallback onAdd;
  final ValueChanged<int> onRemove;

  @override
  Widget build(BuildContext context) {
    return GridView.count(
      crossAxisCount: 4,
      shrinkWrap: true,
      padding: EdgeInsets.zero,
      physics: const NeverScrollableScrollPhysics(),
      mainAxisSpacing: AppSpace.s2,
      crossAxisSpacing: AppSpace.s2,
      children: [
        for (var i = 0; i < images.length; i++)
          Stack(
            fit: StackFit.expand,
            children: [
              ClipRRect(
                borderRadius: AppRadius.controlAll,
                child: Image.file(File(images[i]), fit: BoxFit.cover),
              ),
              Positioned(
                top: 2,
                right: 2,
                child: IconButton.filled(
                  tooltip: 'Xóa ảnh',
                  style: IconButton.styleFrom(
                    backgroundColor: AppColors.espresso.withValues(alpha: 0.75),
                    foregroundColor: AppColors.ivory,
                    minimumSize: const Size(28, 28),
                    fixedSize: const Size(28, 28),
                    padding: EdgeInsets.zero,
                  ),
                  iconSize: 16,
                  onPressed: () => onRemove(i),
                  icon: const Icon(AppIcons.close),
                ),
              ),
            ],
          ),
        if (canAdd)
          Material(
            color: AppColors.linen,
            shape: const RoundedRectangleBorder(
              borderRadius: AppRadius.controlAll,
              side: BorderSide(color: AppColors.sand),
            ),
            child: InkWell(
              borderRadius: AppRadius.controlAll,
              onTap: onAdd,
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  const Icon(AppIcons.addImage, size: 24, color: AppColors.walnut),
                  const SizedBox(height: 4),
                  Text('Thêm ảnh', style: AppText.caption.copyWith(fontSize: 11)),
                ],
              ),
            ),
          ),
      ],
    );
  }
}
