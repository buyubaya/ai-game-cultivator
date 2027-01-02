import type { PillDefinition, SectBossDef, SectTaskDifficulty, SectTaskKind } from '../types/story';
import { SKILL_MAP } from './skills';

export const PILLS: PillDefinition[] = [
  {
    id: 'pill_hoi_huyet_tieu',
    name: 'Tiểu Hoàn Đan',
    itemKind: 'pill',
    rarity: 'linh',
    effectType: 'heal_hp_pct',
    value: 35,
    basePrice: 24,
    sectContributionPrice: 18,
    description: 'Dược tính ôn hòa, hồi phục ngay 35% sinh lực tối đa.',
  },
  {
    id: 'pill_hoi_huyet_dai',
    name: 'Đại Hoàn Đan',
    itemKind: 'pill',
    rarity: 'huyen',
    effectType: 'heal_hp_pct',
    value: 75,
    basePrice: 52,
    sectContributionPrice: 38,
    description: 'Linh đan thượng phẩm trị nội thương, hồi phục 75% sinh lực tối đa.',
  },
  {
    id: 'pill_tu_khi',
    name: 'Tụ Khí Đan',
    itemKind: 'pill',
    rarity: 'linh',
    effectType: 'restore_nl_pct',
    value: 70,
    basePrice: 20,
    sectContributionPrice: 16,
    description: 'Bổ sung nhanh 70% nguyên lực tối đa, giúp sẵn sàng cho đại chiến.',
  },
  {
    id: 'pill_tich_linh',
    name: 'Tích Linh Đan',
    itemKind: 'pill',
    rarity: 'linh',
    effectType: 'add_exp',
    value: 45,
    basePrice: 46,
    sectContributionPrice: 34,
    description: 'Ngưng tụ linh khí thiên địa, trực tiếp tăng +45 Tu Vi (chịu ảnh hưởng tư chất).',
  },
  {
    id: 'pill_pha_canh',
    name: 'Phá Cảnh Đan',
    itemKind: 'pill',
    rarity: 'huyen',
    effectType: 'add_exp',
    value: 115,
    basePrice: 108,
    sectContributionPrice: 78,
    description: 'Đan dược trợ tu hiếm có, tăng +115 Tu Vi và hỗ trợ xung kích bình cảnh.',
  },
  {
    id: 'pill_cuong_can',
    name: 'Cường Cân Đan',
    itemKind: 'pill',
    rarity: 'than',
    effectType: 'boost_atk',
    value: 8,
    maxUsesPerRun: 5,
    basePrice: 95,
    description: 'Tôi luyện kinh mạch, tăng vĩnh viễn +8 Công Min/Max (tối đa 5 viên/lượt).',
  },
  {
    id: 'pill_ho_tam',
    name: 'Hộ Tâm Đan',
    itemKind: 'pill',
    rarity: 'than',
    effectType: 'boost_hp_armor',
    value: 55,
    secondaryValue: 8,
    maxUsesPerRun: 5,
    basePrice: 95,
    description: 'Củng cố khí huyết hộ thể, tăng vĩnh viễn +55 HP tối đa và +8 Giáp (tối đa 5 viên/lượt).',
  },
  {
    id: 'talisman_chien_y_20',
    name: 'Chiến Ý Phù (+20% ST)',
    itemKind: 'talisman',
    rarity: 'huyen',
    effectType: 'buff_next_battle_dmg_pct',
    value: 20,
    basePrice: 48,
    sectContributionPrice: 28,
    description: 'Kích hoạt từ Túi trữ vật: tăng +20% tổng sát thương (đánh thường & kỹ năng) trong trận đánh tiếp theo.',
  },
  {
    id: 'talisman_pha_tran_35',
    name: 'Phá Trận Kim Phù (+35% ST)',
    itemKind: 'talisman',
    rarity: 'than',
    effectType: 'buff_next_battle_dmg_pct',
    value: 35,
    basePrice: 88,
    sectContributionPrice: 55,
    description: 'Thần phù trấn phái: kích hoạt để tăng +35% tổng sát thương trong suốt trận đánh tiếp theo.',
  },
];

export const PILL_MAP: Record<string, PillDefinition> = Object.fromEntries(
  PILLS.map((p) => [p.id, p])
);

export const SECT_TREASURY_ITEMS: PillDefinition[] = PILLS.filter(
  (p) => typeof p.sectContributionPrice === 'number' && p.sectContributionPrice > 0
);

export interface SectDifficultyMeta {
  id: SectTaskDifficulty;
  label: string;
  rewardMult: number;
  gearDropChancePct: number;
  pillDropChancePct: number;
  tierDelta: number;
  qualityHint: string;
  textClass: string;
  borderClass: string;
  bgClass: string;
}

