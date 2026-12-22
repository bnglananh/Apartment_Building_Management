import 'package:flutter/widgets.dart';
import 'package:lucide_icons_flutter/lucide_icons_300.dart';

/// Bộ icon duy nhất của app: Lucide nét mảnh (~1.5px), đồng bộ với web.
/// Màn hình chỉ dùng icon qua lớp này, không import Lucide trực tiếp.
abstract final class AppIcons {
  // Điều hướng chính
  static const IconData home = LucideIcons300.house;
  static const IconData invoices = LucideIcons300.receiptText;
  static const IconData community = LucideIcons300.users;
  static const IconData utilities = LucideIcons300.layoutGrid;
  static const IconData account = LucideIcons300.userRound;

  // Lối tắt
  static const IconData request = LucideIcons300.wrench;
  static const IconData vehicle = LucideIcons300.car;
  static const IconData guest = LucideIcons300.userPlus;
  static const IconData booking = LucideIcons300.calendarCheck;
  static const IconData declaration = LucideIcons300.clipboardList;
  static const IconData survey = LucideIcons300.chartBar;
  static const IconData election = LucideIcons300.vote;
  static const IconData chat = LucideIcons300.messageCircle;

  // Chung
  static const IconData bell = LucideIcons300.bell;
  static const IconData chevronRight = LucideIcons300.chevronRight;
  static const IconData lock = LucideIcons300.lock;
  static const IconData user = LucideIcons300.user;
  static const IconData eye = LucideIcons300.eye;
  static const IconData eyeOff = LucideIcons300.eyeOff;
  static const IconData building = LucideIcons300.building2;
  static const IconData card = LucideIcons300.creditCard;
  static const IconData empty = LucideIcons300.inbox;
  static const IconData logout = LucideIcons300.logOut;
  static const IconData location = LucideIcons300.mapPin;
  static const IconData alert = LucideIcons300.circleAlert;
  static const IconData add = LucideIcons300.plus;
  static const IconData camera = LucideIcons300.camera;
  static const IconData addImage = LucideIcons300.imagePlus;
  static const IconData images = LucideIcons300.images;
  static const IconData close = LucideIcons300.x;
  static const IconData star = LucideIcons300.star;
  static const IconData check = LucideIcons300.check;
  static const IconData checkCircle = LucideIcons300.circleCheck;
  static const IconData cancelCircle = LucideIcons300.circleX;
  static const IconData clock = LucideIcons300.clock;
  static const IconData calendar = LucideIcons300.calendarDays;
  static const IconData send = LucideIcons300.send;
  static const IconData info = LucideIcons300.info;
  static const IconData trash = LucideIcons300.trash2;
  static const IconData timer = LucideIcons300.timer;
  static const IconData shield = LucideIcons300.shieldCheck;

  // Phòng chat
  static const IconData channel = LucideIcons300.megaphone;
  static const IconData floor = LucideIcons300.layers;
  static const IconData support = LucideIcons300.headset;

  // Xe
  static const IconData motorbike = LucideIcons300.motorbike;
  static const IconData bicycle = LucideIcons300.bike;
  static const IconData electricBike = LucideIcons300.zap;

  // Khách, kê khai, khảo sát, thông báo
  static const IconData idCard = LucideIcons300.idCard;
  static const IconData phone = LucideIcons300.phone;
  static const IconData calendarAdd = LucideIcons300.calendarPlus;
  static const IconData checkIn = LucideIcons300.logIn;
  static const IconData guestDone = LucideIcons300.userCheck;
  static const IconData guestCancelled = LucideIcons300.userX;
  static const IconData bellRing = LucideIcons300.bellRing;
  static const IconData readAll = LucideIcons300.checkCheck;
  static const IconData edit = LucideIcons300.pencil;
  static const IconData removePerson = LucideIcons300.userMinus;
  static const IconData document = LucideIcons300.fileText;
  static const IconData household = LucideIcons300.usersRound;
  static const IconData receipt = LucideIcons300.receipt;
  static const IconData approved = LucideIcons300.clipboardCheck;
  static const IconData history = LucideIcons300.history;
  static const IconData question = LucideIcons300.circleHelp;

  // Tiện ích
  static const IconData gym = LucideIcons300.dumbbell;
  static const IconData pool = LucideIcons300.waves;
  static const IconData bbq = LucideIcons300.flame;
  static const IconData library = LucideIcons300.bookOpen;
}