export const SECT_TASK_DIFFICULTY_META: Record<SectTaskDifficulty, SectDifficultyMeta> = {
  normal: {
    id: 'normal',
    label: 'Thường',
    rewardMult: 1.0,
    gearDropChancePct: 12,
    pillDropChancePct: 0,
    tierDelta: 0,
    qualityHint: 'Phàm · Linh',
    textClass: 'text-[#5B5244]',
    borderClass: 'border-[#CFC3AA]',
    bgClass: 'bg-[#EFE9DA]/70',
  },
  hard: {
    id: 'hard',
    label: 'Khó',
    rewardMult: 1.5,
    gearDropChancePct: 35,
    pillDropChancePct: 18,
    tierDelta: 0,
    qualityHint: 'Linh · Huyền',
    textClass: 'text-[#1E5C8A]',
    borderClass: 'border-[#3B7FB8]/60',
    bgClass: 'bg-[#E4EFF8]/60',
  },
  danger: {
    id: 'danger',
    label: 'Hiểm',
    rewardMult: 2.1,
    gearDropChancePct: 65,
    pillDropChancePct: 35,
    tierDelta: 1,
    qualityHint: 'Huyền · Địa',
    textClass: 'text-[#9A5B13]',
    borderClass: 'border-gold/70',
    bgClass: 'bg-[#FAF1DA]/80',
  },
  extreme: {
    id: 'extreme',
    label: 'Tuyệt Mật',
    rewardMult: 2.85,
    gearDropChancePct: 92,
    pillDropChancePct: 60,
    tierDelta: 2,
    qualityHint: 'Địa · Thiên',
    textClass: 'text-[#A32222]',
    borderClass: 'border-[#C83737]/65',
    bgClass: 'bg-[#FBE6E6]/65',
  },
};

export interface SectTaskTemplate {
  key: string;
  title: string;
  description: string;
  kind: SectTaskKind;
  expBase: number;
  stoneBase: number;
  contribution: number;
  enemyTierOffset?: number;
  checkStat?: 'body' | 'spirit';
}

export const EXTRA_SECT_MISSION_TEMPLATES: SectTaskTemplate[] = [
  {
    key: 'courier_secret',
    title: 'Hộ tống mật thư tông môn',
    description: 'Đưa ngọc giản mật lệnh đến phân đà lân cận an toàn đúng hẹn.',
    kind: 'errand',
    expBase: 36,
    stoneBase: 26,
    contribution: 18,
    checkStat: 'body',
  },
  {
    key: 'array_repair',
    title: 'Gia cố hộ sơn đại trận',
    description: 'Dùng linh lực khôi phục mắt trận bị rạn nứt ở sườn núi.',
    kind: 'errand',
    expBase: 40,
    stoneBase: 24,
    contribution: 19,
    checkStat: 'spirit',
  },
  {
    key: 'mine_patrol',
    title: 'Tuần tra mỏ linh thạch',
    description: 'Ngăn chặn tán tu và yêu thú lẻn vào khai thác trộm quặng mạch.',
    kind: 'combat',
    expBase: 52,
    stoneBase: 36,
    contribution: 26,
    enemyTierOffset: 0,
  },
  {
    key: 'relic_escort',
    title: 'Trấn thủ cổ tích mới mở',
    description: 'Đẩy lui kẻ dòm ngó cổ động vừa phát lộ trong địa bàn tông môn.',
    kind: 'combat',
    expBase: 60,
    stoneBase: 40,
    contribution: 30,
    enemyTierOffset: 1,
  },
];

export interface SectProfile {
  sectId: string;
  motto: string;
  schoolLabel: string;
  taskTemplates: SectTaskTemplate[];
  bosses: SectBossDef[];
}

function skillLabel(skillId: string): string {
  return SKILL_MAP[skillId]?.viName || skillId;
}

function makeBoss(
  sectId: string,
  order: number,
  name: string,
  title: string,
  description: string,
  realmReq: number,
  tierOffset: number,
  unlockSkillId: string,
  rewardExp: number,
  rewardStones: number,
  rewardContribution: number
): SectBossDef {
  return {
    id: `${sectId}_boss_${order}`,
    sectId,
    order,
    name,
    title,
    description,
    realmReq,
    tierOffset,
    unlockSkillId,
    unlockSkillName: skillLabel(unlockSkillId),
    rewardExp,
    rewardStones,
    rewardContribution,
  };
}

export const SECT_PROFILES: Record<string, SectProfile> = {
  sect_thuong_hoi: {
    sectId: 'sect_thuong_hoi',
    motto: 'Tài nguyên thông thiên, lấy thương nhập đạo.',
    schoolLabel: 'Thương Đạo · Khí Cụ',
    taskTemplates: [
      { key: 'escort', title: 'Áp tiêu linh thạch', description: 'Hộ tống đoàn thương xa qua hẻm núi an toàn.', kind: 'errand', expBase: 26, stoneBase: 28, contribution: 15, checkStat: 'body' },
      { key: 'appraise', title: 'Giám định cổ khí', description: 'Phân loại pháp khí thu mua tại kho báu thương hội.', kind: 'errand', expBase: 30, stoneBase: 22, contribution: 14, checkStat: 'spirit' },
      { key: 'bandit', title: 'Trấn áp kiếp tiêu', description: 'Đánh lui toán sơn tặc định cướp hàng hóa thương hội.', kind: 'combat', expBase: 40, stoneBase: 34, contribution: 22, enemyTierOffset: 0 },
      { key: 'auction', title: 'Thủ vệ đấu giá hội', description: 'Ngăn chặn kẻ gây rối tại sảnh đấu giá Vạn Kim.', kind: 'combat', expBase: 44, stoneBase: 38, contribution: 24, enemyTierOffset: 1 },
    ],
    bosses: [
      makeBoss('sect_thuong_hoi', 1, 'Chấp Sự Kim Toán', 'Thủ vệ Kim Khố', 'Khảo nghiệm bản lĩnh áp tiêu và ám khí cận chiến.', 0, 0, 'bomb', 55, 45, 45),
      makeBoss('sect_thuong_hoi', 2, 'Đại Chưởng Quỹ', 'Trưởng lão Thương Hội', 'Vượt qua trận pháp hộ khố để lĩnh ngộ bí thuật thoát thân.', 2, 1, 'substitution', 110, 90, 80),
    ],
  },
  sect_van_lam: {
    sectId: 'sect_van_lam',
    motto: 'Kiếm ý như gió lướt tầng mây, xuất chiêu tựa lưu vân.',
    schoolLabel: 'Phong Hệ · Thân Pháp',
    taskTemplates: [
      { key: 'patrol', title: 'Tuần tra Vân Lam Sơn', description: 'Dò xét ngoại vi sơn môn, giữ yên bờ cõi.', kind: 'errand', expBase: 32, stoneBase: 18, contribution: 15, checkStat: 'body' },
      { key: 'wind_drill', title: 'Luyện phong kiếm thức', description: 'Khắc họa kiếm ngân theo gió trên vách đá.', kind: 'errand', expBase: 38, stoneBase: 16, contribution: 16, checkStat: 'body' },
      { key: 'sparring', title: 'Tỷ thí nội môn đệ tử', description: 'Giao đấu với sư huynh ngoại viện để kiểm chứng kiếm pháp.', kind: 'combat', expBase: 48, stoneBase: 26, contribution: 24, enemyTierOffset: 0 },
      { key: 'rogue', title: 'Truy kích tán tu xâm nhập', description: 'Đuổi bắt kẻ lén dòm ngó Kiếm Các Vân Lam.', kind: 'combat', expBase: 54, stoneBase: 30, contribution: 28, enemyTierOffset: 1 },
    ],
    bosses: [
      makeBoss('sect_van_lam', 1, 'Phong Kiếm Trưởng Lão', 'Trưởng lão Ngoại Viện', 'Khảo nghiệm tốc độ thân pháp của đệ tử nhập môn.', 1, 0, 'quickstep', 70, 40, 50),
      makeBoss('sect_van_lam', 2, 'Vân Lam Hộ Pháp', 'Đại Hộ Pháp', 'Vượt qua cuồng phong kiếm trận để lĩnh ngộ Liệt Phong Chưởng.', 2, 1, 'gale_palm', 120, 75, 85),
      makeBoss('sect_van_lam', 3, 'Vân Lam Tông Chủ', 'Chưởng Môn Vân Lam', 'Đỉnh cao Phong Đạo — mở khóa Phong Bạo Trận trấn phái.', 4, 2, 'windstorm_array', 200, 120, 140),
    ],
  },
  sect_loi_uyen: {
    sectId: 'sect_loi_uyen',
    motto: 'Thân tôi trong thiên lôi, nhất kích đoạt tiên cơ.',
    schoolLabel: 'Lôi Hệ · Bạo Kích',
    taskTemplates: [
      { key: 'thunder_absorb', title: 'Hấp thu tàn lôi', description: 'Ngồi thiền dưới Lôi Trì rèn luyện tốc độ phản xạ.', kind: 'errand', expBase: 36, stoneBase: 18, contribution: 16, checkStat: 'body' },
      { key: 'pillar', title: 'Tu sửa trụ dẫn lôi', description: 'Khắc lại phù văn trên các cột thu lôi quanh đỉnh núi.', kind: 'errand', expBase: 32, stoneBase: 24, contribution: 15, checkStat: 'spirit' },
      { key: 'trial', title: 'Đánh bại Lôi Khôi Lỗi', description: 'Phá hủy khôi lỗi mang điện lực ở Thử Luyện Đài.', kind: 'combat', expBase: 52, stoneBase: 28, contribution: 25, enemyTierOffset: 0 },
      { key: 'beast', title: 'Thu phục Lôi Báo hoang', description: 'Khuất phục yêu thú nhiễm lôi lực ngoài hẻm núi.', kind: 'combat', expBase: 58, stoneBase: 32, contribution: 28, enemyTierOffset: 1 },
    ],
    bosses: [
      makeBoss('sect_loi_uyen', 1, 'Lôi Đường Chấp Sự', 'Hộ pháp Lôi Trì', 'Chịu đựng thiên lôi giáng xuống để mở khóa Lôi Giáng.', 1, 0, 'thunderfall', 75, 45, 50),
      makeBoss('sect_loi_uyen', 2, 'Tử Điện Trưởng Lão', 'Trưởng lão Lôi Uyên', 'Đấu tốc độ và bạo kích để nhận Lôi Thiết.', 3, 1, 'chidori', 135, 80, 90),
      makeBoss('sect_loi_uyen', 3, 'Lôi Uyên Sơn Chủ', 'Chí Tôn Lôi Đạo', 'Vượt qua cực hạn tốc độ — truyền thụ Phi Lôi Thần.', 5, 2, 'flying_thunder_god', 230, 140, 150),
    ],
  },
  sect_phu_su: {
    sectId: 'sect_phu_su',
    motto: 'Nhất bút định càn khôn, phù ấn trấn sơn hà.',
    schoolLabel: 'Thổ · Phong Ấn',
    taskTemplates: [
      { key: 'inscribe', title: 'Vẽ bùa hộ mệnh', description: 'Chế tác phù lục cấp thấp cung cấp cho công hội.', kind: 'errand', expBase: 34, stoneBase: 24, contribution: 16, checkStat: 'spirit' },
      { key: 'array', title: 'Kiểm tra đại trận hội', description: 'Bổ sung linh thạch vào mắt trận bảo vệ tháp phù.', kind: 'errand', expBase: 36, stoneBase: 20, contribution: 15, checkStat: 'spirit' },
      { key: 'golem', title: 'Khảo nghiệm Thạch Khôi', description: 'Chiến thắng khôi lỗi đá trong phòng thí luyện phù ấn.', kind: 'combat', expBase: 50, stoneBase: 30, contribution: 24, enemyTierOffset: 0 },
      { key: 'rogue_mage', title: 'Thanh trừng tà phù sư', description: 'Bắt giữ kẻ dùng cấm phù hại người.', kind: 'combat', expBase: 56, stoneBase: 34, contribution: 28, enemyTierOffset: 1 },
    ],
    bosses: [
      makeBoss('sect_phu_su', 1, 'Thủ Tháp Phù Sư', 'Giám viện Phù Tháp', 'Thử thách khả năng phá giải Thổ Bích hộ thân.', 1, 0, 'mud_wall', 75, 45, 50),
      makeBoss('sect_phu_su', 2, 'Hội Trưởng Phù Sư', 'Đại Tông Sư Phù Đạo', 'Vượt qua Thổ Lao giam cầm để lĩnh ngộ bí pháp.', 3, 1, 'earth_prison', 140, 90, 95),
    ],
  },
  sect_dao_tong: {
    sectId: 'sect_dao_tong',
    motto: 'Căn cơ bất động như Thái Sơn, đạo tâm thuần khiết.',
    schoolLabel: 'Chính Đạo · Hộ Thể',
    taskTemplates: [
      { key: 'scripture', title: 'Chép kinh tại Tàng Kinh Các', description: 'Lĩnh hội đạo vận từ cổ tịch của Đạo Tông.', kind: 'errand', expBase: 44, stoneBase: 18, contribution: 18, checkStat: 'spirit' },
      { key: 'herb_guard', title: 'Canh giữ Dược Viên', description: 'Chăm sóc linh thảo nghìn năm tại hậu sơn.', kind: 'errand', expBase: 38, stoneBase: 26, contribution: 16, checkStat: 'body' },
      { key: 'arena', title: 'Luận võ Đạo Đài', description: 'So tài căn cơ cùng đệ tử tinh anh Đạo Tông.', kind: 'combat', expBase: 60, stoneBase: 32, contribution: 28, enemyTierOffset: 0 },
      { key: 'demon_scout', title: 'Diệt trinh sát Ma Đạo', description: 'Ngăn chặn gián điệp thâm nhập dãy núi Đạo Tông.', kind: 'combat', expBase: 68, stoneBase: 36, contribution: 32, enemyTierOffset: 1 },
    ],
    bosses: [
      makeBoss('sect_dao_tong', 1, 'Kinh Các Thủ Tọa', 'Thủ Tọa Tàng Kinh Các', 'Kiểm tra định lực hộ thân để mở khóa Kỳ Đảo.', 2, 0, 'prayer', 100, 60, 65),
      makeBoss('sect_dao_tong', 2, 'Chấp Pháp Trưởng Lão', 'Trưởng lão Chấp Pháp', 'Đánh bại chưởng pháp thuần dương để lĩnh ngộ Bát Quái Chưởng.', 3, 1, 'eight_trigram_palm', 165, 95, 110),
      makeBoss('sect_dao_tong', 3, 'Đạo Tông Chưởng Giáo', 'Đại Tông Sư Chính Đạo', 'Vượt qua ngũ hành phong tỏa, nhận Ngũ Hành Phong Ấn.', 5, 2, 'five_element_seal', 260, 150, 170),
    ],
  },
  sect_hoa_tong: {
    sectId: 'sect_hoa_tong',
    motto: 'Diệu thủ hồi xuân, nhất đan độ thương sinh.',
    schoolLabel: 'Y Thuật · Sinh Lực',
    taskTemplates: [
      { key: 'alchemy', title: 'Canh lửa luyện đan', description: 'Điều hòa hỏa hầu luyện chế linh đan cho tông môn.', kind: 'errand', expBase: 42, stoneBase: 24, contribution: 18, checkStat: 'spirit' },
      { key: 'gather', title: 'Hái Linh Hoa trên vách đá', description: 'Thu thập dược liệu quý dưới màn sương sớm.', kind: 'errand', expBase: 38, stoneBase: 28, contribution: 17, checkStat: 'body' },
      { key: 'poison_beast', title: 'Trừ độc thú trong cốc', description: 'Thanh tẩy yêu thú nhiễm chướng khí quanh Bách Hoa Cốc.', kind: 'combat', expBase: 58, stoneBase: 32, contribution: 26, enemyTierOffset: 0 },
      { key: 'thief', title: 'Truy đuổi kẻ trộm đan', description: 'Thu hồi bình linh đan bị đánh cắp.', kind: 'combat', expBase: 64, stoneBase: 38, contribution: 30, enemyTierOffset: 1 },
    ],
    bosses: [
      makeBoss('sect_hoa_tong', 1, 'Dược Đường Trưởng Lão', 'Đan Sư Hoa Tông', 'Khảo nghiệm sức bền sinh lực để truyền thụ Hồi Xuân Chưởng.', 2, 0, 'mystical_palm', 100, 60, 65),
      makeBoss('sect_hoa_tong', 2, 'Bách Hoa Tiên Tử', 'Phó Tông Chủ Hoa Tông', 'Vượt qua hồi phục bền bỉ để lĩnh ngộ Dự Trị Liệu.', 3, 1, 'pre_healing', 165, 95, 110),
      makeBoss('sect_hoa_tong', 3, 'Hoa Tông Thái Thượng', 'Thái Thượng Trưởng Lão', 'Chí cao y đạo — mở khóa Tạo Hóa Hồi Sinh.', 6, 2, 'creation_rebirth', 320, 180, 200),
    ],
  },
  sect_am_khoi: {
    sectId: 'sect_am_khoi',
    motto: 'Lấy thi cốt làm khôi lỗi, lấy tà ấn trấn linh hồn.',
    schoolLabel: 'Khôi Lỗi · Độc Ám',
    taskTemplates: [
      { key: 'refine', title: 'Tôi luyện khôi lỗi đồng', description: 'Khắc phù điều khiển lên bộ giáp khôi lỗi.', kind: 'errand', expBase: 42, stoneBase: 24, contribution: 18, checkStat: 'spirit' },
      { key: 'bone', title: 'Thu thập âm thạch', description: 'Khai thác khoáng thạch ẩn chứa âm khí trong địa đạo.', kind: 'errand', expBase: 36, stoneBase: 30, contribution: 17, checkStat: 'body' },
      { key: 'puppet_duel', title: 'Khảo nghiệm Thiết Khôi', description: 'Phá giải trận khôi lỗi trong mật thất Âm Khôi Tông.', kind: 'combat', expBase: 60, stoneBase: 34, contribution: 28, enemyTierOffset: 0 },
      { key: 'intruder', title: 'Săn lùng chính đạo thám tử', description: 'Tiêu diệt kẻ đột nhập vào âm cung.', kind: 'combat', expBase: 68, stoneBase: 38, contribution: 32, enemyTierOffset: 1 },
    ],
    bosses: [
      makeBoss('sect_am_khoi', 1, 'Thiết Khôi Chấp Sự', 'Quản ngục Âm Cung', 'Đấu với thuật điều khiển khôi lỗi để mở khóa Khôi Lỗi.', 2, 0, 'puppet', 105, 65, 70),
      makeBoss('sect_am_khoi', 2, 'Độc Sát Hộ Pháp', 'Tả Hộ Pháp Âm Khôi', 'Phá bẫy ám khí để lĩnh ngộ Cạm Bẫy.', 3, 1, 'snared', 170, 100, 110),
      makeBoss('sect_am_khoi', 3, 'Âm Khôi Tông Chủ', 'Tông Chủ Hắc Đạo', 'Vượt qua Thiên Chi Chú Ấn để khống chế cấm thuật.', 5, 2, 'cursed_seal', 260, 155, 170),
    ],
  },
  sect_bac_linh: {
    sectId: 'sect_bac_linh',
    motto: 'Học viện Bắc Linh tụ anh tài, linh trận phá vạn pháp.',
    schoolLabel: 'Thủy · Lôi Trận',
    taskTemplates: [
      { key: 'lecture', title: 'Nghe giảng Linh Trận đồ', description: 'Tham dự đại hội giảng đạo tại quảng trường Bắc Linh.', kind: 'errand', expBase: 48, stoneBase: 22, contribution: 20, checkStat: 'spirit' },
      { key: 'tower', title: 'Tu bổ Tháp Tụ Linh', description: 'Ổn định dòng linh lực chảy qua tháp trung tâm.', kind: 'errand', expBase: 44, stoneBase: 28, contribution: 18, checkStat: 'spirit' },
      { key: 'ranking', title: 'Khiêu chiến Bắc Linh Bảng', description: 'Tranh hạng với cao thủ nội viện trên Thiên Bảng.', kind: 'combat', expBase: 72, stoneBase: 40, contribution: 32, enemyTierOffset: 0 },
      { key: 'black_dragon', title: 'Ngăn chặn Hắc Long Hội', description: 'Đánh tan phe phá hoại quanh địa giới Bắc Linh.', kind: 'combat', expBase: 80, stoneBase: 44, contribution: 36, enemyTierOffset: 1 },
    ],
    bosses: [
      makeBoss('sect_bac_linh', 1, 'Thủ Tịch Nội Viện', 'Đệ nhất Bắc Linh Bảng', 'So tài băng kiếm sắc bén để mở khóa Băng Tinh Kiếm.', 3, 0, 'crystal_blade', 145, 85, 95),
      makeBoss('sect_bac_linh', 2, 'Trận Pháp Viện Trưởng', 'Viện Trưởng Bắc Linh', 'Vượt qua Lôi Từ Thuẫn hộ thân để tiếp nhận tuyệt kỹ.', 4, 1, 'static_field', 210, 120, 130),
      makeBoss('sect_bac_linh', 3, 'Bắc Linh Thái Đẩu', 'Thái Thượng Viện Chủ', 'Lĩnh ngộ Loa Toàn Hoàn từ linh lực cô đặc cực hạn.', 5, 2, 'rasengan', 290, 170, 185),
    ],
  },
  sect_yeu_cung: {
    sectId: 'sect_yeu_cung',
    motto: 'Nhục thân xưng vương, khí huyết ngập trời.',
    schoolLabel: 'Thể Thuật · Bạo Lực',
    taskTemplates: [
      { key: 'blood_bath', title: 'Tắm Huyết Trì rèn cốt', description: 'Hấp thu tinh huyết yêu thú để cường hóa gân xương.', kind: 'errand', expBase: 50, stoneBase: 22, contribution: 20, checkStat: 'body' },
      { key: 'hunt', title: 'Săn bắt hung thú cổ lâm', description: 'Mang chiến lợi phẩm về cống nạp cho Yêu Thú Vương Đình.', kind: 'combat', expBase: 74, stoneBase: 42, contribution: 34, enemyTierOffset: 0 },
      { key: 'duel', title: 'Thách đấu Hổ Tướng quân', description: 'Khẳng định sức mạnh tuyệt đối trước các yêu tướng.', kind: 'combat', expBase: 84, stoneBase: 48, contribution: 38, enemyTierOffset: 1 },
    ],
    bosses: [
      makeBoss('sect_yeu_cung', 1, 'Hùng Sư Yêu Tướng', 'Tướng quân Hộ Vệ', 'Chống đỡ quyền cước mãnh liệt để mở khóa Liên Hoa.', 3, 0, 'lotus_skill', 150, 90, 100),
      makeBoss('sect_yeu_cung', 2, 'Kim Cương Yêu Vương', 'Đại Trưởng Lão Yêu Đình', 'Đánh bại Quái Lực chấn thiên để kế thừa chiêu thức.', 4, 1, 'great_strength', 225, 130, 140),
      makeBoss('sect_yeu_cung', 3, 'Thiên Yêu Hoàng', 'Chí Tôn Yêu Đình', 'Khai mở Bát Môn Độn Giáp bằng ý chí bất khuất.', 6, 2, 'eight_inner_gates', 340, 195, 210),
    ],
  },
  sect_hon_dien: {
    sectId: 'sect_hon_dien',
    motto: 'Hồn phách làm môi, cấm thuật định sinh tử.',
    schoolLabel: 'Ảo · Cấm Phong Ấn',
    taskTemplates: [
      { key: 'soul_refine', title: 'Luyện hóa u hồn', description: 'Rèn luyện thần thức trong Vạn Hồn Phiên.', kind: 'errand', expBase: 62, stoneBase: 32, contribution: 24, checkStat: 'spirit' },
      { key: 'capture', title: 'Truy bắt linh hồn dị hỏa', description: 'Đoạt lấy tàn hồn cường giả lẩn trốn.', kind: 'combat', expBase: 92, stoneBase: 54, contribution: 40, enemyTierOffset: 0 },
      { key: 'purge', title: 'Thanh trừng kẻ phản bội', description: 'Xử lý tôn giả định đào tẩu khỏi Hồn Điện.', kind: 'combat', expBase: 105, stoneBase: 60, contribution: 46, enemyTierOffset: 1 },
    ],
    bosses: [
      makeBoss('sect_hon_dien', 1, 'Hắc Bạch Tôn Giả', 'Tôn Giả Hồn Điện', 'Vượt qua huyễn cảnh đoạt mệnh để mở khóa Tử Vong Huyễn Cảnh.', 4, 0, 'death_mirage', 210, 125, 135),
      makeBoss('sect_hon_dien', 2, 'Hồn Điện Hộ Pháp', 'Đại Hộ Pháp', 'Kháng cự Thi Quỷ Phong Tận — đoạt quyền sử dụng cấm ấn.', 5, 1, 'dead_demon_seal', 300, 175, 190),
      makeBoss('sect_hon_dien', 3, 'Hồn Thiên Điện Chủ', 'Điện Chủ Hồn Điện', 'Vượt qua ảo ảnh cải tử hoàn sinh — mở khóa Y Tà Na Kỳ.', 7, 2, 'izanagi', 440, 260, 280),
    ],
  },
  sect_viem_minh: {
    sectId: 'sect_viem_minh',
    motto: 'Dị Hỏa phần thiên, vạn hỏa quy tông.',
    schoolLabel: 'Hỏa Đạo · Dị Hỏa',
    taskTemplates: [
      { key: 'fire_cult', title: 'Tĩnh tọa Hỏa Mạch', description: 'Thuần hóa hỏa khí trong địa tâm Viêm Minh.', kind: 'errand', expBase: 76, stoneBase: 38, contribution: 28, checkStat: 'spirit' },
      { key: 'forge', title: 'Rèn Binh Khí Dị Hỏa', description: 'Dẫn linh hỏa giúp trưởng lão đúc thần binh.', kind: 'errand', expBase: 70, stoneBase: 48, contribution: 26, checkStat: 'body' },
      { key: 'guardian', title: 'Thí luyện Hỏa Linh Vệ', description: 'Giao chiến với hỏa linh bảo vệ cổ đàn.', kind: 'combat', expBase: 112, stoneBase: 66, contribution: 48, enemyTierOffset: 0 },
    ],
    bosses: [
      makeBoss('sect_viem_minh', 1, 'Xích Viêm Trưởng Lão', 'Trưởng Lão Hỏa Đường', 'Chống chịu hỏa diễm bùng nổ để nhận Tán Hỏa Liên.', 5, 0, 'balsam', 280, 165, 180),
      makeBoss('sect_viem_minh', 2, 'Phần Thiên Hộ Pháp', 'Hộ Pháp Dị Hỏa', 'Thiêu đốt khí huyết đối công — mở khóa Phần Huyết Quyết.', 6, 1, 'bloodboil', 380, 220, 240),
      makeBoss('sect_viem_minh', 3, 'Viêm Đế Hư Ảnh', 'Minh Chủ Viêm Minh', 'Chinh phục hắc hỏa bất diệt — lĩnh ngộ Thiên Chiếu.', 7, 2, 'amaterasu', 500, 300, 320),
    ],
  },
  sect_vu_minh: {
    sectId: 'sect_vu_minh',
    motto: 'Võ ý bất diệt, huyết chiến dị ma.',
    schoolLabel: 'Thủy Thổ · Phá Trận',
    taskTemplates: [
      { key: 'defense', title: 'Tuần phòng biên ải Dị Ma', description: 'Gia cố phòng tuyến chống lại ma khí xâm thực.', kind: 'errand', expBase: 94, stoneBase: 46, contribution: 34, checkStat: 'body' },
      { key: 'vanguard', title: 'Tiêu diệt Dị Ma Tiên Phong', description: 'Xuất kích đánh tan đội tiền tiêu của Dị Ma Tộc.', kind: 'combat', expBase: 138, stoneBase: 82, contribution: 56, enemyTierOffset: 0 },
      { key: 'general', title: 'Trảm Dị Ma Tướng', description: 'Hạ gục ma tướng đang tập kết quân lực.', kind: 'combat', expBase: 155, stoneBase: 92, contribution: 64, enemyTierOffset: 1 },
    ],
    bosses: [
      makeBoss('sect_vu_minh', 1, 'Trấn Biên Đại Tướng', 'Tướng Quân Võ Minh', 'Đánh bại thủy thế cuồn cuộn để nhận Đại Bộc Bố.', 6, 0, 'giant_waterfall', 360, 210, 220),
      makeBoss('sect_vu_minh', 2, 'Võ Minh Phó Chủ', 'Phó Minh Chủ', 'Phá vỡ Thổ Lưu Hà giam hãm, lĩnh ngộ trọng thuật.', 7, 1, 'great_mud_river', 460, 270, 290),
      makeBoss('sect_vu_minh', 3, 'Võ Tổ Hư Ảnh', 'Minh Chủ Võ Minh', 'Đoạt lấy Vĩ Thú Chi Tâm khuếch đại toàn thân.', 8, 2, 'tailed_beast_heart', 620, 360, 380),
    ],
  },
  sect_dai_thien: {
    sectId: 'sect_dai_thien',
    motto: 'Chí cao vô thượng, lưu danh Thương Khung Bảng.',
    schoolLabel: 'Chí Tôn · Cấm Quyển',
    taskTemplates: [
      { key: 'palace', title: 'Tham ngộ Thương Khung Bia', description: 'Cảm ứng khí tức chí tôn khắc trên bia đá cổ.', kind: 'errand', expBase: 135, stoneBase: 70, contribution: 48, checkStat: 'spirit' },
      { key: 'warden', title: 'Trấn áp Vực Ngoại Tà Tướng', description: 'Diệt trừ tà ma ngoài ranh giới Đại Thiên Cung.', kind: 'combat', expBase: 195, stoneBase: 115, contribution: 78, enemyTierOffset: 0 },
      { key: 'trial_supreme', title: 'Khảo nghiệm Thiên Cung Vệ', description: 'Giao đấu với kim giáp thiên vệ trấn giữ đại điện.', kind: 'combat', expBase: 225, stoneBase: 135, contribution: 90, enemyTierOffset: 1 },
    ],
    bosses: [
      makeBoss('sect_dai_thien', 1, 'Thiên Cung Thủ Vệ', 'Kim Giáp Tôn Giả', 'Khảo nghiệm sát chiêu tịch dương — mở khóa Tịch Dương.', 8, 0, 'sunset', 560, 320, 350),
      makeBoss('sect_dai_thien', 2, 'Thương Khung Trưởng Lão', 'Thủ Tọa Đại Thiên', 'Đánh bại thủy ba xuyên giáp để lĩnh ngộ Thủy Ba Bạo.', 9, 1, 'water_colliding_wave', 720, 420, 450),
    ],
  },
};

export function getSectProfile(sectId: string): SectProfile {
  return SECT_PROFILES[sectId] || SECT_PROFILES.sect_thuong_hoi;
}
