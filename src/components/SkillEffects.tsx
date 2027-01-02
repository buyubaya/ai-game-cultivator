import React from 'react';
import { PET_BLOCK_FX_CONFIG, PetBlockBarrierEffect } from './pets/PetBlockEffect';

export interface ActiveSkillEffect {
  id: number;
  skillId: string;
  casterSide: 'player' | 'enemy';
  expiresAt: number;
}

export interface SkillEffectMeta {
  skillId: string;
  label: string;
  durationMs: number;
  targetMode: 'self' | 'enemy';
  sampleTag?: string;
  note: string;
}

export const SKILL_EFFECT_META: Record<string, SkillEffectMeta> = {
  fireball: {
    skillId: 'fireball',
    label: 'Viêm Cầu',
    durationMs: 840,
    targetMode: 'enemy',
    sampleTag: 'Bỏng',
    note: 'Cầu lửa tầm xa bay thẳng từ tay người thi triển tới ngực đối thủ, nổ tia lửa và để lại tàn tro Bỏng cục bộ.',
  },
  balsam: {
    skillId: 'balsam',
    label: 'Tán Hỏa Liên',
    durationMs: 920,
    targetMode: 'enemy',
    sampleTag: 'Bỏng',
    note: 'Phản công phóng liền 3 tia hoa lửa nhỏ bay thẳng lệch nhịp tới mục tiêu, bùng tia lửa nhỏ tại từng điểm trúng.',
  },
  bloodboil: {
    skillId: 'bloodboil',
    label: 'Phần Huyết Quyết',
    durationMs: 960,
    targetMode: 'self',
    sampleTag: '+Tỉ lệ chiêu',
    note: 'Ấn huyết đỏ thẫm bung dưới chân, hai dải huyết khí cuộn lên hai bên sườn và giọt lửa huyết bốc lên quanh người thi triển.',
  },
  sunset: {
    skillId: 'sunset',
    label: 'Tịch Dương',
    durationMs: 980,
    targetMode: 'self',
    sampleTag: '×2 Ngũ hành',
    note: 'Vành mặt trời hoàng hôn dâng lên sau lưng người thi triển cùng hai nét chân trời vàng hổ phách và bụi sáng.',
  },
  mist_hide: {
    skillId: 'mist_hide',
    label: 'Vụ Ẩn',
    durationMs: 1000,
    targetMode: 'self',
    sampleTag: 'Miễn Bỏng',
    note: 'Ba lớp sương xanh nhạt lướt ngang thân dưới người thi triển cùng giọt sương nổi, giữ rõ mặt và thanh máu.',
  },
  giant_waterfall: {
    skillId: 'giant_waterfall',
    label: 'Đại Bộc Bố',
    durationMs: 940,
    targetMode: 'enemy',
    sampleTag: 'Choáng',
    note: 'Con sóng thủy mặc khổng lồ cuộn trào từ phe thi triển lao thẳng tới đập sập vào đối thủ, tung bọt và vòng sóng dưới chân.',
  },
  crystal_blade: {
    skillId: 'crystal_blade',
    label: 'Băng Tinh Kiếm',
    durationMs: 900,
    targetMode: 'enemy',
    sampleTag: 'Đóng băng',
    note: 'Thanh băng kiếm mảnh phóng thẳng tới ngực đối thủ rồi đóng băng mục tiêu thành khối tinh thể mực lam cho tới khi băng vỡ.',
  },
  prayer: {
    skillId: 'prayer',
    label: 'Kỳ Đảo',
    durationMs: 1000,
    targetMode: 'self',
    sampleTag: 'Bất tử',
    note: 'Vòng hộ thuẫn nước ngọc trong suốt bao quanh người thi triển với gợn sóng và giọt châu bay lên.',
  },
  great_mud_river: {
    skillId: 'great_mud_river',
    label: 'Thổ Lưu Hà',
    durationMs: 980,
    targetMode: 'enemy',
    sampleTag: 'Làm chậm',
    note: 'Dòng sông bùn nâu sẫm trải rộng ngay trên mặt đất dưới chân đối thủ kèm vòng xoáy và bọt bùn trồi lên.',
  },
  detonating_clay: {
    skillId: 'detonating_clay',
    label: 'Đất Sét Nổ',
    durationMs: 960,
    targetMode: 'enemy',
    sampleTag: 'Gài nổ',
    note: 'Đồng hồ kim nền vàng cát mờ nằm cố định giữa người mục tiêu, kim đỏ quay hết 1 vòng thì nứt vỡ và phát nổ tại đúng vị trí đó.',
  },
  earth_prison: {
    skillId: 'earth_prison',
    label: 'Thổ Lao',
    durationMs: 1000,
    targetMode: 'enemy',
    sampleTag: 'Hút linh lực',
    note: 'Bốn trụ đá trồi lên khóa hai bên chân đối thủ đồng thời rút hai tia linh lực xanh về phía người thi triển.',
  },
  mud_wall: {
    skillId: 'mud_wall',
    label: 'Thổ Bích',
    durationMs: 940,
    targetMode: 'self',
    sampleTag: 'Phản cận chiến',
    note: 'Tường đất đá cao ngang đầu dựng chắn ngay trước mặt người thi triển kèm vòng sóng phản đòn khi va chạm.',
  },
  thunderfall: {
    skillId: 'thunderfall',
    label: 'Lôi Giáng',
    durationMs: 780,
    targetMode: 'enemy',
    sampleTag: 'Tê liệt',
    note: 'Một tia sét tím-trắng gọn giáng thẳng từ trên đầu xuống ngực đối thủ, nổ vòng điện nhỏ dưới chân.',
  },
  chidori: {
    skillId: 'chidori',
    label: 'Lôi Thiết',
    durationMs: 780,
    targetMode: 'enemy',
    sampleTag: 'Xuyên kích',
    note: 'Cầu điện mảnh phóng thẳng từ tay tới ngực đối thủ rồi bung tia hồ quang trắng-tím cục bộ.',
  },
  static_field: {
    skillId: 'static_field',
    label: 'Lôi Từ Thuẫn',
    durationMs: 960,
    targetMode: 'self',
    sampleTag: 'Khiên điện',
    note: 'Khiên điện tích hình thoi gọn bao quanh người thi triển cùng hai vòng hồ quang xoay nhẹ.',
  },
  flying_thunder_god: {
    skillId: 'flying_thunder_god',
    label: 'Phi Lôi Thần',
    durationMs: 1100,
    targetMode: 'enemy',
    sampleTag: 'Hắc Vân',
    note: '1 đám Hắc Vân chung lơ lửng cao trên trời suốt trận, đổi bên đánh cả 2 phe mỗi lượt (ngẫu nhiên nếu cả 2 cùng trang bị) và không che tên chiêu.',
  },
  quickstep: {
    skillId: 'quickstep',
    label: 'Thuấn Bộ',
    durationMs: 700,
    targetMode: 'enemy',
    sampleTag: 'Đòn phụ',
    note: 'Hai vệt gió lướt nhanh thẳng tới ngực đối thủ rồi cắt chéo một đường phong nhận gọn.',
  },
  windstorm_array: {
    skillId: 'windstorm_array',
    label: 'Phong Bạo Trận',
    durationMs: 940,
    targetMode: 'enemy',
    sampleTag: 'Phản đòn',
    note: 'Ba vòng lốc ngọc xoáy quanh thân đối thủ cùng mảnh lá gió bay lên.',
  },
  gale_palm: {
    skillId: 'gale_palm',
    label: 'Liệt Phong Chưởng',
    durationMs: 780,
    targetMode: 'enemy',
    sampleTag: 'Chưởng gió',
    note: 'Lưỡi gió hình lưỡi liềm phóng thẳng từ tay tới ngực đối thủ và tách hai gợn gió.',
  },
  rasengan: {
    skillId: 'rasengan',
    label: 'Loa Toàn Hoàn',
    durationMs: 880,
    targetMode: 'enemy',
    sampleTag: 'Xoáy mạnh',
    note: 'Quả cầu xoáy xanh ngọc phóng thẳng tới ngực địch, bung vòng xoáy lớn và một gợn phản chấn nhẹ.',
  },
  lotus_skill: {
    skillId: 'lotus_skill',
    label: 'Liên Hoa',
    durationMs: 920,
    targetMode: 'enemy',
    sampleTag: 'Suy kiệt',
    note: 'Hai dải liên hoa đồng-đỏ quấn xiết quanh đối thủ rồi nở vòng chấn động trên ngực.',
  },
  great_strength: {
    skillId: 'great_strength',
    label: 'Quái Lực',
    durationMs: 920,
    targetMode: 'enemy',
    sampleTag: 'Choáng nặng',
    note: 'Xuất chưởng triệu hồi cự chưởng từ trời đập xéo xuống mặt đất, làm nứt đất, tung mảnh đá và khiến mục tiêu choáng với 2 ngôi sao xoay trên đầu.',
  },
  eight_trigram_palm: {
    skillId: 'eight_trigram_palm',
    label: 'Bát Quái Chưởng',
    durationMs: 960,
    targetMode: 'enemy',
    sampleTag: 'Phong mạch',
    note: 'Trận đồ Bát Quái vàng xoay dưới chân đối thủ kèm hai ấn bàn tay điểm huyệt trên ngực.',
  },
  eight_inner_gates: {
    skillId: 'eight_inner_gates',
    label: 'Bát Môn Độn Giáp',
    durationMs: 980,
    targetMode: 'self',
    sampleTag: 'Khai Môn',
    note: 'Luồng hơi ngọc-đỏ bốc dọc hai bên người thi triển cùng vòng ấn vàng khai mở tại lồng ngực.',
  },
  puppet: {
    skillId: 'puppet',
    label: 'Khôi Lỗi',
    durationMs: 920,
    targetMode: 'enemy',
    sampleTag: 'Độc',
    note: 'Cặp phi châm khôi lỗi kéo chỉ chakra bay thẳng tới ngực địch, bung màn sương Độc tím-ngọc.',
  },
  bomb: {
    skillId: 'bomb',
    label: 'Bạo Viêm Châu',
    durationMs: 900,
    targetMode: 'enemy',
    sampleTag: 'Nổ mạnh',
    note: 'Quả bom sắt cháy ngòi bay thẳng tới mục tiêu rồi phát nổ vòng sóng cam-đỏ kèm khói mực.',
  },
  liquor: {
    skillId: 'liquor',
    label: 'Túy Tửu',
    durationMs: 980,
    targetMode: 'enemy',
    sampleTag: 'Say',
    note: 'Hồ lô nghiêng rót làn hơi rượu hổ phách quanh đối thủ kèm ánh sao choáng váng.',
  },
  snared: {
    skillId: 'snared',
    label: 'Cạm Bẫy',
    durationMs: 940,
    targetMode: 'enemy',
    sampleTag: '-Né tránh',
    note: 'Hai hàm bẫy sắt kẹp chặt quanh cổ chân đối thủ cùng dây thép kéo ngang.',
  },
  tailed_beast_heart: {
    skillId: 'tailed_beast_heart',
    label: 'Vĩ Thú Chi Tâm',
    durationMs: 920,
    targetMode: 'self',
    sampleTag: 'Giải trừ',
    note: 'Trái tim đỏ-vàng đập mạnh tại lồng ngực người thi triển, đánh vỡ các mảnh bất lợi bay ra ngoài.',
  },
  cursed_seal: {
    skillId: 'cursed_seal',
    label: 'Thiên Chi Chú Ấn',
    durationMs: 980,
    targetMode: 'self',
    sampleTag: 'Chú Ấn',
    note: 'Chú ấn tam câu ngọc hiện sáng trên ngực cùng dải hắc-tử khí bốc hai bên sườn.',
  },
  five_element_seal: {
    skillId: 'five_element_seal',
    label: 'Ngũ Hành Phong Ấn',
    durationMs: 980,
    targetMode: 'enemy',
    sampleTag: 'Khóa Ngũ hành',
    note: 'Năm ấn ký ngũ hành hội tụ về ngực đối thủ rồi khóa chặt thành vòng ấn vàng-đen.',
  },
  dead_demon_seal: {
    skillId: 'dead_demon_seal',
    label: 'Thi Quỷ Phong Tận',
    durationMs: 1150,
    targetMode: 'enemy',
    sampleTag: 'Giảm công',
    note: 'Thi Quỷ khổng lồ cầm kiếm hiện sau lưng rồi lướt xuyên qua đối thủ ở tư thế đâm kiếm, bay gần khỏi màn hình mới mờ tan.',
  },
  assasinate: {
    skillId: 'assasinate',
    label: 'Ám Sát',
    durationMs: 960,
    targetMode: 'enemy',
    sampleTag: 'Hút máu',
    note: 'Nhát chém chữ thập đỏ-đen cắt ngang ngực địch rồi rút hai giọt máu bay thẳng vào giữa thân người thi triển.',
  },
  substitution: {
    skillId: 'substitution',
    label: 'Thế Thân Thuật',
    durationMs: 920,
    targetMode: 'self',
    sampleTag: 'Thế thân',
    note: 'Nhân vật biến mất nhường chỗ cho khúc gỗ trong khói trắng-xám và lá rơi, sau đó hiện lại.',
  },
  sexy_technique: {
    skillId: 'sexy_technique',
    label: 'Mị Hoặc Thuật',
    durationMs: 960,
    targetMode: 'enemy',
    sampleTag: 'Đóng băng',
    note: 'Cánh hoa đào và ấn tim hồng-vàng xoay nhẹ quanh đầu khiến đối thủ rối trí.',
  },
  death_mirage: {
    skillId: 'death_mirage',
    label: 'Tử Vong Huyễn Cảnh',
    durationMs: 1000,
    targetMode: 'enemy',
    sampleTag: 'Hút HP/MP',
    note: 'Mắt huyễn cảnh đỏ-tím xoay sau lưng đối thủ, rút cả hạt máu đỏ và chakra xanh.',
  },
  mystical_palm: {
    skillId: 'mystical_palm',
    label: 'Hồi Xuân Chưởng',
    durationMs: 940,
    targetMode: 'self',
    sampleTag: 'Hồi máu',
    note: 'Quầng sáng hồi phục xanh ngọc lan tại ngực cùng các dấu cộng hồi máu bay lên.',
  },
  pre_healing: {
    skillId: 'pre_healing',
    label: 'Dự Trị Liệu',
    durationMs: 960,
    targetMode: 'self',
    sampleTag: 'Bùa hồi',
    note: 'Lá bùa chữ 治 đặt chính giữa trục dọc người thi triển kèm vòng hồi xanh ngọc dưới chân.',
  },
  chakra_blade: {
    skillId: 'chakra_blade',
    label: 'Linh Lực Nhận',
    durationMs: 840,
    targetMode: 'enemy',
    sampleTag: 'Đốt Chakra',
    note: 'Lưỡi dao chakra xanh lam chém ngọt ngang ngực đối thủ, đánh vỡ mảnh linh lực xanh.',
  },
  creation_rebirth: {
    skillId: 'creation_rebirth',
    label: 'Tạo Hóa Hồi Sinh',
    durationMs: 1040,
    targetMode: 'self',
    sampleTag: 'Hồi sinh',
    note: 'Bách Hào ấn hình thoi tím-vàng bùng sáng tại ngực cùng đôi cánh liên hoa sau lưng.',
  },
  amaterasu: {
    skillId: 'amaterasu',
    label: 'Thiên Chiếu',
    durationMs: 1020,
    targetMode: 'enemy',
    sampleTag: 'Hắc hỏa',
    note: 'Ngọn lửa đen viền đỏ-tím bùng cháy bám quanh thân đối thủ kèm tàn tro đen bay lên.',
  },
  water_colliding_wave: {
    skillId: 'water_colliding_wave',
    label: 'Thủy Ba Bạo',
    durationMs: 960,
    targetMode: 'enemy',
    sampleTag: 'Xuyên giáp',
    note: 'Con sóng đại hồng thủy phóng thẳng tới mục tiêu rồi vỡ tung thành vòng sóng bọt trắng.',
  },
  izanagi: {
    skillId: 'izanagi',
    label: 'Y Tà Na Kỳ',
    durationMs: 1320,
    targetMode: 'self',
    sampleTag: 'Giảm 50% dmg',
    note: 'Hai ảo nhãn đỏ-vàng cỡ lớn hiện tĩnh hai bên phía trên đầu người thi triển, không rung lắc rồi mờ dần.',
  },
  aid_block: {
    skillId: 'aid_block',
    label: 'Hộ Vệ Đỡ Đòn',
    durationMs: PET_BLOCK_FX_CONFIG.durationMs,
    targetMode: 'self',
    sampleTag: 'Đỡ Đòn',
    note: 'Kết giới Bát Quái thủy mặc bung mở trước mặt chủ nhân kèm sóng mực tỏa ra và ấn triện "HỘ" khi Linh Thú đỡ đòn.',
  },
};

export const IMPLEMENTED_SKILL_EFFECT_IDS: ReadonlySet<string> = new Set(
  Object.keys(SKILL_EFFECT_META)
);

export function hasSkillEffect(skillId: string): boolean {
  return IMPLEMENTED_SKILL_EFFECT_IDS.has(skillId);
}

// Shared ancient Xuan-paper sumi-e (thủy mặc) pigment palette & ink-bleed filter
const INK_SUMI = {
  deep: '#1C1714',
  mid: '#3A2F28',
  wash: '#5A4D42',
  cinnabarDeep: '#7D1E16',
  cinnabar: '#AD3324',
  vermilion: '#CE572B',
  ochre: '#C8852E',
  goldWash: '#E2B45A',
  parchmentCore: '#F2DDA8',
  // Water mineral pigments (thanh lam / mặc thanh / ngọc bích)
  indigoDeep: '#162C3C',
  indigo: '#264F6B',
  celadon: '#487E96',
  mistBlue: '#8EB0BD',
  jadeWater: '#346960',
  icePaper: '#E6EFF0',
  // Earth mineral pigments (nâu mực / hoàng thổ / thạch mặc)
  earthDeep: '#2C2015',
  umber: '#573F25',
  rawOchre: '#8A6638',
  sandInk: '#B8955E',
  clayPaper: '#E6DAC4',
  // Lightning mineral pigments (tử mặc / lôi thanh / cổ kim)
  lightningDeep: '#1E182B',
  lightningInk: '#43316B',
  lightningWash: '#7B63A6',
  thunderGold: '#C9A44C',
  lightningPaper: '#EFEAF6',
  // Wind mineral pigments (trúc thanh / thanh mặc / ngọc phong)
  windDeep: '#172E28',
  windJade: '#316859',
  windMist: '#6EA392',
  windPaper: '#E6F0EC',
  // Body & Tool mineral pigments (đồng cổ / thiết mặc / tử độc)
  bronze: '#8C6229',
  ironGray: '#4D5157',
  ironLight: '#9A9EA2',
  poisonInk: '#4F336B',
  poisonJade: '#3A7A63',
  // Seal & Illusion mineral pigments (u linh / mộc sắc / đào hoa)
  reaperInk: '#2D213B',
  woodBark: '#6F4A2B',
  woodRing: '#C89B6C',
  sakura: '#D47B8E',
  sakuraLight: '#F3D2D8',
} as const;

/**
 * Splits a ring / puddle / aura centered on a fighter into a back half (z-[5], behind sprites)
 * and a front half (z-[21], in front of ankles/feet). Clip-path sits on the static outer box
 * so even rotating or scaling child animations keep a strictly horizontal depth seam.
 */
const SplitDepthRing: React.FC<{
  boxStyle: React.CSSProperties;
  animStyle: React.CSSProperties;
  animClassName?: string;
  children: React.ReactNode;
}> = ({ boxStyle, animStyle, animClassName = 'anim-fb-piece w-full h-full', children }) => (
  <>
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-visible z-[5]">
      <div
        className="absolute"
        style={{
          ...boxStyle,
          clipPath: 'inset(-35% -35% 50% -35%)',
        }}
      >
        <div className={animClassName} style={animStyle}>
          {children}
        </div>
      </div>
    </div>
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-visible z-[21]">
      <div
        className="absolute"
        style={{
          ...boxStyle,
          clipPath: 'inset(50% -35% -35% -35%)',
        }}
      >
        <div className={animClassName} style={animStyle}>
          {children}
        </div>
      </div>
    </div>
  </>
);

const InkBrushFilterDef: React.FC<{
  id: string;
  scale?: number;
  baseFrequency?: number;
}> = ({ id, scale = 2.4, baseFrequency = 0.075 }) => (
  <filter id={id} x="-25%" y="-25%" width="150%" height="150%">
    <feTurbulence
      type="fractalNoise"
      baseFrequency={baseFrequency}
      numOctaves={3}
      seed={7}
      result="inkNoise"
    />
    <feDisplacementMap
      in="SourceGraphic"
      in2="inkNoise"
      scale={scale}
      xChannelSelector="R"
      yChannelSelector="G"
    />
  </filter>
);

interface FireballGeometry {
  startX: string;
  startY: string;
  endX: string;
  endY: string;
  dxPx: number;
  dyPx: number;
  mirror: boolean;
  tiltDeg: number;
}

function getFireballGeometry(
  casterSide: 'player' | 'enemy',
  enemyKind: 'human' | 'beast',
  compact = false
): FireballGeometry {
  const isPlayerCaster = casterSide === 'player';
  const span = compact ? 156 : 190;
  const isBeast = enemyKind === 'beast';

  // Keep origins anchored to chest/palm height so the arc never clips top HP bars.
  const playerY = compact ? '39px' : '45px';
  const enemyY = isBeast
    ? compact
      ? '64px'
      : '78px'
    : compact
      ? '39px'
      : '45px';

  const dyAbs = isBeast ? (compact ? 25 : 34) : 0;

  if (isPlayerCaster) {
    return {
      startX: '28%',
      startY: playerY,
      endX: '72%',
      endY: enemyY,
      dxPx: span,
      dyPx: -dyAbs,
      mirror: false,
      tiltDeg: isBeast ? -14 : -2,
    };
  }

  return {
    startX: '72%',
    startY: enemyY,
    endX: '28%',
    endY: playerY,
    dxPx: -span,
    dyPx: dyAbs,
    mirror: true,
    tiltDeg: isBeast ? 14 : 2,
  };
}

/**
 * Exact launch origin inside the duel stage for player open-palm (`palm_push`)
 * and seal-cast (`seal_cast`) poses.
 */
function getPlayerPoseOrigin(
  kind: 'palm' | 'mouth',
  compact: boolean,
): { offsetX: number; xCss: string; yBottom: number; xPct: number } {
  if (kind === 'mouth') {
    return {
      offsetX: 0,
      xCss: '30%',
      yBottom: compact ? 66 : 77,
      xPct: 0.3,
    };
  }
  const offsetX = compact ? 41 : 47;
  return {
    offsetX,
    xCss: `calc(25% + ${offsetX}px)`,
    yBottom: compact ? 66 : 78,
    xPct: 0.25,
  };
}

interface StageSize {
  width: number;
  height: number;
}

const StageSizeContext = React.createContext<StageSize | null>(null);

function useObserveElementSize(ref: React.RefObject<HTMLDivElement | null>, enabled = true): StageSize | null {
  const [size, setSize] = React.useState<StageSize | null>(null);

  React.useLayoutEffect(() => {
    if (!enabled) return;
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      if (w > 0 && h > 0) {
        setSize((prev) => (prev && prev.width === w && prev.height === h ? prev : { width: w, height: h }));
      }
    };
    measure();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(measure);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [ref, enabled]);

  return size;
}

function useStageSize(fallbackRef: React.RefObject<HTMLDivElement | null>): StageSize | null {
  const ctx = React.useContext(StageSizeContext);
  const localSize = useObserveElementSize(fallbackRef, ctx === null);
  return ctx ?? localSize;
}

const IMPACT_INK_FLECKS = [
  { sx: 38, sy: -26, rx: 4.4, ry: 2.2, rot: -32, color: INK_SUMI.deep, delay: 0 },
  { sx: 46, sy: 6, rx: 3.8, ry: 2.0, rot: 10, color: INK_SUMI.cinnabar, delay: 0.02 },
  { sx: 26, sy: 28, rx: 3.6, ry: 2.1, rot: 46, color: INK_SUMI.deep, delay: 0.01 },
  { sx: -22, sy: -32, rx: 3.4, ry: 1.9, rot: -125, color: INK_SUMI.vermilion, delay: 0.015 },
  { sx: -40, sy: -10, rx: 3.2, ry: 1.8, rot: -165, color: INK_SUMI.deep, delay: 0.025 },
  { sx: -32, sy: 24, rx: 3.4, ry: 2.0, rot: 142, color: INK_SUMI.cinnabarDeep, delay: 0.02 },
  { sx: 8, sy: -40, rx: 3.0, ry: 1.7, rot: -82, color: INK_SUMI.ochre, delay: 0.01 },
];

const BURN_WISPS = [
  { offsetX: -14, offsetY: 6, scale: 0.9, delay: 0 },
  { offsetX: 0, offsetY: -6, scale: 1.08, delay: 0.05 },
  { offsetX: 15, offsetY: 4, scale: 0.85, delay: 0.08 },
  { offsetX: -5, offsetY: 16, scale: 0.72, delay: 0.12 },
];

const FireballEffect: React.FC<{
  casterSide: 'player' | 'enemy';
  enemyKind: 'human' | 'beast';
  speedScale: number;
  compact?: boolean;
}> = ({ casterSide, enemyKind, speedScale, compact = false }) => {
  const uid = React.useId();
  const baseDurMs = SKILL_EFFECT_META.fireball.durationMs * speedScale;
  const rawGeom = getFireballGeometry(casterSide, enemyKind, compact);
  // Launch fireball from seal height strictly straight toward opponent chest center.
  const playerChestY = compact ? '54px' : '62px';
  const enemyChestY = enemyKind === 'beast' ? (compact ? '66px' : '78px') : playerChestY;
  const geom: FireballGeometry =
    casterSide === 'player'
      ? {
          ...rawGeom,
          startX: '28%',
          startY: playerChestY,
          endX: '75%',
          endY: enemyChestY,
        }
      : {
          ...rawGeom,
          startX: '72%',
          startY: enemyChestY,
          endX: '25%',
          endY: playerChestY,
        };

  const stageRef = React.useRef<HTMLDivElement>(null);
  const stageSize = useStageSize(stageRef);
  // Compute exact pixel distance synchronously from live stage dimensions so projectile lands
  // right on opponent center on frame 1 across mobile, desktop, and preview widths.
  const measuredDelta = stageSize
    ? {
        dx: ((parseFloat(geom.endX) - parseFloat(geom.startX)) / 100) * stageSize.width,
        dy: parseFloat(geom.startY) - parseFloat(geom.endY),
      }
    : { dx: geom.dxPx, dy: geom.dyPx };

  const orbCoreId = `fbCore-${uid}`;
  const orbFlameId = `fbFlame-${uid}`;
  const wakeGradId = `fbWake-${uid}`;
  const inkFilterId = `fbInk-${uid}`;

  const dur = `${baseDurMs}ms`;
  const sparkDir = geom.mirror ? -1 : 1;
  const rawAngleDeg = (Math.atan2(measuredDelta.dy, Math.abs(measuredDelta.dx) || 1) * 180) / Math.PI;
  const exactTiltDeg = rawAngleDeg;
  const cometW = compact ? 68 : 78;
  const cometH = compact ? 40 : 46;
  // ViewBox orb head sits at (82, 29) inside 116x60 => transformOrigin keeps orb fixed even when mirrored
  const orbFracX = 82 / 116;
  const orbFracY = 29 / 60;

  return (
    <div
      ref={stageRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-visible z-[22]"
    >
      {/* 1. Hand-brushed ink-cinnabar ignition seal at caster seal */}
      <div
        className="anim-fb-piece absolute"
        style={{
          left: geom.startX,
          bottom: geom.startY,
          width: compact ? 30 : 34,
          height: compact ? 30 : 34,
          marginLeft: compact ? -15 : -17,
          marginBottom: compact ? -15 : -17,
          animationName: 'fb-ignite',
          animationDuration: dur,
          animationTimingFunction: 'cubic-bezier(0.2, 0.9, 0.25, 1)',
          animationFillMode: 'both',
        }}
      >
        <svg viewBox="0 0 60 60" className="w-full h-full overflow-visible">
          <defs>
            <InkBrushFilterDef id={`${inkFilterId}-ign`} scale={2.2} baseFrequency={0.09} />
            <radialGradient id={`${orbCoreId}-ign`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={INK_SUMI.parchmentCore} stopOpacity="0.92" />
              <stop offset="46%" stopColor={INK_SUMI.vermilion} stopOpacity="0.78" />
              <stop offset="82%" stopColor={INK_SUMI.cinnabarDeep} stopOpacity="0.32" />
              <stop offset="100%" stopColor={INK_SUMI.deep} stopOpacity="0" />
            </radialGradient>
          </defs>
          <g filter={`url(#${inkFilterId}-ign)`}>
            <circle cx="30" cy="30" r="21" fill={`url(#${orbCoreId}-ign)`} />
            {/* Broken calligraphic Enso brush circle */}
            <path
              d="M14 23 C18 11, 34 9, 44 17 C51 24, 48 41, 35 46 C24 50, 14 43, 13 33 C17 40, 26 45, 34 42 C44 38, 46 25, 40 19 C33 13, 21 15, 14 23 Z"
              fill={INK_SUMI.deep}
              opacity="0.86"
            />
            <path
              d="M18 18 C25 12, 38 14, 42 23"
              fill="none"
              stroke={INK_SUMI.cinnabar}
              strokeWidth="2.4"
              strokeLinecap="round"
              opacity="0.88"
            />
            <circle cx="11" cy="27" r="1.4" fill={INK_SUMI.deep} opacity="0.8" />
            <circle cx="48" cy="36" r="1.2" fill={INK_SUMI.cinnabar} opacity="0.85" />
          </g>
        </svg>
      </div>

      {/* 2. Calligraphic ink-wash fire comet traveling strictly straight to opponent center */}
      <div
        className="anim-fb-piece absolute"
        style={
          {
            left: geom.startX,
            bottom: geom.startY,
            width: cometW,
            height: cometH,
            marginLeft: -(cometW * orbFracX),
            marginBottom: -(cometH * (1 - orbFracY)),
            transformOrigin: `${orbFracX * 100}% ${orbFracY * 100}%`,
            '--fb-dx': `${measuredDelta.dx}px`,
            '--fb-dy': `${measuredDelta.dy}px`,
            animationName: 'fb-flight',
            animationDuration: dur,
            animationTimingFunction: 'linear',
            animationFillMode: 'both',
          } as React.CSSProperties
        }
      >
        <div className="relative w-full h-full">
          <svg
            viewBox="0 0 116 60"
            className="w-full h-full overflow-visible"
            style={{
              transformOrigin: `${(82 / 116) * 100}% ${(29 / 60) * 100}%`,
              transform: `${geom.mirror ? 'scaleX(-1) ' : ''}rotate(${exactTiltDeg}deg)`,
            }}
          >
            <defs>
              <InkBrushFilterDef id={inkFilterId} scale={2.6} baseFrequency={0.08} />
              <linearGradient id={wakeGradId} x1="0%" y1="50%" x2="100%" y2="50%">
                <stop offset="0%" stopColor={INK_SUMI.deep} stopOpacity="0" />
                <stop offset="32%" stopColor={INK_SUMI.mid} stopOpacity="0.68" />
                <stop offset="70%" stopColor={INK_SUMI.cinnabar} stopOpacity="0.88" />
                <stop offset="100%" stopColor={INK_SUMI.vermilion} stopOpacity="0.96" />
              </linearGradient>
              <radialGradient id={orbFlameId} cx="60%" cy="50%" r="52%">
                <stop offset="0%" stopColor={INK_SUMI.parchmentCore} stopOpacity="0.96" />
                <stop offset="38%" stopColor={INK_SUMI.goldWash} stopOpacity="0.94" />
                <stop offset="72%" stopColor={INK_SUMI.cinnabar} stopOpacity="0.92" />
                <stop offset="100%" stopColor={INK_SUMI.deep} stopOpacity="0.88" />
              </radialGradient>
              <radialGradient id={orbCoreId} cx="58%" cy="50%" r="48%">
                <stop offset="0%" stopColor={INK_SUMI.parchmentCore} stopOpacity="1" />
                <stop offset="58%" stopColor={INK_SUMI.goldWash} stopOpacity="0.88" />
                <stop offset="100%" stopColor={INK_SUMI.vermilion} stopOpacity="0" />
              </radialGradient>
            </defs>

            <g filter={`url(#${inkFilterId})`}>
              {/* Outer charcoal sumi-ink smoke & dry-brush phi bạch tail */}
              <path
                d="M4 30 C24 19, 52 10, 84 14 C64 21, 56 26, 78 30 C56 34, 64 39, 84 46 C52 50, 24 41, 4 30 Z"
                fill={`url(#${wakeGradId})`}
              />
              {/* Dry-brush split bristle strokes */}
              <path
                d="M6 24 C26 14, 48 11, 70 15"
                fill="none"
                stroke={INK_SUMI.deep}
                strokeWidth="2.2"
                strokeLinecap="round"
                opacity="0.82"
              />
              <path
                d="M12 36 C32 45, 52 47, 72 42"
                fill="none"
                stroke={INK_SUMI.deep}
                strokeWidth="2.0"
                strokeLinecap="round"
                opacity="0.78"
              />
              <path
                d="M20 30 L52 28"
                fill="none"
                stroke={INK_SUMI.cinnabarDeep}
                strokeWidth="1.5"
                strokeDasharray="10 4 5 3"
                strokeLinecap="round"
                opacity="0.75"
              />

              {/* Hand-brushed irregular flame orb */}
              <path
                d="M62 17 C74 8, 96 12, 102 28 C104 42, 85 50, 68 45 C56 41, 54 25, 62 17 Z"
                fill={`url(#${orbFlameId})`}
              />
              {/* Calligraphic charcoal ink rim flicks */}
              <path
                d="M64 15 C78 9, 98 15, 102 29 C104 39, 91 49, 71 45 C87 43, 96 36, 95 28 C94 18, 79 14, 64 15 Z"
                fill={INK_SUMI.deep}
                opacity="0.88"
              />
              <path
                d="M60 22 C66 15, 78 13, 88 18"
                fill="none"
                stroke={INK_SUMI.cinnabarDeep}
                strokeWidth="2"
                strokeLinecap="round"
                opacity="0.85"
              />
              {/* Warm ochre brush heart */}
              <ellipse cx="82" cy="29" rx="10.5" ry="8" fill={`url(#${orbCoreId})`} />
              {/* Ink splatter flecks behind head */}
              <circle cx="48" cy="12" r="1.5" fill={INK_SUMI.deep} opacity="0.78" />
              <circle cx="42" cy="48" r="1.3" fill={INK_SUMI.cinnabar} opacity="0.82" />
            </g>
          </svg>

          {/* Staggered ink-ash trail flecks */}
          <svg
            viewBox="0 0 10 10"
            className="anim-fb-piece absolute left-[12%] top-[34%] w-2.5 h-2.5 overflow-visible"
            style={
              {
                '--fb-tx': `${-16 * sparkDir}px`,
                '--fb-ty': '-9px',
                animationName: 'fb-trail-fade',
                animationDuration: dur,
                animationDelay: `${30 * speedScale}ms`,
                animationFillMode: 'both',
              } as React.CSSProperties
            }
          >
            <path d="M2 5 Q5 1 8 4 Q6 8 2 5 Z" fill={INK_SUMI.deep} opacity="0.85" />
          </svg>
          <svg
            viewBox="0 0 10 10"
            className="anim-fb-piece absolute left-[18%] top-[62%] w-2.5 h-2.5 overflow-visible"
            style={
              {
                '--fb-tx': `${-14 * sparkDir}px`,
                '--fb-ty': '8px',
                animationName: 'fb-trail-fade',
                animationDuration: dur,
                animationDelay: `${65 * speedScale}ms`,
                animationFillMode: 'both',
              } as React.CSSProperties
            }
          >
            <path d="M1 5 Q5 2 9 5 Q5 8 1 5 Z" fill={INK_SUMI.cinnabar} opacity="0.88" />
          </svg>
        </div>
      </div>

      {/* 3. Broken sumi-ink calligraphy shockwave ring at target chest */}
      <div
        className="anim-fb-piece absolute"
        style={{
          left: geom.endX,
          bottom: geom.endY,
          width: compact ? 68 : 80,
          height: compact ? 68 : 80,
          marginLeft: compact ? -34 : -40,
          marginBottom: compact ? -34 : -40,
          animationName: 'fb-impact-ring',
          animationDuration: dur,
          animationTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
          animationFillMode: 'both',
        }}
      >
        <svg viewBox="0 0 80 80" className="w-full h-full overflow-visible">
          <g filter={`url(#${inkFilterId})`}>
            {/* Thick-to-thin brushed ink Enso burst */}
            <path
              d="M16 24 C24 8, 52 7, 64 22 C74 35, 69 58, 51 67 C34 75, 13 66, 11 45 C17 59, 34 67, 48 61 C62 54, 66 36, 58 25 C49 13, 28 13, 16 24 Z"
              fill={INK_SUMI.deep}
              opacity="0.88"
            />
            <path
              d="M20 52 C14 38, 19 20, 35 16 C49 13, 62 22, 63 36"
              fill="none"
              stroke={INK_SUMI.cinnabar}
              strokeWidth="2.8"
              strokeLinecap="round"
              opacity="0.86"
            />
            <circle cx="67" cy="48" r="1.8" fill={INK_SUMI.deep} opacity="0.85" />
            <circle cx="14" cy="18" r="1.5" fill={INK_SUMI.cinnabar} opacity="0.85" />
          </g>
        </svg>
      </div>

      {/* 4. Ink-splash (tạc mặc) cinnabar impact core */}
      <div
        className="anim-fb-piece absolute"
        style={{
          left: geom.endX,
          bottom: geom.endY,
          width: compact ? 58 : 68,
          height: compact ? 58 : 68,
          marginLeft: compact ? -29 : -34,
          marginBottom: compact ? -29 : -34,
          animationName: 'fb-impact-core',
          animationDuration: dur,
          animationTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
          animationFillMode: 'both',
        }}
      >
        <svg viewBox="0 0 68 68" className="w-full h-full overflow-visible">
          <defs>
            <radialGradient id={`${orbCoreId}-imp`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={INK_SUMI.parchmentCore} stopOpacity="0.95" />
              <stop offset="38%" stopColor={INK_SUMI.vermilion} stopOpacity="0.86" />
              <stop offset="74%" stopColor={INK_SUMI.cinnabarDeep} stopOpacity="0.48" />
              <stop offset="100%" stopColor={INK_SUMI.deep} stopOpacity="0" />
            </radialGradient>
          </defs>
          <g filter={`url(#${inkFilterId})`}>
            <path
              d="M34 6 L39 20 L56 15 L45 29 L62 36 L44 41 L51 58 L35 47 L25 62 L26 44 L9 46 L22 33 L8 21 L25 23 Z"
              fill={`url(#${orbCoreId}-imp)`}
            />
            <path
              d="M27 25 L34 15 L40 26 L51 24 L43 34 L50 44 L38 41 L32 52 L28 40 L17 42 L25 32 L18 23 Z"
              fill="none"
              stroke={INK_SUMI.deep}
              strokeWidth="1.2"
              strokeLinejoin="round"
              opacity="0.65"
            />
          </g>
        </svg>
      </div>

      {/* 5. Painted ink-splatter flecks bursting outward (zero neon boxShadow) */}
      {IMPACT_INK_FLECKS.map((sp, i) => (
        <svg
          key={i}
          viewBox="0 0 12 12"
          className="anim-fb-piece absolute overflow-visible"
          style={
            {
              left: geom.endX,
              bottom: geom.endY,
              width: sp.rx * 2.4,
              height: sp.ry * 2.4,
              marginLeft: -(sp.rx * 1.2),
              marginBottom: -(sp.ry * 1.2),
              '--sx': `${sp.sx * sparkDir * (compact ? 0.85 : 1)}px`,
              '--sy': `${sp.sy * (compact ? 0.85 : 1)}px`,
              animationName: 'fb-spark',
              animationDuration: dur,
              animationDelay: `${sp.delay * speedScale * 1000}ms`,
              animationTimingFunction: 'cubic-bezier(0.12, 0.85, 0.25, 1)',
              animationFillMode: 'both',
            } as React.CSSProperties
          }
        >
          <ellipse
            cx="6"
            cy="6"
            rx={sp.rx}
            ry={sp.ry}
            transform={`rotate(${geom.mirror ? -sp.rot : sp.rot} 6 6)`}
            fill={sp.color}
            opacity="0.92"
          />
        </svg>
      ))}

      {/* 6. Ink-outlined rising ember wisps (signals Bỏng status) */}
      {BURN_WISPS.map((w, i) => {
        const ww = 16 * w.scale;
        const wh = 22 * w.scale;
        return (
          <svg
            key={i}
            viewBox="0 0 20 28"
            className="anim-fb-piece absolute overflow-visible"
            style={{
              left: `calc(${geom.endX} + ${w.offsetX}px)`,
              bottom: `calc(${geom.endY} + ${w.offsetY}px)`,
              width: ww,
              height: wh,
              marginLeft: -ww / 2,
              marginBottom: -wh / 2,
              animationName: 'fb-burn-wisp',
              animationDuration: dur,
              animationDelay: `${w.delay * speedScale * 1000}ms`,
              animationTimingFunction: 'ease-out',
              animationFillMode: 'both',
            }}
          >
            <path
              d="M10 2 C13 8, 17 13, 14 21 C12 25, 6 25, 5 20 C3 14, 8 10, 10 2 Z"
              fill={INK_SUMI.cinnabar}
              stroke={INK_SUMI.deep}
              strokeWidth="1.25"
              strokeLinejoin="round"
              opacity="0.9"
            />
            <path
              d="M10 11 C11.5 14, 12.5 17, 11 20 C10 21.5, 8.5 21.5, 8 19.5 C7.5 16.5, 8.5 13.5, 10 11 Z"
              fill={INK_SUMI.goldWash}
              opacity="0.9"
            />
          </svg>
        );
      })}
    </div>
  );
};

const BALSAM_DARTS = [
  { startOffsetY: 0, endOffsetY: 0, delayMs: 0, scale: 1.04 },
  { startOffsetY: 0, endOffsetY: 0, delayMs: 85, scale: 1.1 },
  { startOffsetY: 0, endOffsetY: 0, delayMs: 170, scale: 0.94 },
];

const BalsamEffect: React.FC<{
  casterSide: 'player' | 'enemy';
  enemyKind: 'human' | 'beast';
  speedScale: number;
  compact?: boolean;
}> = ({ casterSide, enemyKind, speedScale, compact = false }) => {
  const uid = React.useId();
  const isPlayerCast = casterSide === 'player';
  const rawGeom = getFireballGeometry(casterSide, enemyKind, compact);
  // Launch player Tán Hỏa Liên straight from the extended palm_push open hand
  // directly into the dead-center of the opponent torso.
  const palmOffsetX = compact ? 44 : 51;
  const startYVal = isPlayerCast ? (compact ? 64 : 76) : parseFloat(rawGeom.startY);
  const endXVal = isPlayerCast ? '75%' : '25%';
  const endYVal = isPlayerCast
    ? enemyKind === 'beast'
      ? compact
        ? 69
        : 84
      : compact
        ? 41
        : 48
    : compact
      ? 41
      : 48;
  const startXCss = isPlayerCast ? `calc(25% + ${palmOffsetX}px)` : rawGeom.startX;
  const startYCss = `${startYVal}px`;
  const endYCss = `${endYVal}px`;

  const stageRef = React.useRef<HTMLDivElement>(null);
  const stageSize = useStageSize(stageRef);
  const measuredDelta = stageSize
    ? {
        dx:
          (parseFloat(endXVal) / 100) * stageSize.width -
          (isPlayerCast
            ? stageSize.width * 0.25 + palmOffsetX
            : (parseFloat(rawGeom.startX) / 100) * stageSize.width),
        dy: startYVal - endYVal,
      }
    : { dx: rawGeom.dxPx, dy: rawGeom.dyPx };

  const baseDartDur = 640 * speedScale;
  const counterDur = `${480 * speedScale}ms`;
  const sparkDir = rawGeom.mirror ? -1 : 1;
  const angleDeg = (Math.atan2(measuredDelta.dy, Math.abs(measuredDelta.dx) || 1) * 180) / Math.PI;
  // ViewBox glowing core center sits at (66, 15) inside 84x30 => pins projectile head onto straight ray
  const coreFracX = 66 / 84;
  const coreFracY = 15 / 30;

  const petalGradId = `blsPetal-${uid}`;
  const coreGradId = `blsCore-${uid}`;
  const inkFilterId = `blsInk-${uid}`;

  return (
    <div
      ref={stageRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-visible z-[22]"
    >
      {/* 1. Brushed ink-seal counter flare right on the caster's open palm */}
      <div
        className="anim-fb-piece absolute"
        style={{
          left: startXCss,
          bottom: startYCss,
          width: compact ? 44 : 50,
          height: compact ? 44 : 50,
          marginLeft: compact ? -22 : -25,
          marginBottom: compact ? -22 : -25,
          animationName: 'bls-counter-ring',
          animationDuration: counterDur,
          animationTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
          animationFillMode: 'both',
        }}
      >
        <svg viewBox="0 0 60 60" className="w-full h-full overflow-visible">
          <defs>
            <InkBrushFilterDef id={inkFilterId} scale={2.1} baseFrequency={0.085} />
          </defs>
          <g filter={`url(#${inkFilterId})`}>
            <path
              d="M30 6 C32 19, 36 24, 54 30 C36 36, 32 41, 30 54 C28 41, 24 36, 6 30 C24 24, 28 19, 30 6 Z"
              fill={INK_SUMI.cinnabar}
              fillOpacity="0.24"
              stroke={INK_SUMI.deep}
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <path
              d="M15 21 C20 12, 36 10, 44 19 C51 27, 46 42, 35 45 C23 48, 13 38, 15 26"
              fill="none"
              stroke={INK_SUMI.cinnabar}
              strokeWidth="1.8"
              strokeLinecap="round"
              opacity="0.88"
            />
          </g>
        </svg>
      </div>

      {/* 2. Staggered 3-dart sumi-e fire lotus petals flying strictly straight from palm to target center */}
      {BALSAM_DARTS.map((dart, idx) => {
        const dartW = (compact ? 46 : 52) * dart.scale;
        const dartH = (compact ? 20 : 22) * dart.scale;
        const delayMs = dart.delayMs * speedScale;
        const durStr = `${baseDartDur}ms`;

        return (
          <React.Fragment key={idx}>
            <div
              className="anim-fb-piece absolute"
              style={
                {
                  left: startXCss,
                  bottom: startYCss,
                  width: dartW,
                  height: dartH,
                  marginLeft: -(dartW * coreFracX),
                  marginBottom: -(dartH * (1 - coreFracY)),
                  transformOrigin: `${coreFracX * 100}% ${coreFracY * 100}%`,
                  '--bls-dx': `${measuredDelta.dx}px`,
                  '--bls-dy': `${measuredDelta.dy}px`,
                  animationName: 'bls-dart',
                  animationDuration: durStr,
                  animationDelay: `${delayMs}ms`,
                  animationTimingFunction: 'linear',
                  animationFillMode: 'both',
                } as React.CSSProperties
              }
            >
              <svg
                viewBox="0 0 84 30"
                className="w-full h-full overflow-visible"
                style={{
                  transformOrigin: `${coreFracX * 100}% ${coreFracY * 100}%`,
                  transform: `${rawGeom.mirror ? 'scaleX(-1) ' : ''}rotate(${angleDeg}deg)`,
                }}
              >
                <defs>
                  <linearGradient id={`${petalGradId}-${idx}`} x1="0%" y1="50%" x2="100%" y2="50%">
                    <stop offset="0%" stopColor={INK_SUMI.deep} stopOpacity="0" />
                    <stop offset="36%" stopColor={INK_SUMI.cinnabarDeep} stopOpacity="0.86" />
                    <stop offset="78%" stopColor={INK_SUMI.cinnabar} stopOpacity="0.96" />
                    <stop offset="100%" stopColor={INK_SUMI.goldWash} stopOpacity="0.98" />
                  </linearGradient>
                  <radialGradient id={`${coreGradId}-${idx}`} cx="72%" cy="50%" r="36%">
                    <stop offset="0%" stopColor={INK_SUMI.parchmentCore} stopOpacity="0.96" />
                    <stop offset="60%" stopColor={INK_SUMI.goldWash} stopOpacity="0.85" />
                    <stop offset="100%" stopColor={INK_SUMI.vermilion} stopOpacity="0" />
                  </radialGradient>
                </defs>
                <g filter={`url(#${inkFilterId})`}>
                  {/* Ink-wash lotus petal dart */}
                  <path
                    d="M3 15 C24 9, 52 5, 79 15 C52 25, 24 21, 3 15 Z"
                    fill={`url(#${petalGradId}-${idx})`}
                  />
                  {/* Tapered sumi-ink calligraphy spine & edge strokes */}
                  <path
                    d="M12 15 Q48 13.5 80 15"
                    fill="none"
                    stroke={INK_SUMI.deep}
                    strokeWidth="1.4"
                    strokeLinecap="round"
                    opacity="0.82"
                  />
                  <path
                    d="M38 9.5 L61 6.5 L51 11.5 Z"
                    fill={INK_SUMI.deep}
                    opacity="0.84"
                  />
                  <path
                    d="M38 20.5 L61 23.5 L51 18.5 Z"
                    fill={INK_SUMI.cinnabarDeep}
                    opacity="0.82"
                  />
                  <ellipse cx="66" cy="15" rx="10" ry="4" fill={`url(#${coreGradId}-${idx})`} />
                </g>
              </svg>
            </div>

            {/* Brushed lotus-blossom impact splash */}
            <div
              className="anim-fb-piece absolute"
              style={{
                left: endXVal,
                bottom: endYCss,
                width: compact ? 36 : 42,
                height: compact ? 36 : 42,
                marginLeft: compact ? -18 : -21,
                marginBottom: compact ? -18 : -21,
                animationName: 'bls-pop',
                animationDuration: durStr,
                animationDelay: `${delayMs}ms`,
                animationTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
                animationFillMode: 'both',
              }}
            >
              <svg viewBox="0 0 48 48" className="w-full h-full overflow-visible">
                <g filter={`url(#${inkFilterId})`}>
                  <path
                    d="M24 4 C27 16, 32 21, 44 24 C32 27, 27 32, 24 44 C21 32, 16 27, 4 24 C16 21, 21 16, 24 4 Z"
                    fill={INK_SUMI.cinnabar}
                    stroke={INK_SUMI.deep}
                    strokeWidth="1.4"
                    strokeLinejoin="round"
                    opacity="0.92"
                  />
                  <circle cx="24" cy="24" r="5.5" fill={INK_SUMI.parchmentCore} opacity="0.92" />
                </g>
              </svg>
            </div>

            {/* Pair of sharp ink-brush flecks per hit */}
            {[
              { sx: 22 * sparkDir, sy: -14, color: INK_SUMI.deep, rot: -28 },
              { sx: 18 * sparkDir, sy: 14, color: INK_SUMI.cinnabar, rot: 34 },
            ].map((sp, sIdx) => (
              <svg
                key={sIdx}
                viewBox="0 0 10 10"
                className="anim-fb-piece absolute w-2.5 h-2.5 overflow-visible"
                style={
                  {
                    left: endXVal,
                    bottom: endYCss,
                    marginLeft: -5,
                    marginBottom: -5,
                    '--sx': `${sp.sx}px`,
                    '--sy': `${sp.sy}px`,
                    animationName: 'bls-ember',
                    animationDuration: durStr,
                    animationDelay: `${delayMs}ms`,
                    animationTimingFunction: 'cubic-bezier(0.12, 0.85, 0.25, 1)',
                    animationFillMode: 'both',
                  } as React.CSSProperties
                }
              >
                <ellipse
                  cx="5"
                  cy="5"
                  rx="3.4"
                  ry="1.6"
                  transform={`rotate(${rawGeom.mirror ? -sp.rot : sp.rot} 5 5)`}
                  fill={sp.color}
                  opacity="0.92"
                />
              </svg>
            ))}
          </React.Fragment>
        );
      })}
    </div>
  );
};

const BLOOD_DROPS = [
  { offsetX: -28, bottomPx: 26, risePx: -66, size: 5.2, color: INK_SUMI.cinnabarDeep, delayMs: 0 },
  { offsetX: -16, bottomPx: 42, risePx: -74, size: 4.2, color: INK_SUMI.deep, delayMs: 65 },
  { offsetX: -4, bottomPx: 18, risePx: -58, size: 4.6, color: INK_SUMI.cinnabar, delayMs: 120 },
  { offsetX: 12, bottomPx: 30, risePx: -72, size: 4.8, color: INK_SUMI.vermilion, delayMs: 40 },
  { offsetX: 26, bottomPx: 22, risePx: -62, size: 4.4, color: INK_SUMI.cinnabarDeep, delayMs: 95 },
  { offsetX: 20, bottomPx: 48, risePx: -56, size: 3.8, color: INK_SUMI.ochre, delayMs: 150 },
];

const BloodboilEffect: React.FC<{
  casterSide: 'player' | 'enemy';
  enemyKind: 'human' | 'beast';
  speedScale: number;
  compact?: boolean;
}> = ({ casterSide, enemyKind, speedScale, compact = false }) => {
  const uid = React.useId();
  const durMs = SKILL_EFFECT_META.bloodboil.durationMs * speedScale;
  const dur = `${durMs}ms`;
  const isPlayerCaster = casterSide === 'player';
  const isBeast = !isPlayerCaster && enemyKind === 'beast';
  const centerX = isPlayerCaster ? '25%' : '75%';
  const torsoY = isBeast ? (compact ? 92 : 112) : compact ? 54 : 62;
  const scaleW = isBeast ? 1.48 : 1;
  const ribbonH = isBeast ? (compact ? 132 : 156) : compact ? 86 : 98;
  const ribbonGradId = `bbRibbon-${uid}`;
  const inkFilterId = `bbInk-${uid}`;

  const bbSealSize = (compact ? 98 : 114) * scaleW;
  const bbSealContent = (
    <svg viewBox="0 0 100 100" className="w-full h-full overflow-visible">
      <g filter={`url(#${inkFilterId})`}>
        <circle cx="50" cy="50" r="24" fill={INK_SUMI.cinnabarDeep} opacity="0.22" />
        {/* Broken sumi-ink outer seal */}
        <path
          d="M15 36 C21 15, 48 6, 69 16 C88 26, 93 54, 79 74 C65 92, 34 93, 18 76 C9 66, 9 49, 15 36 C13 52, 16 66, 26 75 C41 88, 63 85, 74 70 C86 52, 82 29, 66 20 C48 11, 25 18, 15 36 Z"
          fill={INK_SUMI.deep}
          opacity="0.88"
        />
        <path
          d="M22 46 C24 27, 42 18, 60 22 C76 26, 84 44, 76 62 C68 77, 44 82, 29 70"
          fill="none"
          stroke={INK_SUMI.cinnabar}
          strokeWidth="2.8"
          strokeLinecap="round"
          opacity="0.9"
        />
        {/* Archaic cardinal brush ticks */}
        <path
          d="M50 5v8M50 87v8M5 50h8M87 50h8"
          stroke={INK_SUMI.cinnabarDeep}
          strokeWidth="2.4"
          strokeLinecap="round"
          opacity="0.82"
        />
      </g>
    </svg>
  );

  return (
    <>
      <svg width="0" height="0" className="absolute">
        <defs>
          <InkBrushFilterDef id={inkFilterId} scale={2.3} baseFrequency={0.075} />
        </defs>
      </svg>

      {/* 1. Ancient calligraphic blood-ink seal split behind & in front of caster feet */}
      <SplitDepthRing
        boxStyle={{
          left: centerX,
          bottom: 10,
          width: bbSealSize,
          height: bbSealSize,
          marginLeft: -bbSealSize / 2,
          marginBottom: -bbSealSize / 2,
        }}
        animStyle={{
          animationName: 'bb-seal',
          animationDuration: dur,
          animationTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
          animationFillMode: 'both',
        }}
      >
        {bbSealContent}
      </SplitDepthRing>

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden z-[21]"
      >

      {/* 2. Two cursive ink-and-cinnabar qi brush ribbons flanking the caster */}
      {[-1, 1].map((side) => {
        const offsetX = side * (isBeast ? 46 : 30);
        const rw = isBeast ? 34 : 26;
        return (
          <svg
            key={side}
            viewBox="0 0 30 98"
            className="anim-fb-piece absolute overflow-visible"
            style={{
              left: `calc(${centerX} + ${offsetX}px)`,
              bottom: 12,
              width: rw,
              height: ribbonH,
              marginLeft: -rw / 2,
              transform: side === -1 ? 'scaleX(-1)' : undefined,
              animationName: 'bb-ribbon',
              animationDuration: dur,
              animationDelay: `${(side === 1 ? 35 : 0) * speedScale}ms`,
              animationTimingFunction: 'ease-out',
              animationFillMode: 'both',
            }}
          >
            <defs>
              <linearGradient id={`${ribbonGradId}-${side}`} x1="50%" y1="100%" x2="50%" y2="0%">
                <stop offset="0%" stopColor={INK_SUMI.deep} stopOpacity="0" />
                <stop offset="25%" stopColor={INK_SUMI.cinnabarDeep} stopOpacity="0.92" />
                <stop offset="68%" stopColor={INK_SUMI.cinnabar} stopOpacity="0.8" />
                <stop offset="100%" stopColor={INK_SUMI.ochre} stopOpacity="0" />
              </linearGradient>
            </defs>
            <g filter={`url(#${inkFilterId})`}>
              {/* Dark ink shadow spine */}
              <path
                d="M15 95 C4 76, 25 56, 12 36 C6 24, 21 13, 16 2 C23 19, 13 31, 19 46 C27 64, 11 79, 15 95 Z"
                fill={`url(#${ribbonGradId}-${side})`}
              />
              {/* Dry-brush outer ink contour */}
              <path
                d="M14 90 C6 74, 22 57, 13 38 C8 27, 18 16, 16 5"
                fill="none"
                stroke={INK_SUMI.deep}
                strokeWidth="1.6"
                strokeLinecap="round"
                opacity="0.72"
              />
            </g>
          </svg>
        );
      })}

      {/* 3. Broken ink-brush chest pulse arc */}
      <div
        className="anim-fb-piece absolute"
        style={{
          left: centerX,
          bottom: torsoY,
          width: (compact ? 70 : 82) * (isBeast ? 1.32 : 1),
          height: (compact ? 70 : 82) * (isBeast ? 1.32 : 1),
          marginLeft: -((compact ? 70 : 82) * (isBeast ? 1.32 : 1)) / 2,
          marginBottom: -((compact ? 70 : 82) * (isBeast ? 1.32 : 1)) / 2,
          animationName: 'bb-pulse',
          animationDuration: dur,
          animationTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
          animationFillMode: 'both',
        }}
      >
        <svg viewBox="0 0 80 80" className="w-full h-full overflow-visible">
          <g filter={`url(#${inkFilterId})`}>
            <path
              d="M14 44 C12 24, 28 10, 46 13 C64 16, 72 34, 65 52 C59 66, 39 72, 24 63"
              fill="none"
              stroke={INK_SUMI.cinnabar}
              strokeWidth="2.8"
              strokeLinecap="round"
              opacity="0.88"
            />
            <path
              d="M22 20 C35 10, 56 14, 64 29"
              fill="none"
              stroke={INK_SUMI.deep}
              strokeWidth="1.5"
              strokeLinecap="round"
              opacity="0.72"
            />
          </g>
        </svg>
      </div>

      {/* 4. Painted ink-blood droplets rising */}
      {BLOOD_DROPS.map((d, idx) => (
        <svg
          key={idx}
          viewBox="0 0 12 16"
          className="anim-fb-piece absolute overflow-visible"
          style={
            {
              left: `calc(${centerX} + ${d.offsetX * scaleW}px)`,
              bottom: d.bottomPx * (isBeast ? 1.3 : 1),
              width: d.size * 1.4,
              height: d.size * 1.8,
              marginLeft: -(d.size * 0.7),
              '--bb-rise': `${d.risePx * (isBeast ? 1.35 : 1)}px`,
              animationName: 'bb-drop',
              animationDuration: dur,
              animationDelay: `${d.delayMs * speedScale}ms`,
              animationTimingFunction: 'ease-out',
              animationFillMode: 'both',
            } as React.CSSProperties
          }
        >
          <path
            d="M6 1 C8 5, 10 8, 9.5 11.5 C9 14, 3 14, 2.5 11.5 C2 8, 4 5, 6 1 Z"
            fill={d.color}
            stroke={INK_SUMI.deep}
            strokeWidth="0.9"
            opacity="0.92"
          />
        </svg>
      ))}
    </div>
    </>
  );
};

/* ===== Skill FX 04: Tịch Dương (sunset) ===== */
const SUNSET_MOTES = [
  { offsetX: -32, bottomPx: 30, risePx: -48, size: 4.0, delayMs: 0, color: INK_SUMI.ochre },
  { offsetX: -14, bottomPx: 52, risePx: -56, size: 3.4, delayMs: 60, color: INK_SUMI.deep },
  { offsetX: 8, bottomPx: 26, risePx: -42, size: 4.2, delayMs: 110, color: INK_SUMI.cinnabar },
  { offsetX: 24, bottomPx: 44, risePx: -54, size: 3.6, delayMs: 45, color: INK_SUMI.goldWash },
  { offsetX: 34, bottomPx: 34, risePx: -40, size: 3.2, delayMs: 90, color: INK_SUMI.deep },
];

const SunsetEffect: React.FC<{
  casterSide: 'player' | 'enemy';
  enemyKind: 'human' | 'beast';
  speedScale: number;
  compact?: boolean;
}> = ({ casterSide, enemyKind, speedScale, compact = false }) => {
  const uid = React.useId();
  const dur = `${SKILL_EFFECT_META.sunset.durationMs * speedScale}ms`;
  const isPlayerCaster = casterSide === 'player';
  const isBeast = !isPlayerCaster && enemyKind === 'beast';
  const centerX = isPlayerCaster ? '25%' : '75%';
  const sunY = isBeast ? (compact ? 116 : 138) : compact ? 68 : 78;
  const sunSize = (compact ? 98 : 114) * (isBeast ? 1.38 : 1);
  const scaleW = isBeast ? 1.4 : 1;
  const inkFilterId = `sunInk-${uid}`;

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden z-[9]">
      {/* Hand-brushed dusk sun painting strictly behind fighter sprite (z-[9] < sprite z-10) */}
      <div
        className="anim-fb-piece absolute"
        style={{
          left: centerX,
          bottom: sunY,
          width: sunSize,
          height: sunSize,
          marginLeft: -sunSize / 2,
          marginBottom: -sunSize / 2,
          animationName: 'sun-disk',
          animationDuration: dur,
          animationTimingFunction: 'cubic-bezier(0.2, 0.85, 0.25, 1)',
          animationFillMode: 'both',
        }}
      >
        <svg viewBox="0 0 120 120" className="w-full h-full overflow-visible">
          <defs>
            <InkBrushFilterDef id={inkFilterId} scale={2.4} baseFrequency={0.07} />
            <radialGradient id={`sunG-${uid}`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={INK_SUMI.parchmentCore} stopOpacity="0.86" />
              <stop offset="44%" stopColor={INK_SUMI.ochre} stopOpacity="0.7" />
              <stop offset="78%" stopColor={INK_SUMI.cinnabar} stopOpacity="0.34" />
              <stop offset="100%" stopColor={INK_SUMI.cinnabarDeep} stopOpacity="0" />
            </radialGradient>
          </defs>
          <g filter={`url(#${inkFilterId})`}>
            {/* Mineral ink-wash sun disc */}
            <circle cx="60" cy="60" r="52" fill={`url(#sunG-${uid})`} />
            {/* Broken charcoal calligraphy Enso frame */}
            <path
              d="M24 44 C31 20, 62 12, 85 25 C103 37, 106 67, 90 85 C74 103, 42 104, 26 86 C16 74, 17 57, 24 44 C20 60, 23 76, 34 85 C49 97, 74 94, 86 78 C99 61, 95 38, 80 28 C61 17, 35 24, 24 44 Z"
              fill={INK_SUMI.deep}
              opacity="0.78"
            />
            {/* Inner vermilion brush halo */}
            <path
              d="M29 66 C26 44, 41 25, 62 24 C81 23, 95 39, 93 58"
              fill="none"
              stroke={INK_SUMI.cinnabar}
              strokeWidth="2.4"
              strokeLinecap="round"
              opacity="0.82"
            />
            {/* Distant ink-wash ridge & cloud veil across lower sun */}
            <path
              d="M18 76 Q42 64 62 72 T104 71"
              fill="none"
              stroke={INK_SUMI.mid}
              strokeWidth="2.6"
              strokeLinecap="round"
              opacity="0.58"
            />
            <circle cx="96" cy="34" r="1.8" fill={INK_SUMI.deep} opacity="0.75" />
            <circle cx="22" cy="88" r="1.5" fill={INK_SUMI.cinnabar} opacity="0.8" />
          </g>
        </svg>
      </div>

      {/* Calligraphic horizontal dusk brush strokes (nhất tự hoành bút) */}
      {[sunY - 22, sunY - 8].map((y, idx) => {
        const w = (idx === 0 ? 124 : 94) * scaleW;
        return (
          <svg
            key={idx}
            viewBox="0 0 120 12"
            className="anim-fb-piece absolute overflow-visible"
            style={{
              left: centerX,
              bottom: y - 5,
              width: w,
              height: 12,
              marginLeft: -w / 2,
              animationName: 'sun-horizon',
              animationDuration: dur,
              animationDelay: `${idx * 45 * speedScale}ms`,
              animationTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
              animationFillMode: 'both',
            }}
          >
            <g filter={`url(#${inkFilterId})`}>
              <path
                d={
                  idx === 0
                    ? 'M4 6 C26 3.5, 62 4, 114 5.5 C86 8, 42 8.5, 4 6 Z'
                    : 'M8 6 C30 4, 72 4.5, 112 6 C80 8, 34 8, 8 6 Z'
                }
                fill={idx === 0 ? INK_SUMI.deep : INK_SUMI.cinnabar}
                opacity={idx === 0 ? 0.78 : 0.82}
              />
              <path
                d="M22 5.8 Q60 5 96 5.8"
                fill="none"
                stroke={INK_SUMI.goldWash}
                strokeWidth="1.4"
                strokeLinecap="round"
                opacity="0.88"
              />
            </g>
          </svg>
        );
      })}

      {/* Rising ink-gold & cinnabar brush flecks */}
      {SUNSET_MOTES.map((m, idx) => (
        <svg
          key={idx}
          viewBox="0 0 10 10"
          className="anim-fb-piece absolute overflow-visible"
          style={
            {
              left: `calc(${centerX} + ${m.offsetX * scaleW}px)`,
              bottom: m.bottomPx * (isBeast ? 1.25 : 1),
              width: m.size * 1.8,
              height: m.size * 1.8,
              marginLeft: -(m.size * 0.9),
              '--sun-rise': `${m.risePx * (isBeast ? 1.25 : 1)}px`,
              animationName: 'sun-mote',
              animationDuration: dur,
              animationDelay: `${m.delayMs * speedScale}ms`,
              animationTimingFunction: 'ease-out',
              animationFillMode: 'both',
            } as React.CSSProperties
          }
        >
          <path d="M5 1 Q7.5 4.5 6.5 8 Q3.5 8.5 2.5 5 Q3.5 2.5 5 1 Z" fill={m.color} opacity="0.88" />
        </svg>
      ))}
    </div>
  );
};

/* ===== Skill FX 05: Vụ Ẩn (mist_hide) ===== */
const MIST_WISPS = [
  { bottomPx: 14, width: 118, height: 32, x0: -28, x1: 12, x2: 28, delayMs: 0, flip: false },
  { bottomPx: 34, width: 102, height: 26, x0: 24, x1: -10, x2: -28, delayMs: 55, flip: true },
  { bottomPx: 54, width: 88, height: 22, x0: -18, x1: 14, x2: 26, delayMs: 110, flip: false },
];

const MistHideEffect: React.FC<{
  casterSide: 'player' | 'enemy';
  enemyKind: 'human' | 'beast';
  speedScale: number;
}> = ({ casterSide, enemyKind, speedScale }) => {
  const uid = React.useId();
  const dur = `${SKILL_EFFECT_META.mist_hide.durationMs * speedScale}ms`;
  const isPlayerCaster = casterSide === 'player';
  const isBeast = !isPlayerCaster && enemyKind === 'beast';
  const centerX = isPlayerCaster ? '25%' : '75%';
  const scale = isBeast ? 1.48 : 1;
  const inkFilterId = `mhInk-${uid}`;

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden z-[15]">
      <svg width="0" height="0" className="absolute">
        <defs>
          <InkBrushFilterDef id={inkFilterId} scale={2.8} baseFrequency={0.065} />
        </defs>
      </svg>

      {/* Three curling sumi-e auspicious cloud-mist ribbons (tường vân thủy mặc) */}
      {MIST_WISPS.map((w, idx) => {
        const ww = w.width * scale;
        const wh = w.height * scale;
        return (
          <svg
            key={idx}
            viewBox="0 0 120 32"
            className="anim-fb-piece absolute overflow-visible"
            style={
              {
                left: centerX,
                bottom: w.bottomPx * (isBeast ? 1.3 : 1),
                width: ww,
                height: wh,
                marginLeft: -ww / 2,
                '--mh-x0': `${w.x0}px`,
                '--mh-x1': `${w.x1}px`,
                '--mh-x2': `${w.x2}px`,
                animationName: 'mh-wisp',
                animationDuration: dur,
                animationDelay: `${w.delayMs * speedScale}ms`,
                animationTimingFunction: 'ease-in-out',
                animationFillMode: 'both',
              } as React.CSSProperties
            }
          >
            <defs>
              <linearGradient id={`mhGrad-${uid}-${idx}`} x1="0%" y1="50%" x2="100%" y2="50%">
                <stop offset="0%" stopColor={INK_SUMI.indigoDeep} stopOpacity="0" />
                <stop offset="28%" stopColor={INK_SUMI.mistBlue} stopOpacity="0.62" />
                <stop offset="56%" stopColor={INK_SUMI.icePaper} stopOpacity="0.72" />
                <stop offset="82%" stopColor={INK_SUMI.celadon} stopOpacity="0.45" />
                <stop offset="100%" stopColor={INK_SUMI.indigoDeep} stopOpacity="0" />
              </linearGradient>
            </defs>
            <g filter={`url(#${inkFilterId})`} transform={w.flip ? 'translate(120 0) scale(-1 1)' : undefined}>
              {/* Layered ink-wash cloud body */}
              <path
                d="M4 22 C18 11, 34 10, 48 16 C60 6, 78 6, 90 15 C100 12, 110 15, 116 21 C96 27, 28 28, 4 22 Z"
                fill={`url(#mhGrad-${uid}-${idx})`}
              />
              {/* Delicate traditional cloud-scroll ink contour */}
              <path
                d="M12 21 C24 12, 36 12, 47 17 C58 8, 76 9, 86 17 C94 14, 102 16, 108 20"
                fill="none"
                stroke={INK_SUMI.indigoDeep}
                strokeWidth="1.5"
                strokeLinecap="round"
                opacity="0.58"
              />
              <path
                d="M36 22 C54 20, 74 20, 92 22"
                fill="none"
                stroke={INK_SUMI.indigo}
                strokeWidth="1.1"
                strokeLinecap="round"
                opacity="0.45"
              />
            </g>
          </svg>
        );
      })}

      {/* 4 brushed ink-dew drops floating upward */}
      {[-26, -8, 12, 28].map((ox, idx) => (
        <svg
          key={idx}
          viewBox="0 0 10 14"
          className="anim-fb-piece absolute overflow-visible"
          style={{
            left: `calc(${centerX} + ${ox * scale}px)`,
            bottom: (24 + (idx % 2) * 18) * (isBeast ? 1.2 : 1),
            width: 6,
            height: 8.5,
            marginLeft: -3,
            animationName: 'mh-drop',
            animationDuration: dur,
            animationDelay: `${idx * 60 * speedScale}ms`,
            animationTimingFunction: 'ease-out',
            animationFillMode: 'both',
          }}
        >
          <path
            d="M5 1 C7 4.5, 8.5 7.5, 8 10 C7.5 12, 2.5 12, 2 10 C1.5 7.5, 3 4.5, 5 1 Z"
            fill={idx % 2 === 0 ? INK_SUMI.icePaper : INK_SUMI.celadon}
            stroke={INK_SUMI.indigoDeep}
            strokeWidth="1.0"
            opacity="0.86"
          />
        </svg>
      ))}
    </div>
  );
};

/* ===== Skill FX 06: Đại Bộc Bố (giant_waterfall — Great Wave crashing into enemy) ===== */
const WATERFALL_DROPS = [
  { sx: -46, sy: -32, size: 5.8, color: INK_SUMI.indigoDeep, delayMs: 0 },
  { sx: -32, sy: -54, size: 5.0, color: INK_SUMI.celadon, delayMs: 28 },
  { sx: -12, sy: -62, size: 4.8, color: INK_SUMI.icePaper, delayMs: 48 },
  { sx: 18, sy: -58, size: 5.4, color: INK_SUMI.indigo, delayMs: 22 },
  { sx: 38, sy: -42, size: 5.6, color: INK_SUMI.indigoDeep, delayMs: 40 },
  { sx: 50, sy: -26, size: 4.8, color: INK_SUMI.celadon, delayMs: 14 },
];

const GiantWaterfallEffect: React.FC<{
  casterSide: 'player' | 'enemy';
  enemyKind: 'human' | 'beast';
  speedScale: number;
  compact?: boolean;
}> = ({ casterSide, enemyKind, speedScale, compact = false }) => {
  const uid = React.useId().replace(/:/g, '');
  const targetIsEnemy = casterSide === 'player';
  const isBeast = targetIsEnemy && enemyKind === 'beast';
  const targetX = targetIsEnemy ? '75%' : '25%';
  const dur = `${SKILL_EFFECT_META.giant_waterfall.durationMs * speedScale}ms`;
  const iceW = (compact ? 104 : 124) * (isBeast ? 1.38 : 1);
  const iceH = (compact ? 122 : 146) * (isBeast ? 1.32 : 1);
  const ringW = (compact ? 124 : 144) * (isBeast ? 1.4 : 1);
  const inkFilterId = `wfInk-${uid}`;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-visible"
    >
      <svg aria-hidden="true" width="0" height="0" className="absolute pointer-events-none">
        <defs>
          <InkBrushFilterDef id={inkFilterId} scale={2.3} baseFrequency={0.068} />
        </defs>
      </svg>

      {/* Broken ink-ripple ice impact ring split behind & in front of target feet */}
      <SplitDepthRing
        boxStyle={{
          left: targetX,
          bottom: 10,
          width: ringW,
          height: ringW,
          marginLeft: -ringW / 2,
          marginBottom: -ringW / 2,
        }}
        animStyle={{
          animationName: 'wf-splash-ring',
          animationDuration: dur,
          animationTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
          animationFillMode: 'both',
        }}
      >
        <svg viewBox="0 0 100 100" className="w-full h-full overflow-visible">
          <g filter={`url(#${inkFilterId})`}>
            <path
              d="M14 48 C14 24, 34 9, 56 12 C78 15, 92 34, 87 58 C82 80, 60 93, 38 86 C20 80, 12 64, 14 48 C18 66, 30 78, 46 80 C66 82, 81 69, 82 50 C83 32, 69 18, 50 18 C32 18, 19 31, 14 48 Z"
              fill={INK_SUMI.indigoDeep}
              opacity="0.82"
            />
            <path
              d="M24 58 C24 38, 38 24, 56 26 C72 28, 82 42, 78 58"
              fill="none"
              stroke={INK_SUMI.celadon}
              strokeWidth="2.8"
              strokeLinecap="round"
              opacity="0.88"
            />
            <path
              d="M32 66 C44 74, 62 74, 72 64"
              fill="none"
              stroke={INK_SUMI.icePaper}
              strokeWidth="2.4"
              strokeLinecap="round"
              opacity="0.9"
            />
          </g>
        </svg>
      </SplitDepthRing>

      {/* Massive faceted sumi-e glacier iceberg plummeting from sky onto target */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-visible z-[22]">
        <div
          className="anim-fb-piece absolute"
          style={{
            left: targetX,
            bottom: 8,
            width: iceW,
            height: iceH,
            marginLeft: -iceW / 2,
            transformOrigin: '50% 100%',
            animationName: 'wf-wave-surge',
            animationDuration: dur,
            animationTimingFunction: 'cubic-bezier(0.32, 0.04, 0.82, 0.24)',
            animationFillMode: 'both',
          }}
        >
          <svg viewBox="0 -44 128 190" className="w-full h-full overflow-visible">
            <defs>
              <linearGradient id={`wfG-${uid}`} x1="15%" y1="0%" x2="85%" y2="100%">
                <stop offset="0%" stopColor={INK_SUMI.icePaper} stopOpacity="0.96" />
                <stop offset="38%" stopColor={INK_SUMI.mistBlue} stopOpacity="0.9" />
                <stop offset="76%" stopColor={INK_SUMI.celadon} stopOpacity="0.88" />
                <stop offset="100%" stopColor={INK_SUMI.indigo} stopOpacity="0.94" />
              </linearGradient>
            </defs>

            {/* Vertical falling ink speed lines trailing behind the glacier */}
            <g stroke={INK_SUMI.indigoDeep} strokeLinecap="round" opacity="0.58">
              <line x1="22" y1="-40" x2="22" y2="24" strokeWidth="2.0" />
              <line x1="48" y1="-46" x2="48" y2="14" strokeWidth="2.6" />
              <line x1="82" y1="-42" x2="82" y2="18" strokeWidth="2.2" />
              <line x1="106" y1="-34" x2="106" y2="28" strokeWidth="1.8" />
            </g>

            <g filter={`url(#${inkFilterId})`}>
              {/* Outer jagged glacial boulder silhouette */}
              <polygon
                points="28,12 64,2 102,16 118,62 104,116 74,142 36,134 10,92 14,44"
                fill={`url(#wfG-${uid})`}
                stroke={INK_SUMI.deep}
                strokeWidth="3.2"
                strokeLinejoin="round"
              />
              {/* Bright Xuan-paper upper crystal facet */}
              <polygon
                points="28,12 64,2 82,42 52,58 14,44"
                fill={INK_SUMI.icePaper}
                fillOpacity="0.86"
                stroke={INK_SUMI.indigoDeep}
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
              {/* Mid shadowed glacial facet */}
              <polygon
                points="82,42 102,16 118,62 94,86 72,64"
                fill={INK_SUMI.indigo}
                fillOpacity="0.46"
                stroke={INK_SUMI.indigoDeep}
                strokeWidth="1.3"
                strokeLinejoin="round"
              />
              {/* Lower dense crystal keel */}
              <polygon
                points="52,58 72,64 94,86 74,142 36,134 10,92"
                fill={INK_SUMI.celadon}
                fillOpacity="0.42"
                stroke={INK_SUMI.indigoDeep}
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
              {/* Crisp dry-brush crack & specular lines */}
              <path
                d="M64 2 L52 58 L74 142 M14 44 L52 58 L94 86 M36 22 L42 42 M66 74 L58 108"
                fill="none"
                stroke={INK_SUMI.icePaper}
                strokeWidth="2.1"
                strokeLinecap="round"
                opacity="0.88"
              />
              <path
                d="M84 52 L98 108 M26 78 L46 114"
                fill="none"
                stroke={INK_SUMI.deep}
                strokeWidth="1.6"
                strokeLinecap="round"
                opacity="0.65"
              />
            </g>
          </svg>
        </div>

        {/* Shattering ink-outlined glacial ice shards bursting on impact */}
        {WATERFALL_DROPS.map((d, idx) => (
          <svg
            key={idx}
            viewBox="0 0 14 14"
            className="anim-fb-piece absolute overflow-visible"
            style={
              {
                left: targetX,
                bottom: 20,
                width: d.size * 2.2,
                height: d.size * 2.2,
                marginLeft: -d.size * 1.1,
                '--sx': `${d.sx * (isBeast ? 1.3 : 1)}px`,
                '--sy': `${d.sy * (isBeast ? 1.3 : 1)}px`,
                animationName: 'wf-drop',
                animationDuration: dur,
                animationDelay: `${d.delayMs * speedScale}ms`,
                animationTimingFunction: 'cubic-bezier(0.18, 0.8, 0.25, 1)',
                animationFillMode: 'both',
              } as React.CSSProperties
            }
          >
            <polygon
              points="7,1 12,5 10,12 3,13 2,6"
              fill={idx % 2 === 0 ? INK_SUMI.icePaper : d.color}
              stroke={INK_SUMI.deep}
              strokeWidth="1.2"
              strokeLinejoin="round"
              opacity="0.94"
            />
          </svg>
        ))}
      </div>
    </div>
  );
};

/* ===== Skill FX 07: Băng Tinh Kiếm (crystal_blade) ===== */
const ICE_SHARDS = [
  { sx: 36, sy: -26, size: 7, rot: 28 },
  { sx: 42, sy: 12, size: 6, rot: -20 },
  { sx: -28, sy: -30, size: 6.5, rot: -38 },
  { sx: -34, sy: 18, size: 6, rot: 45 },
  { sx: 6, sy: -38, size: 6.5, rot: 8 },
];

const CrystalBladeEffect: React.FC<{
  casterSide: 'player' | 'enemy';
  enemyKind: 'human' | 'beast';
  speedScale: number;
  compact?: boolean;
}> = ({ casterSide, enemyKind, speedScale, compact = false }) => {
  const uid = React.useId();
  const isPlayerCast = casterSide === 'player';
  const geom = getFireballGeometry(casterSide, enemyKind, compact);
  const palm = getPlayerPoseOrigin('palm', compact);
  const startXCss = isPlayerCast ? palm.xCss : geom.startX;
  const startYVal = isPlayerCast ? palm.yBottom : parseFloat(geom.startY);
  const startYCss = `${startYVal}px`;
  const stageRef = React.useRef<HTMLDivElement>(null);
  const stageSize = useStageSize(stageRef);
  const measuredDelta = stageSize
    ? {
        dx:
          (parseFloat(geom.endX) / 100) * stageSize.width -
          (isPlayerCast
            ? stageSize.width * palm.xPct + palm.offsetX
            : (parseFloat(geom.startX) / 100) * stageSize.width),
        dy: startYVal - parseFloat(geom.endY),
      }
    : { dx: geom.dxPx, dy: geom.dyPx };

  const dur = `${SKILL_EFFECT_META.crystal_blade.durationMs * speedScale}ms`;
  const angleDeg = (Math.atan2(measuredDelta.dy, Math.abs(measuredDelta.dx) || 1) * 180) / Math.PI;
  const sparkDir = geom.mirror ? -1 : 1;
  const crystalSize = compact ? 68 : 78;
  const inkFilterId = `cbInk-${uid}`;

  return (
    <div
      ref={stageRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-visible z-[22]"
    >
      {/* 1. Brushed indigo-ink frost sword flying straight from open palm */}
      <div
        className="anim-fb-piece absolute"
        style={
          {
            left: startXCss,
            bottom: startYCss,
            width: compact ? 80 : 90,
            height: compact ? 26 : 28,
            marginLeft: compact ? -40 : -45,
            marginBottom: compact ? -13 : -14,
            '--cb-dx': `${measuredDelta.dx}px`,
            '--cb-dy': `${measuredDelta.dy}px`,
            animationName: 'cb-lance',
            animationDuration: dur,
            animationTimingFunction: 'cubic-bezier(0.24, 0.04, 0.78, 1)',
            animationFillMode: 'both',
          } as React.CSSProperties
        }
      >
        <svg
          viewBox="0 0 124 34"
          className="w-full h-full overflow-visible"
          style={{ transform: `${geom.mirror ? 'scaleX(-1) ' : ''}rotate(${angleDeg}deg)` }}
        >
          <defs>
            <InkBrushFilterDef id={inkFilterId} scale={1.9} baseFrequency={0.09} />
            <linearGradient id={`cbBlade-${uid}`} x1="0%" y1="50%" x2="100%" y2="50%">
              <stop offset="0%" stopColor={INK_SUMI.indigoDeep} stopOpacity="0" />
              <stop offset="30%" stopColor={INK_SUMI.indigo} stopOpacity="0.82" />
              <stop offset="76%" stopColor={INK_SUMI.mistBlue} stopOpacity="0.95" />
              <stop offset="100%" stopColor={INK_SUMI.icePaper} stopOpacity="1" />
            </linearGradient>
          </defs>
          <g filter={`url(#${inkFilterId})`}>
            {/* Dry-brush frost sword wake */}
            <path d="M4 17 C36 12, 72 8, 118 17 C72 26, 36 22, 4 17 Z" fill={`url(#cbBlade-${uid})`} />
            {/* Ink outline defining classic double-edged jian blade */}
            <path
              d="M32 17 L88 10 L118 17 L88 24 Z"
              fill={INK_SUMI.icePaper}
              fillOpacity="0.72"
              stroke={INK_SUMI.indigoDeep}
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            <line x1="22" y1="17" x2="112" y2="17" stroke={INK_SUMI.indigoDeep} strokeWidth="1.3" opacity="0.85" />
            {/* Ink tassel guard flick */}
            <path d="M36 9 L42 17 L36 25" fill="none" stroke={INK_SUMI.indigoDeep} strokeWidth="2" strokeLinecap="round" />
          </g>
        </svg>
      </div>

      {/* 2. Woodblock-ink frost crystal cluster erupting on target chest */}
      <div
        className="anim-fb-piece absolute"
        style={{
          left: geom.endX,
          bottom: geom.endY,
          width: crystalSize,
          height: crystalSize,
          marginLeft: -crystalSize / 2,
          marginBottom: -crystalSize / 2,
          animationName: 'cb-crystal',
          animationDuration: dur,
          animationTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
          animationFillMode: 'both',
        }}
      >
        <svg viewBox="0 0 80 80" className="w-full h-full overflow-visible">
          <g filter={`url(#${inkFilterId})`}>
            {/* Center tall brushed ice spire */}
            <polygon points="40,6 51,38 40,68 29,38" fill={INK_SUMI.icePaper} fillOpacity="0.78" stroke={INK_SUMI.indigoDeep} strokeWidth="1.8" strokeLinejoin="round" />
            <line x1="40" y1="10" x2="40" y2="64" stroke={INK_SUMI.indigo} strokeWidth="1.3" opacity="0.72" />
            {/* Left angled frost spire */}
            <polygon points="18,22 35,42 30,63 15,44" fill={INK_SUMI.mistBlue} fillOpacity="0.7" stroke={INK_SUMI.indigoDeep} strokeWidth="1.5" strokeLinejoin="round" />
            {/* Right angled frost spire */}
            <polygon points="62,21 65,46 50,63 45,42" fill={INK_SUMI.celadon} fillOpacity="0.62" stroke={INK_SUMI.indigoDeep} strokeWidth="1.5" strokeLinejoin="round" />
            {/* Broken charcoal hexagonal seal frame */}
            <path
              d="M40 13 L63 26 L63 53 L40 67 L17 53 L17 26"
              fill="none"
              stroke={INK_SUMI.indigoDeep}
              strokeWidth="1.4"
              strokeDasharray="9 5 4 4"
              opacity="0.72"
            />
          </g>
        </svg>
      </div>

      {/* 3. Ink-outlined diamond frost splinters */}
      {ICE_SHARDS.map((sh, idx) => (
        <svg
          key={idx}
          viewBox="0 0 12 12"
          className="anim-fb-piece absolute overflow-visible"
          style={
            {
              left: geom.endX,
              bottom: geom.endY,
              width: sh.size * 1.5,
              height: sh.size * 1.5,
              marginLeft: -(sh.size * 1.5) / 2,
              marginBottom: -(sh.size * 1.5) / 2,
              '--sx': `${sh.sx * sparkDir}px`,
              '--sy': `${sh.sy}px`,
              animationName: 'cb-shard',
              animationDuration: dur,
              animationTimingFunction: 'cubic-bezier(0.14, 0.85, 0.25, 1)',
              animationFillMode: 'both',
            } as React.CSSProperties
          }
        >
          <polygon
            points="6,0 9.5,6 6,12 2.5,6"
            fill={idx % 2 === 0 ? INK_SUMI.icePaper : INK_SUMI.mistBlue}
            stroke={INK_SUMI.indigoDeep}
            strokeWidth="1.15"
            transform={`rotate(${sh.rot} 6 6)`}
          />
        </svg>
      ))}
    </div>
  );
};

/* Persistent frozen sumi-e ice prism encasing fighter until ice shatters */
export const FrozenIceMark: React.FC<{
  side: 'player' | 'enemy';
  enemyKind: 'human' | 'beast';
  compact?: boolean;
}> = ({ side, enemyKind, compact = false }) => {
  const uid = React.useId();
  const isBeast = side === 'enemy' && enemyKind === 'beast';
  const targetX = side === 'player' ? '25%' : '75%';
  const prismW = isBeast ? (compact ? 128 : 148) : compact ? 74 : 86;
  const prismH = isBeast ? (compact ? 160 : 184) : compact ? 104 : 118;
  const inkFilterId = `iceMarkInk-${uid}`;

  return (
    <div
      aria-hidden="true"
      className="anim-ice-freeze pointer-events-none absolute z-[23]"
      style={{
        left: targetX,
        bottom: 0,
        width: prismW,
        height: prismH,
        marginLeft: -prismW / 2,
      }}
    >
      <svg viewBox="0 0 120 172" preserveAspectRatio="none" className="w-full h-full overflow-visible">
        <defs>
          <InkBrushFilterDef id={inkFilterId} scale={1.9} baseFrequency={0.075} />
          <linearGradient id={`icePrismG-${uid}`} x1="15%" y1="0%" x2="85%" y2="100%">
            <stop offset="0%" stopColor={INK_SUMI.icePaper} stopOpacity="0.62" />
            <stop offset="48%" stopColor={INK_SUMI.mistBlue} stopOpacity="0.34" />
            <stop offset="100%" stopColor={INK_SUMI.indigo} stopOpacity="0.46" />
          </linearGradient>
        </defs>
        <g filter={`url(#${inkFilterId})`}>
          {/* Generous faceted ice block completely encasing human or wide beast silhouette */}
          <polygon
            points="60,3 108,24 116,164 60,170 4,164 12,24"
            fill={`url(#icePrismG-${uid})`}
            stroke={INK_SUMI.indigoDeep}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          {/* Left bright bevel */}
          <polygon points="60,5 14,26 7,162 40,166 42,30" fill={INK_SUMI.icePaper} fillOpacity="0.32" />
          {/* Jagged side frost spikes at base */}
          <polygon points="0,166 13,124 27,166" fill={INK_SUMI.mistBlue} fillOpacity="0.56" stroke={INK_SUMI.indigoDeep} strokeWidth="1.6" strokeLinejoin="round" />
          <polygon points="93,166 107,120 120,166" fill={INK_SUMI.celadon} fillOpacity="0.5" stroke={INK_SUMI.indigoDeep} strokeWidth="1.6" strokeLinejoin="round" />
          {/* Hairline ink frost cracks across prism */}
          <path
            d="M60 8 L54 68 L69 102 L52 162 M18 46 L48 70 M102 44 L72 78 M24 120 L52 106"
            fill="none"
            stroke={INK_SUMI.indigoDeep}
            strokeWidth="1.35"
            strokeLinecap="round"
            opacity="0.72"
          />
          {/* Pale brushed paper sheen lines */}
          <path
            d="M36 22 L24 134 M84 26 L94 94"
            fill="none"
            stroke={INK_SUMI.icePaper}
            strokeWidth="2.2"
            strokeLinecap="round"
            opacity="0.76"
          />
          {/* Base frost puddle rim */}
          <ellipse cx="60" cy="165" rx="55" ry="6" fill={INK_SUMI.icePaper} fillOpacity="0.45" stroke={INK_SUMI.indigoDeep} strokeWidth="1.2" />
        </g>
      </svg>
    </div>
  );
};

const ICE_SHATTER_PIECES = [
  { sx: -46, sy: -38, sr: -55, w: 18, h: 24, pts: '9,1 17,12 7,23 1,11' },
  { sx: 48, sy: -32, sr: 62, w: 16, h: 22, pts: '8,1 15,10 10,21 2,13' },
  { sx: -34, sy: 18, sr: -110, w: 20, h: 16, pts: '2,8 11,2 19,9 9,15' },
  { sx: 36, sy: 24, sr: 85, w: 18, h: 18, pts: '9,1 17,8 12,17 2,12' },
  { sx: -12, sy: -54, sr: -28, w: 14, h: 20, pts: '7,0 13,11 6,19 1,9' },
  { sx: 16, sy: -48, sr: 36, w: 14, h: 18, pts: '7,1 13,9 8,17 1,10' },
  { sx: -54, sy: -4, sr: -78, w: 14, h: 16, pts: '7,1 13,8 6,15 1,8' },
  { sx: 54, sy: -6, sr: 94, w: 15, h: 17, pts: '8,1 14,8 7,16 1,9' },
];

export const IceShatterEffect: React.FC<{
  side: 'player' | 'enemy';
  enemyKind: 'human' | 'beast';
  speedScale?: number;
  compact?: boolean;
}> = ({ side, enemyKind, speedScale = 1, compact = false }) => {
  const isBeast = side === 'enemy' && enemyKind === 'beast';
  const targetX = side === 'player' ? '25%' : '75%';
  const centerY = isBeast ? (compact ? 67 : 80) : compact ? 48 : 55;
  const dur = `${Math.round(460 * speedScale)}ms`;

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-visible z-[24]">
      {ICE_SHATTER_PIECES.map((p, idx) => (
        <svg
          key={idx}
          viewBox={`0 0 ${p.w} ${p.h}`}
          className="anim-fb-piece absolute overflow-visible"
          style={
            {
              left: targetX,
              bottom: centerY,
              width: p.w * (isBeast ? 1.25 : 1),
              height: p.h * (isBeast ? 1.25 : 1),
              marginLeft: -(p.w * (isBeast ? 1.25 : 1)) / 2,
              marginBottom: -(p.h * (isBeast ? 1.25 : 1)) / 2,
              '--sx': `${p.sx * (isBeast ? 1.3 : 1)}px`,
              '--sy': `${p.sy * (isBeast ? 1.3 : 1)}px`,
              '--sr': `${p.sr}deg`,
              animationName: 'ice-shatter-piece',
              animationDuration: dur,
              animationTimingFunction: 'cubic-bezier(0.14, 0.85, 0.25, 1)',
              animationFillMode: 'both',
            } as React.CSSProperties
          }
        >
          <polygon
            points={p.pts}
            fill={idx % 2 === 0 ? INK_SUMI.icePaper : INK_SUMI.mistBlue}
            fillOpacity="0.88"
            stroke={INK_SUMI.indigoDeep}
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
        </svg>
      ))}
    </div>
  );
};

/* ===== Skill FX 08: Kỳ Đảo (prayer) ===== */
const PRAYER_PEARLS = [
  { offsetX: -32, bottomPx: 20, risePx: -56, size: 5.0, delayMs: 0 },
  { offsetX: -14, bottomPx: 14, risePx: -66, size: 4.2, delayMs: 80 },
  { offsetX: 6, bottomPx: 22, risePx: -58, size: 5.2, delayMs: 40 },
  { offsetX: 24, bottomPx: 16, risePx: -62, size: 4.0, delayMs: 110 },
  { offsetX: 34, bottomPx: 28, risePx: -48, size: 3.8, delayMs: 150 },
];

const PrayerEffect: React.FC<{
  casterSide: 'player' | 'enemy';
  enemyKind: 'human' | 'beast';
  speedScale: number;
  compact?: boolean;
}> = ({ casterSide, enemyKind, speedScale, compact = false }) => {
  const uid = React.useId();
  const dur = `${SKILL_EFFECT_META.prayer.durationMs * speedScale}ms`;
  const isPlayerCaster = casterSide === 'player';
  const isBeast = !isPlayerCaster && enemyKind === 'beast';
  const centerX = isPlayerCaster ? '25%' : '75%';
  const torsoY = isBeast ? (compact ? 94 : 114) : compact ? 54 : 62;
  const domeSize = (compact ? 102 : 116) * (isBeast ? 1.56 : 1);
  const inkFilterId = `prInk-${uid}`;

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden z-[15]">
      {/* Ink-wash jade-water protective Enso dome */}
      <div
        className="anim-fb-piece absolute"
        style={{
          left: centerX,
          bottom: torsoY,
          width: domeSize,
          height: domeSize,
          marginLeft: -domeSize / 2,
          marginBottom: -domeSize / 2,
          animationName: 'pr-dome',
          animationDuration: dur,
          animationTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
          animationFillMode: 'both',
        }}
      >
        <svg viewBox="0 0 120 120" className="w-full h-full overflow-visible">
          <defs>
            <InkBrushFilterDef id={inkFilterId} scale={2.2} baseFrequency={0.075} />
            <radialGradient id={`prDome-${uid}`} cx="50%" cy="44%" r="52%">
              <stop offset="0%" stopColor={INK_SUMI.icePaper} stopOpacity="0.06" />
              <stop offset="68%" stopColor={INK_SUMI.jadeWater} stopOpacity="0.16" />
              <stop offset="92%" stopColor={INK_SUMI.mistBlue} stopOpacity="0.46" />
              <stop offset="100%" stopColor={INK_SUMI.indigoDeep} stopOpacity="0" />
            </radialGradient>
          </defs>
          <g filter={`url(#${inkFilterId})`}>
            <circle cx="60" cy="60" r="52" fill={`url(#prDome-${uid})`} />
            {/* Broken calligraphic jade-ink shield circle */}
            <path
              d="M22 44 C30 17, 62 9, 86 24 C105 37, 108 69, 91 88 C74 106, 40 106, 23 88 C12 75, 13 58, 22 44 C17 61, 21 78, 33 88 C49 100, 75 97, 88 80 C100 62, 97 38, 81 27 C62 15, 34 23, 22 44 Z"
              fill={INK_SUMI.indigoDeep}
              opacity="0.72"
            />
            <path
              d="M26 42 A42 42 0 0 1 82 26"
              fill="none"
              stroke={INK_SUMI.icePaper}
              strokeWidth="2.4"
              strokeLinecap="round"
              opacity="0.78"
            />
          </g>
        </svg>
      </div>

      {/* Expanding thin brushed jade blessing ripple */}
      <div
        className="anim-fb-piece absolute"
        style={{
          left: centerX,
          bottom: torsoY,
          width: domeSize * 0.9,
          height: domeSize * 0.9,
          marginLeft: -(domeSize * 0.9) / 2,
          marginBottom: -(domeSize * 0.9) / 2,
          animationName: 'pr-ring',
          animationDuration: dur,
          animationTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
          animationFillMode: 'both',
        }}
      >
        <svg viewBox="0 0 100 100" className="w-full h-full overflow-visible">
          <g filter={`url(#${inkFilterId})`}>
            <circle
              cx="50"
              cy="50"
              r="44"
              fill="none"
              stroke={INK_SUMI.jadeWater}
              strokeWidth="2.2"
              strokeDasharray="16 8 6 7"
              strokeLinecap="round"
              opacity="0.88"
            />
          </g>
        </svg>
      </div>

      {/* Rising ink-outlined jade dew beads */}
      {PRAYER_PEARLS.map((p, idx) => (
        <svg
          key={idx}
          viewBox="0 0 12 14"
          className="anim-fb-piece absolute overflow-visible"
          style={
            {
              left: `calc(${centerX} + ${p.offsetX * (isBeast ? 1.45 : 1)}px)`,
              bottom: p.bottomPx * (isBeast ? 1.25 : 1),
              width: p.size * 1.4,
              height: p.size * 1.65,
              marginLeft: -(p.size * 0.7),
              '--pr-rise': `${p.risePx * (isBeast ? 1.25 : 1)}px`,
              animationName: 'pr-pearl',
              animationDuration: dur,
              animationDelay: `${p.delayMs * speedScale}ms`,
              animationTimingFunction: 'ease-out',
              animationFillMode: 'both',
            } as React.CSSProperties
          }
        >
          <path
            d="M6 1 C8.5 5, 10 8, 9 11 C8 13, 4 13, 3 11 C2 8, 3.5 5, 6 1 Z"
            fill={idx % 2 === 0 ? INK_SUMI.icePaper : INK_SUMI.mistBlue}
            stroke={INK_SUMI.jadeWater}
            strokeWidth="1.2"
            opacity="0.9"
          />
        </svg>
      ))}
    </div>
  );
};

/* ===== Skill FX 09: Thổ Lưu Hà (great_mud_river) ===== */
const MUD_BUBBLES = [
  { offsetX: -34, bottomPx: 6, size: 8, delayMs: 0 },
  { offsetX: -12, bottomPx: 4, size: 6.5, delayMs: 90 },
  { offsetX: 16, bottomPx: 7, size: 7.5, delayMs: 40 },
  { offsetX: 36, bottomPx: 5, size: 6, delayMs: 130 },
];

const GreatMudRiverEffect: React.FC<{
  casterSide: 'player' | 'enemy';
  enemyKind: 'human' | 'beast';
  speedScale: number;
  compact?: boolean;
}> = ({ casterSide, enemyKind, speedScale, compact = false }) => {
  const uid = React.useId();
  const dur = `${SKILL_EFFECT_META.great_mud_river.durationMs * speedScale}ms`;
  const targetIsEnemy = casterSide === 'player';
  const isBeast = targetIsEnemy && enemyKind === 'beast';
  const targetX = targetIsEnemy ? '75%' : '25%';
  const poolW = (compact ? 132 : 156) * (isBeast ? 1.25 : 1);
  const poolH = (compact ? 38 : 46) * (isBeast ? 1.18 : 1);
  const inkFilterId = `mudInk-${uid}`;

  return (
    <>
      <svg width="0" height="0" className="absolute">
        <defs>
          <InkBrushFilterDef id={inkFilterId} scale={2.5} baseFrequency={0.07} />
        </defs>
      </svg>

      {/* Brushed ochre & sepia ink mud river split cleanly behind & in front of target feet */}
      <SplitDepthRing
        boxStyle={{
          left: targetX,
          bottom: 2,
          width: poolW,
          height: poolH,
          marginLeft: -poolW / 2,
        }}
        animStyle={{
          transformOrigin: '50% 60%',
          animationName: 'mud-pool',
          animationDuration: dur,
          animationTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
          animationFillMode: 'both',
        }}
      >
        <svg viewBox="0 0 180 56" preserveAspectRatio="none" className="w-full h-full overflow-visible">
          <g filter={`url(#${inkFilterId})`}>
            <path
              d="M8 29 C10 12, 46 4, 92 5 C138 6, 172 15, 172 30 C172 45, 134 52, 90 52 C44 52, 6 44, 8 29 Z"
              fill={INK_SUMI.umber}
              fillOpacity="0.72"
              stroke={INK_SUMI.earthDeep}
              strokeWidth="2.8"
            />
            <path
              d="M24 30 C28 18, 56 12, 90 12 C126 12, 152 19, 156 30 C158 40, 128 46, 92 46 C54 46, 20 40, 24 30 Z"
              fill="none"
              stroke={INK_SUMI.sandInk}
              strokeWidth="2.2"
              strokeDasharray="18 8 10 6"
              strokeLinecap="round"
              opacity="0.9"
            />
            <ellipse cx="90" cy="31" rx="34" ry="11" fill={INK_SUMI.earthDeep} fillOpacity="0.6" />
            <circle cx="152" cy="14" r="2.6" fill={INK_SUMI.earthDeep} opacity="0.74" />
            <circle cx="28" cy="44" r="2.2" fill={INK_SUMI.rawOchre} opacity="0.82" />
          </g>
        </svg>
      </SplitDepthRing>

      {/* Back mud bubbles (behind legs) */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-visible z-[5]">
        {MUD_BUBBLES.filter((_, i) => i % 2 === 0).map((b, idx) => (
          <svg
            key={`b-${idx}`}
            viewBox="0 0 14 14"
            className="anim-fb-piece absolute overflow-visible"
            style={{
              left: `calc(${targetX} + ${b.offsetX * (isBeast ? 1.35 : 1)}px)`,
              bottom: b.bottomPx + 18,
              width: b.size * 1.4,
              height: b.size * 1.4,
              marginLeft: -(b.size * 0.7),
              animationName: 'mud-bubble',
              animationDuration: dur,
              animationDelay: `${b.delayMs * speedScale}ms`,
              animationTimingFunction: 'ease-in-out',
              animationFillMode: 'both',
            }}
          >
            <circle cx="7" cy="7" r="5" fill={INK_SUMI.rawOchre} stroke={INK_SUMI.earthDeep} strokeWidth="1.4" opacity="0.92" />
            <path d="M4.5 5.2 Q6 3.8 8 4.4" fill="none" stroke={INK_SUMI.clayPaper} strokeWidth="1.1" strokeLinecap="round" opacity="0.8" />
          </svg>
        ))}
      </div>

      {/* Front mud bubbles (in front of ankles) */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-visible z-[21]">
        {MUD_BUBBLES.filter((_, i) => i % 2 === 1).map((b, idx) => (
          <svg
            key={`f-${idx}`}
            viewBox="0 0 14 14"
            className="anim-fb-piece absolute overflow-visible"
            style={{
              left: `calc(${targetX} + ${b.offsetX * (isBeast ? 1.35 : 1)}px)`,
              bottom: b.bottomPx + 2,
              width: b.size * 1.45,
              height: b.size * 1.45,
              marginLeft: -(b.size * 0.72),
              animationName: 'mud-bubble',
              animationDuration: dur,
              animationDelay: `${b.delayMs * speedScale}ms`,
              animationTimingFunction: 'ease-in-out',
              animationFillMode: 'both',
            }}
          >
            <circle cx="7" cy="7" r="5" fill={INK_SUMI.rawOchre} stroke={INK_SUMI.earthDeep} strokeWidth="1.4" opacity="0.92" />
            <path d="M4.5 5.2 Q6 3.8 8 4.4" fill="none" stroke={INK_SUMI.clayPaper} strokeWidth="1.1" strokeLinecap="round" opacity="0.8" />
          </svg>
        ))}
      </div>
    </>
  );
};

/* ===== Skill FX 10: Đất Sét Nổ / Đồng hồ kim hẹn nổ (detonating_clay) ===== */
const CLAY_CRUMBS = [
  { sx: 36, sy: -24, rx: 4.2, ry: 2.6, rot: -26, color: INK_SUMI.clayPaper },
  { sx: 42, sy: 10, rx: 3.6, ry: 2.2, rot: 14, color: INK_SUMI.rawOchre },
  { sx: -28, sy: -28, rx: 4.0, ry: 2.4, rot: -135, color: INK_SUMI.cinnabar },
  { sx: -36, sy: 16, rx: 3.8, ry: 2.2, rot: 150, color: INK_SUMI.goldWash },
  { sx: 8, sy: -38, rx: 3.4, ry: 2.0, rot: -78, color: INK_SUMI.earthDeep },
  { sx: -8, sy: 28, rx: 3.4, ry: 2.2, rot: 95, color: INK_SUMI.umber },
];

// Single source of truth for analog clock placement AND detonation at target torso center so it never jumps
function getClayAnchorY(isBeast: boolean, compact: boolean): number {
  return isBeast ? (compact ? 94 : 114) : compact ? 54 : 62;
}

function getClayMarkSize(compact: boolean): number {
  return compact ? 46 : 54;
}

const CLOCK_TICKS = Array.from({ length: 12 }, (_, i) => {
  const angleRad = ((i * 30 - 90) * Math.PI) / 180;
  const isMajor = i % 3 === 0;
  const rInner = isMajor ? 18.2 : 20.2;
  const rOuter = 23.0;
  return {
    x1: 30 + Math.cos(angleRad) * rInner,
    y1: 30 + Math.sin(angleRad) * rInner,
    x2: 30 + Math.cos(angleRad) * rOuter,
    y2: 30 + Math.sin(angleRad) * rOuter,
    isMajor,
  };
});

const ClockDialGlyphSvg: React.FC<{
  mode: 'ticking' | 'cracked';
  progress?: number;
  drainDurationMs?: number;
  loopHand?: boolean;
}> = ({ mode, progress, drainDurationMs = 2400, loopHand = false }) => {
  const useLiveProgress = mode === 'ticking' && typeof progress === 'number' && Number.isFinite(progress);
  const clampedProgress = useLiveProgress ? Math.min(1, Math.max(0, progress)) : 0;
  const handStyle: React.CSSProperties =
    mode === 'cracked'
      ? { transformOrigin: '30px 30px', transform: 'rotate(360deg)' }
      : useLiveProgress
        ? {
            transformOrigin: '30px 30px',
            transform: `rotate(${clampedProgress * 360}deg)`,
            transition: 'transform 90ms linear',
          }
        : {
            transformOrigin: '30px 30px',
            animationName: 'clay-clock-hand',
            animationDuration: `${drainDurationMs}ms`,
            animationTimingFunction: 'linear',
            animationIterationCount: loopHand ? 'infinite' : '1',
            animationFillMode: 'both',
          };

  return (
    <svg viewBox="0 0 60 60" className="w-full h-full overflow-visible">
      {/* Translucent sand-gold clock face with sumi-ink & antique-bronze bezel */}
      <circle
        cx="30"
        cy="30"
        r="25.5"
        fill="#E5C57B"
        fillOpacity="0.45"
        stroke={INK_SUMI.earthDeep}
        strokeOpacity="0.82"
        strokeWidth="2.4"
      />
      <circle
        cx="30"
        cy="30"
        r="23.4"
        fill="none"
        stroke={INK_SUMI.goldWash}
        strokeOpacity="0.7"
        strokeWidth="1.05"
      />

      {/* 12 dial tick marks */}
      {CLOCK_TICKS.map((t, idx) => (
        <line
          key={idx}
          x1={t.x1}
          y1={t.y1}
          x2={t.x2}
          y2={t.y2}
          stroke={INK_SUMI.earthDeep}
          strokeOpacity={t.isMajor ? 0.88 : 0.56}
          strokeWidth={t.isMajor ? 2.1 : 1.3}
          strokeLinecap="round"
        />
      ))}

      {/* Subtle top crown knob */}
      <rect
        x="26.5"
        y="1.6"
        width="7"
        height="3.2"
        rx="1.2"
        fill={INK_SUMI.earthDeep}
        fillOpacity="0.8"
        stroke={INK_SUMI.goldWash}
        strokeOpacity="0.7"
        strokeWidth="0.9"
      />

      {mode === 'cracked' && (
        <>
          <circle cx="30" cy="30" r="24.5" fill={INK_SUMI.cinnabar} fillOpacity="0.2" />
          <path
            d="M30 8 L24 21 L35 30 L23 41 L32 52"
            fill="none"
            stroke={INK_SUMI.cinnabar}
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M24 21 L14 17 M35 30 L45 27 M23 41 L14 44"
            fill="none"
            stroke={INK_SUMI.earthDeep}
            strokeWidth="1.45"
            strokeLinecap="round"
          />
        </>
      )}

      {/* Red sweeping clock hand (rotates 0deg -> 360deg over exact lifetime) */}
      <g style={handStyle}>
        <line
          x1="30"
          y1="34"
          x2="30"
          y2="11.5"
          stroke="#C92A2A"
          strokeWidth="2.7"
          strokeLinecap="round"
        />
        <polygon points="30,8.2 27.6,13.6 32.4,13.6" fill="#C92A2A" />
      </g>

      {/* Center pin cap */}
      <circle cx="30" cy="30" r="3.1" fill="#C92A2A" stroke={INK_SUMI.earthDeep} strokeWidth="1.15" />
    </svg>
  );
};

const DetonatingClayEffect: React.FC<{
  casterSide: 'player' | 'enemy';
  enemyKind: 'human' | 'beast';
  speedScale: number;
  compact?: boolean;
}> = ({ casterSide, enemyKind, speedScale, compact = false }) => {
  const uid = React.useId().replace(/:/g, '');
  const dur = `${SKILL_EFFECT_META.detonating_clay.durationMs * speedScale}ms`;
  const targetIsEnemy = casterSide === 'player';
  const isBeast = targetIsEnemy && enemyKind === 'beast';
  const targetX = targetIsEnemy ? '75%' : '25%';
  const targetY = getClayAnchorY(isBeast, compact);
  const markSize = getClayMarkSize(compact);
  const inkFilterId = `clayInk-${uid}`;

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-visible z-[25]">
      {/* Cracked analog clock exploding at exact torso-center anchor */}
      <div
        className="anim-fb-piece absolute"
        style={{
          left: targetX,
          bottom: targetY,
          width: markSize,
          height: markSize,
          marginLeft: -markSize / 2,
          marginBottom: -markSize / 2,
          animationName: 'clay-mark',
          animationDuration: dur,
          animationTimingFunction: 'cubic-bezier(0.2, 0.9, 0.25, 1)',
          animationFillMode: 'both',
        }}
      >
        <ClockDialGlyphSvg mode="cracked" />
      </div>

      {/* Broken calligraphy detonation ring */}
      <div
        className="anim-fb-piece absolute"
        style={{
          left: targetX,
          bottom: targetY,
          width: compact ? 78 : 90,
          height: compact ? 78 : 90,
          marginLeft: compact ? -39 : -45,
          marginBottom: compact ? -39 : -45,
          animationName: 'clay-blast-ring',
          animationDuration: dur,
          animationTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
          animationFillMode: 'both',
        }}
      >
        <svg viewBox="0 0 90 90" className="w-full h-full overflow-visible">
          <defs>
            <InkBrushFilterDef id={inkFilterId} scale={2.2} baseFrequency={0.08} />
          </defs>
          <g filter={`url(#${inkFilterId})`}>
            <path
              d="M18 30 C26 12, 56 10, 70 25 C82 39, 78 64, 58 75 C38 86, 14 74, 13 50 C19 66, 38 75, 55 68 C70 61, 74 40, 64 28 C53 16, 30 17, 18 30 Z"
              fill={INK_SUMI.earthDeep}
              opacity="0.86"
            />
            <circle cx="45" cy="45" r="25" fill={INK_SUMI.rawOchre} fillOpacity="0.26" stroke={INK_SUMI.cinnabar} strokeWidth="1.8" strokeDasharray="9 5" />
          </g>
        </svg>
      </div>

      {/* Painted stone & clay ink splinters */}
      {CLAY_CRUMBS.map((c, idx) => (
        <svg
          key={idx}
          viewBox="0 0 12 12"
          className="anim-fb-piece absolute overflow-visible"
          style={
            {
              left: targetX,
              bottom: targetY,
              width: c.rx * 2.4,
              height: c.ry * 2.4,
              marginLeft: -(c.rx * 1.2),
              marginBottom: -(c.ry * 1.2),
              '--sx': `${c.sx}px`,
              '--sy': `${c.sy}px`,
              animationName: 'clay-crumb',
              animationDuration: dur,
              animationTimingFunction: 'cubic-bezier(0.14, 0.85, 0.25, 1)',
              animationFillMode: 'both',
            } as React.CSSProperties
          }
        >
          <polygon
            points="2,6 5,2 10,5 8,10 3,9"
            fill={c.color}
            stroke={INK_SUMI.earthDeep}
            strokeWidth="1"
            transform={`rotate(${c.rot} 6 6)`}
          />
        </svg>
      ))}
    </div>
  );
};

/* ===== Skill FX 11: Thổ Lao (earth_prison) ===== */
const EarthPrisonEffect: React.FC<{
  casterSide: 'player' | 'enemy';
  enemyKind: 'human' | 'beast';
  speedScale: number;
  compact?: boolean;
}> = ({ casterSide, enemyKind, speedScale, compact = false }) => {
  const uid = React.useId();
  const stageRef = React.useRef<HTMLDivElement>(null);
  const targetIsEnemy = casterSide === 'player';
  const isBeast = targetIsEnemy && enemyKind === 'beast';
  const targetX = targetIsEnemy ? '75%' : '25%';
  const casterX = targetIsEnemy ? '25%' : '75%';
  const dur = `${SKILL_EFFECT_META.earth_prison.durationMs * speedScale}ms`;
  const stageSize = useStageSize(stageRef);
  const drainDx = stageSize
    ? (((targetIsEnemy ? 25 : 75) - (targetIsEnemy ? 75 : 25)) / 100) * stageSize.width
    : targetIsEnemy
      ? -180
      : 180;
  const inkFilterId = `epInk-${uid}`;

  const pillars = [
    { offsetX: -36, h: isBeast ? 112 : 76, delayMs: 0 },
    { offsetX: -14, h: isBeast ? 92 : 62, delayMs: 40 },
    { offsetX: 14, h: isBeast ? 92 : 62, delayMs: 40 },
    { offsetX: 36, h: isBeast ? 112 : 76, delayMs: 0 },
  ];

  return (
    <div
      ref={stageRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden z-[15]"
    >
      <svg width="0" height="0" className="absolute">
        <defs>
          <InkBrushFilterDef id={inkFilterId} scale={2.1} baseFrequency={0.08} />
        </defs>
      </svg>

      {/* Four hand-inked mountain-rock prison pillars (phủ bích thốn) */}
      {pillars.map((p, idx) => (
        <div
          key={idx}
          className="anim-fb-piece absolute"
          style={{
            left: `calc(${targetX} + ${p.offsetX * (isBeast ? 1.35 : 1)}px)`,
            bottom: 4,
            width: compact ? 13 : 15,
            height: p.h,
            marginLeft: -(compact ? 6.5 : 7.5),
            transformOrigin: '50% 100%',
            animationName: 'ep-pillar',
            animationDuration: dur,
            animationDelay: `${p.delayMs * speedScale}ms`,
            animationTimingFunction: 'cubic-bezier(0.2, 0.9, 0.25, 1)',
            animationFillMode: 'both',
          }}
        >
          <svg viewBox="0 0 18 80" preserveAspectRatio="none" className="w-full h-full overflow-visible">
            <g filter={`url(#${inkFilterId})`}>
              <polygon points="9,1 16,13 15,79 3,79 2,13" fill={INK_SUMI.umber} stroke={INK_SUMI.earthDeep} strokeWidth="1.8" strokeLinejoin="round" />
              {/* Left lit stone face & dry-brush fissure strokes */}
              <polygon points="9,2 9,78 3,78 3,13" fill={INK_SUMI.sandInk} fillOpacity="0.45" />
              <path d="M9 6 L8 76 M5 26 L12 24 M4 48 L13 46 M6 64 L12 63" fill="none" stroke={INK_SUMI.earthDeep} strokeWidth="1.2" opacity="0.78" />
            </g>
          </svg>
        </div>
      ))}

      {/* Two spirit-ink wisps drained back toward caster */}
      {[0, 90].map((delay, idx) => (
        <svg
          key={idx}
          viewBox="0 0 18 10"
          className="anim-fb-piece absolute overflow-visible"
          style={
            {
              left: targetX,
              bottom: (isBeast ? 78 : 48) + idx * 14,
              width: 14,
              height: 8,
              marginLeft: -7,
              '--ep-dx': `${drainDx}px`,
              animationName: 'ep-drain',
              animationDuration: dur,
              animationDelay: `${delay * speedScale}ms`,
              animationTimingFunction: 'ease-in-out',
              animationFillMode: 'both',
            } as React.CSSProperties
          }
        >
          <path
            d="M1 5 C6 2, 12 2, 17 5 C12 8, 6 8, 1 5 Z"
            fill={INK_SUMI.jadeWater}
            stroke={INK_SUMI.indigoDeep}
            strokeWidth="1"
            opacity="0.92"
          />
          <circle cx="9" cy="5" r="1.8" fill={INK_SUMI.icePaper} opacity="0.9" />
        </svg>
      ))}

      <span className="sr-only" data-caster={casterX} />
    </div>
  );
};

/* ===== Skill FX 12: Thổ Bích (mud_wall) ===== */
const MudWallEffect: React.FC<{
  casterSide: 'player' | 'enemy';
  enemyKind: 'human' | 'beast';
  speedScale: number;
  compact?: boolean;
}> = ({ casterSide, enemyKind, speedScale, compact = false }) => {
  const uid = React.useId();
  const dur = `${SKILL_EFFECT_META.mud_wall.durationMs * speedScale}ms`;
  const isPlayerCaster = casterSide === 'player';
  const isBeast = !isPlayerCaster && enemyKind === 'beast';
  const shieldX = isPlayerCaster
    ? 'calc(25% + 36px)'
    : `calc(75% - ${isBeast ? 52 : 36}px)`;
  const wallH = isBeast ? (compact ? 186 : 212) : compact ? 132 : 148;
  const wallW = compact ? 32 : 38;
  const inkFilterId = `mwInk-${uid}`;

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-visible z-[21]">
      {/* Ink-drawn stone monolith rampart */}
      <div
        className="anim-fb-piece absolute"
        style={{
          left: shieldX,
          bottom: 4,
          width: wallW,
          height: wallH,
          marginLeft: -wallW / 2,
          transformOrigin: '50% 100%',
          animationName: 'mw-rise',
          animationDuration: dur,
          animationTimingFunction: 'cubic-bezier(0.2, 0.9, 0.25, 1)',
          animationFillMode: 'both',
        }}
      >
        <svg viewBox="0 0 36 90" preserveAspectRatio="none" className="w-full h-full overflow-visible">
          <defs>
            <InkBrushFilterDef id={inkFilterId} scale={2.2} baseFrequency={0.075} />
          </defs>
          <g filter={`url(#${inkFilterId})`}>
            <polygon
              points="7,3 29,8 33,88 3,88"
              fill={INK_SUMI.umber}
              stroke={INK_SUMI.earthDeep}
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <polygon points="7,4 18,6 17,87 4,87" fill={INK_SUMI.sandInk} fillOpacity="0.38" />
            {/* Ink hatching & carved masonry seams */}
            <path d="M18 6 L17 87 M6 28 L29 30 M5 54 L31 56 M8 74 L28 73" fill="none" stroke={INK_SUMI.earthDeep} strokeWidth="1.4" opacity="0.82" />
            <path d="M10 14 L23 18 M20 38 L27 42" fill="none" stroke={INK_SUMI.clayPaper} strokeWidth="1.2" strokeLinecap="round" opacity="0.65" />
          </g>
        </svg>
      </div>

      {/* Broken ink rebound arc on front face */}
      <div
        className="anim-fb-piece absolute"
        style={{
          left: shieldX,
          bottom: wallH * 0.56,
          width: compact ? 48 : 56,
          height: compact ? 48 : 56,
          marginLeft: -(compact ? 24 : 28),
          marginBottom: -(compact ? 24 : 28),
          animationName: 'mw-rebound',
          animationDuration: dur,
          animationTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
          animationFillMode: 'both',
        }}
      >
        <svg viewBox="0 0 56 56" className="w-full h-full overflow-visible">
          <g filter={`url(#${inkFilterId})`}>
            <path
              d="M14 28 C14 14, 28 7, 40 13 C49 18, 51 34, 42 44 C32 52, 16 47, 14 33"
              fill="none"
              stroke={INK_SUMI.earthDeep}
              strokeWidth="2.4"
              strokeLinecap="round"
              opacity="0.85"
            />
            <path
              d="M19 20 C26 12, 38 14, 44 23"
              fill="none"
              stroke={INK_SUMI.sandInk}
              strokeWidth="1.8"
              strokeLinecap="round"
              opacity="0.88"
            />
          </g>
        </svg>
      </div>
    </div>
  );
};

/* Persistent analog clock timer rendered at target torso center while target has 'Đất Sét' status */
export const StickyClayMark: React.FC<{
  side: 'player' | 'enemy';
  enemyKind: 'human' | 'beast';
  compact?: boolean;
  progress?: number;
  drainDurationMs?: number;
  loopHand?: boolean;
}> = ({ side, enemyKind, compact = false, progress, drainDurationMs = 2400, loopHand = false }) => {
  const isBeast = side === 'enemy' && enemyKind === 'beast';
  const targetX = side === 'player' ? '25%' : '75%';
  const targetY = getClayAnchorY(isBeast, compact);
  const markSize = getClayMarkSize(compact);

  return (
    <div
      aria-hidden="true"
      className="anim-clay-idle pointer-events-none absolute z-[25]"
      style={{
        left: targetX,
        bottom: targetY,
        width: markSize,
        height: markSize,
        marginLeft: -markSize / 2,
        marginBottom: -markSize / 2,
      }}
    >
      <ClockDialGlyphSvg
        mode="ticking"
        progress={progress}
        drainDurationMs={drainDurationMs}
        loopHand={loopHand}
      />
    </div>
  );
};

/* ===== Skill FX 13: Lôi Giáng (thunderfall) ===== */
const LIGHTNING_SPARKS = [
  { sx: -34, sy: -20, size: 5.2, rot: 22, color: INK_SUMI.lightningPaper },
  { sx: -22, sy: -36, size: 4.6, rot: -18, color: INK_SUMI.lightningWash },
  { sx: 24, sy: -32, size: 4.8, rot: 38, color: INK_SUMI.thunderGold },
  { sx: 36, sy: -14, size: 5.4, rot: -32, color: INK_SUMI.lightningInk },
  { sx: 8, sy: -42, size: 4.4, rot: 8, color: INK_SUMI.lightningPaper },
];

const ThunderfallEffect: React.FC<{
  casterSide: 'player' | 'enemy';
  enemyKind: 'human' | 'beast';
  speedScale: number;
  compact?: boolean;
}> = ({ casterSide, enemyKind, speedScale, compact = false }) => {
  const uid = React.useId();
  const dur = `${SKILL_EFFECT_META.thunderfall.durationMs * speedScale}ms`;
  const targetIsEnemy = casterSide === 'player';
  const isBeast = targetIsEnemy && enemyKind === 'beast';
  const targetX = targetIsEnemy ? '75%' : '25%';
  const ringW = (compact ? 94 : 110) * (isBeast ? 1.38 : 1);
  const inkFilterId = `tfInk-${uid}`;

  return (
    <>
      <svg width="0" height="0" className="absolute">
        <defs>
          <InkBrushFilterDef id={inkFilterId} scale={2.4} baseFrequency={0.075} />
        </defs>
      </svg>

      {/* Broken ink Enso impact ring split behind & in front of target feet */}
      <SplitDepthRing
        boxStyle={{
          left: targetX,
          bottom: 10,
          width: ringW,
          height: ringW,
          marginLeft: -ringW / 2,
          marginBottom: -ringW / 2,
        }}
        animStyle={{
          animationName: 'tf-ring',
          animationDuration: dur,
          animationTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
          animationFillMode: 'both',
        }}
      >
        <svg viewBox="0 0 100 100" className="w-full h-full overflow-visible">
          <g filter={`url(#${inkFilterId})`}>
            <path
              d="M16 46 C18 22, 40 10, 62 14 C82 18, 92 38, 86 60 C80 80, 56 92, 36 84 C18 76, 12 60, 16 46"
              fill="none"
              stroke={INK_SUMI.lightningDeep}
              strokeWidth="4.2"
              strokeLinecap="round"
              opacity="0.88"
            />
            <circle cx="50" cy="50" r="32" fill="none" stroke={INK_SUMI.lightningWash} strokeWidth="2.0" strokeDasharray="10 7" opacity="0.82" />
            <circle cx="50" cy="50" r="22" fill="none" stroke={INK_SUMI.thunderGold} strokeWidth="1.3" strokeDasharray="6 6" opacity="0.85" />
          </g>
        </svg>
      </SplitDepthRing>

      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-visible z-[22]">
        {/* Calligraphic heavenly bolt crashing all the way down from high above the stage */}
        <div
          className="anim-fb-piece absolute"
          style={{
            left: targetX,
            top: -86,
            bottom: 10,
            width: compact ? 52 : 60,
            marginLeft: -(compact ? 26 : 30),
            transformOrigin: '50% 0%',
            animationName: 'tf-bolt',
            animationDuration: dur,
            animationTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
            animationFillMode: 'both',
          }}
        >
          <svg viewBox="0 0 60 260" preserveAspectRatio="none" className="w-full h-full overflow-visible">
            <g filter={`url(#${inkFilterId})`}>
              {/* Heavy deep-ink jagged brush backbone */}
              <polyline
                points="34,0 20,58 40,74 14,142 38,158 18,212 30,224 26,260"
                fill="none"
                stroke={INK_SUMI.lightningDeep}
                strokeWidth="9.5"
                strokeLinejoin="round"
                strokeLinecap="round"
                opacity="0.86"
              />
              {/* Mineral violet wash */}
              <polyline
                points="34,0 20,58 40,74 14,142 38,158 18,212 30,224 26,260"
                fill="none"
                stroke={INK_SUMI.lightningWash}
                strokeWidth="5.4"
                strokeLinejoin="round"
                strokeLinecap="round"
                opacity="0.85"
              />
              {/* Crisp Xuan-paper lightning spine */}
              <polyline
                points="34,0 20,58 40,74 14,142 38,158 18,212 30,224 26,260"
                fill="none"
                stroke={INK_SUMI.lightningPaper}
                strokeWidth="2.4"
                strokeLinejoin="round"
              />
              {/* Ink branch forks */}
              <polyline
                points="20,58 6,96 14,114"
                fill="none"
                stroke={INK_SUMI.lightningDeep}
                strokeWidth="3.2"
                strokeLinejoin="round"
                strokeLinecap="round"
                opacity="0.82"
              />
              <polyline
                points="20,58 6,96 14,114"
                fill="none"
                stroke={INK_SUMI.lightningPaper}
                strokeWidth="1.2"
                strokeLinejoin="round"
              />
              <polyline
                points="38,158 52,188 46,204"
                fill="none"
                stroke={INK_SUMI.thunderGold}
                strokeWidth="1.8"
                strokeLinejoin="round"
                opacity="0.88"
              />
            </g>
          </svg>
        </div>

        {/* Ink-outlined diamond thunder flecks */}
        {LIGHTNING_SPARKS.map((sp, idx) => (
          <svg
            key={idx}
            viewBox="0 0 12 12"
            className="anim-fb-piece absolute overflow-visible"
            style={
              {
                left: targetX,
                bottom: isBeast ? 72 : 44,
                width: sp.size * 1.9,
                height: sp.size * 1.9,
                marginLeft: -(sp.size * 0.95),
                '--sx': `${sp.sx}px`,
                '--sy': `${sp.sy}px`,
                animationName: 'tf-spark',
                animationDuration: dur,
                animationTimingFunction: 'cubic-bezier(0.14, 0.85, 0.25, 1)',
                animationFillMode: 'both',
              } as React.CSSProperties
            }
          >
            <polygon
              points="6,0 9,5.5 6,12 3,5.5"
              fill={sp.color}
              stroke={INK_SUMI.lightningDeep}
              strokeWidth="1.1"
              transform={`rotate(${sp.rot} 6 6)`}
            />
          </svg>
        ))}
      </div>
    </>
  );
};

/* ===== Skill FX 14: Lôi Thiết (chidori) ===== */
const ChidoriEffect: React.FC<{
  casterSide: 'player' | 'enemy';
  enemyKind: 'human' | 'beast';
  speedScale: number;
  compact?: boolean;
}> = ({ casterSide, enemyKind, speedScale, compact = false }) => {
  const uid = React.useId();
  const isPlayerCast = casterSide === 'player';
  const geom = getFireballGeometry(casterSide, enemyKind, compact);
  const palm = getPlayerPoseOrigin('palm', compact);
  const startXCss = isPlayerCast ? palm.xCss : geom.startX;
  const startYVal = isPlayerCast ? palm.yBottom : parseFloat(geom.startY);
  const startYCss = `${startYVal}px`;
  const stageRef = React.useRef<HTMLDivElement>(null);
  const stageSize = useStageSize(stageRef);
  const measuredDelta = stageSize
    ? {
        dx:
          (parseFloat(geom.endX) / 100) * stageSize.width -
          (isPlayerCast
            ? stageSize.width * palm.xPct + palm.offsetX
            : (parseFloat(geom.startX) / 100) * stageSize.width),
        dy: startYVal - parseFloat(geom.endY),
      }
    : { dx: geom.dxPx, dy: geom.dyPx };

  const dur = `${SKILL_EFFECT_META.chidori.durationMs * speedScale}ms`;
  const angleDeg = (Math.atan2(measuredDelta.dy, Math.abs(measuredDelta.dx) || 1) * 180) / Math.PI;
  const burstSize = compact ? 70 : 80;
  const inkFilterId = `chInk-${uid}`;

  return (
    <div
      ref={stageRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-visible z-[22]"
    >
      {/* Brushed lightning spear thrust in deep indigo-violet ink from open palm */}
      <div
        className="anim-fb-piece absolute"
        style={
          {
            left: startXCss,
            bottom: startYCss,
            width: compact ? 70 : 78,
            height: compact ? 30 : 34,
            marginLeft: compact ? -35 : -39,
            marginBottom: compact ? -15 : -17,
            '--ch-dx': `${measuredDelta.dx}px`,
            '--ch-dy': `${measuredDelta.dy}px`,
            animationName: 'ch-dash',
            animationDuration: dur,
            animationTimingFunction: 'cubic-bezier(0.24, 0.04, 0.78, 1)',
            animationFillMode: 'both',
          } as React.CSSProperties
        }
      >
        <svg
          viewBox="0 0 98 40"
          className="w-full h-full overflow-visible"
          style={{ transform: `${geom.mirror ? 'scaleX(-1) ' : ''}rotate(${angleDeg}deg)` }}
        >
          <defs>
            <InkBrushFilterDef id={inkFilterId} scale={2.0} baseFrequency={0.085} />
          </defs>
          <g filter={`url(#${inkFilterId})`}>
            <path d="M2 20 L34 14 L74 9 L94 20 L74 31 L34 26 Z" fill={INK_SUMI.lightningInk} fillOpacity="0.72" stroke={INK_SUMI.lightningDeep} strokeWidth="1.6" strokeLinejoin="round" />
            <polyline points="8,20 30,11 50,25 70,13 91,20" fill="none" stroke={INK_SUMI.lightningPaper} strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round" />
            <polyline points="18,22 40,16 60,26 82,18" fill="none" stroke={INK_SUMI.thunderGold} strokeWidth="1.3" strokeLinejoin="round" opacity="0.88" />
            <circle cx="77" cy="20" r="7" fill={INK_SUMI.lightningPaper} stroke={INK_SUMI.lightningDeep} strokeWidth="1.4" />
          </g>
        </svg>
      </div>

      {/* Sharp sumi-e ink starburst impact on chest */}
      <div
        className="anim-fb-piece absolute"
        style={{
          left: geom.endX,
          bottom: geom.endY,
          width: burstSize,
          height: burstSize,
          marginLeft: -burstSize / 2,
          marginBottom: -burstSize / 2,
          animationName: 'ch-burst',
          animationDuration: dur,
          animationTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
          animationFillMode: 'both',
        }}
      >
        <svg viewBox="0 0 80 80" className="w-full h-full overflow-visible">
          <g filter={`url(#${inkFilterId})`}>
            <polyline points="40,40 16,13 26,28 7,36" fill="none" stroke={INK_SUMI.lightningDeep} strokeWidth="3.2" strokeLinejoin="round" strokeLinecap="round" />
            <polyline points="40,40 65,15 54,32 74,40" fill="none" stroke={INK_SUMI.lightningDeep} strokeWidth="3.2" strokeLinejoin="round" strokeLinecap="round" />
            <polyline points="40,40 61,65 46,54 34,73" fill="none" stroke={INK_SUMI.lightningInk} strokeWidth="2.8" strokeLinejoin="round" strokeLinecap="round" />
            <polyline points="40,40 17,63 28,48" fill="none" stroke={INK_SUMI.thunderGold} strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round" />
            <polyline points="40,40 16,13 26,28 7,36" fill="none" stroke={INK_SUMI.lightningPaper} strokeWidth="1.3" strokeLinejoin="round" />
            <polyline points="40,40 65,15 54,32 74,40" fill="none" stroke={INK_SUMI.lightningPaper} strokeWidth="1.3" strokeLinejoin="round" />
            <circle cx="40" cy="40" r="9.5" fill={INK_SUMI.lightningPaper} stroke={INK_SUMI.lightningDeep} strokeWidth="2" />
          </g>
        </svg>
      </div>
    </div>
  );
};

/* ===== Skill FX 15: Lôi Từ Thuẫn (static_field) ===== */
const StaticFieldEffect: React.FC<{
  casterSide: 'player' | 'enemy';
  enemyKind: 'human' | 'beast';
  speedScale: number;
  compact?: boolean;
}> = ({ casterSide, enemyKind, speedScale, compact = false }) => {
  const uid = React.useId();
  const dur = `${SKILL_EFFECT_META.static_field.durationMs * speedScale}ms`;
  const isPlayerCaster = casterSide === 'player';
  const isBeast = !isPlayerCaster && enemyKind === 'beast';
  const centerX = isPlayerCaster ? '25%' : '75%';
  const torsoY = isBeast ? (compact ? 94 : 114) : compact ? 62 : 70;
  const size = (compact ? 102 : 118) * (isBeast ? 1.48 : 1);
  const inkFilterId = `sfInk-${uid}`;

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden z-[21]">
      <div
        className="anim-fb-piece absolute"
        style={{
          left: centerX,
          bottom: torsoY,
          width: size,
          height: size,
          marginLeft: -size / 2,
          marginBottom: -size / 2,
          animationName: 'sf-shield',
          animationDuration: dur,
          animationTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
          animationFillMode: 'both',
        }}
      >
        <svg viewBox="0 0 110 110" className="w-full h-full overflow-visible">
          <defs>
            <InkBrushFilterDef id={inkFilterId} scale={2.1} baseFrequency={0.075} />
          </defs>
          <g filter={`url(#${inkFilterId})`}>
            <polygon
              points="55,6 98,30 98,80 55,104 12,80 12,30"
              fill={INK_SUMI.lightningWash}
              fillOpacity="0.16"
              stroke={INK_SUMI.lightningDeep}
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
            <polygon
              points="55,18 88,37 88,73 55,92 22,73 22,37"
              fill="none"
              stroke={INK_SUMI.lightningInk}
              strokeWidth="1.8"
              strokeDasharray="11 7"
              opacity="0.85"
            />
            <circle cx="55" cy="55" r="46" fill="none" stroke={INK_SUMI.thunderGold} strokeWidth="1.2" strokeDasharray="4 8" opacity="0.72" />
          </g>
        </svg>
      </div>

      {/* Rotating ink lightning arcs */}
      <div
        className="anim-fb-piece absolute"
        style={{
          left: centerX,
          bottom: torsoY,
          width: size * 1.1,
          height: size * 1.1,
          marginLeft: -(size * 1.1) / 2,
          marginBottom: -(size * 1.1) / 2,
          animationName: 'sf-arc',
          animationDuration: dur,
          animationTimingFunction: 'ease-out',
          animationFillMode: 'both',
        }}
      >
        <svg viewBox="0 0 120 120" className="w-full h-full overflow-visible">
          <path d="M22 39 L33 27 L45 24 L57 16" fill="none" stroke={INK_SUMI.lightningDeep} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M22 39 L33 27 L45 24 L57 16" fill="none" stroke={INK_SUMI.lightningPaper} strokeWidth="1.2" strokeLinecap="round" />
          <path d="M98 81 L87 93 L75 96 L63 104" fill="none" stroke={INK_SUMI.lightningDeep} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M98 81 L87 93 L75 96 L63 104" fill="none" stroke={INK_SUMI.thunderGold} strokeWidth="1.2" strokeLinecap="round" />
        </svg>
      </div>
    </div>
  );
};

/* Persistent high-rail sumi-e ink storm cloud (Hắc Vân) gliding horizontally to target */
export const ThunderCloudMark: React.FC<{
  ownerSide: 'player' | 'enemy';
  targetSide: 'player' | 'enemy';
  initialSide?: 'player' | 'enemy';
  strikeSeq: number;
  enemyKind: 'human' | 'beast';
  compact?: boolean;
  speedScale?: number;
  delayStrikeMs?: number;
}> = ({
  ownerSide,
  targetSide,
  initialSide,
  strikeSeq,
  enemyKind,
  compact = false,
  speedScale = 1,
  delayStrikeMs = 0,
}) => {
  const uid = React.useId();
  const [visualSide, setVisualSide] = React.useState<'player' | 'enemy'>(
    initialSide ?? targetSide
  );
  const prevTargetRef = React.useRef<'player' | 'enemy'>(initialSide ?? targetSide);
  const movedThisStrike = prevTargetRef.current !== targetSide;

  React.useEffect(() => {
    prevTargetRef.current = targetSide;
    if (visualSide === targetSide) return;
    let raf2 = 0;
    const raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        setVisualSide(targetSide);
      });
    });
    return () => {
      window.cancelAnimationFrame(raf1);
      if (raf2) window.cancelAnimationFrame(raf2);
    };
  }, [targetSide, visualSide]);

  const cloudW = compact ? 88 : 102;
  const cloudH = compact ? 30 : 34;
  const leftPos = visualSide === 'player' ? '25%' : '75%';
  const strokeColor = ownerSide === 'player' ? INK_SUMI.thunderGold : INK_SUMI.lightningWash;
  const accentColor = ownerSide === 'player' ? INK_SUMI.lightningPaper : INK_SUMI.cinnabar;
  const glideDurMs = Math.round(520 * speedScale);
  const boltDurMs = Math.round(460 * speedScale);
  const effectiveDelayMs =
    delayStrikeMs > 0 ? delayStrikeMs : movedThisStrike ? Math.round(420 * speedScale) : 0;
  const boltH =
    targetSide === 'enemy' && enemyKind === 'beast'
      ? compact
        ? 148
        : 174
      : compact
        ? 112
        : 132;
  const inkFilterId = `tcInk-${uid}`;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute top-[2px] z-[24]"
      style={{
        left: leftPos,
        width: cloudW,
        height: cloudH,
        marginLeft: -cloudW / 2,
        transition: `left ${glideDurMs}ms cubic-bezier(0.22, 1, 0.36, 1)`,
      }}
    >
      {/* Descending sumi-e ink lightning strike when triggered */}
      {strikeSeq > 0 && (
        <div
          key={`ftg-bolt-${ownerSide}-${strikeSeq}`}
          className="absolute left-1/2 -translate-x-1/2 -z-[1] origin-top"
          style={{
            top: cloudH - 4,
            width: 36,
            height: boltH,
            animationName: 'ftg-bolt-strike',
            animationDuration: `${boltDurMs}ms`,
            animationDelay: `${effectiveDelayMs}ms`,
            animationTimingFunction: 'ease-out',
            animationFillMode: 'both',
          }}
        >
          <svg viewBox="0 0 36 140" preserveAspectRatio="none" className="w-full h-full overflow-visible">
            <polyline
              points="18,0 10,34 23,42 12,84 22,92 16,140"
              fill="none"
              stroke={INK_SUMI.lightningDeep}
              strokeWidth="5.4"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
            <polyline
              points="18,0 10,34 23,42 12,84 22,92 16,140"
              fill="none"
              stroke={accentColor}
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            <polyline
              points="18,0 10,34 23,42 12,84 22,92 16,140"
              fill="none"
              stroke={INK_SUMI.lightningPaper}
              strokeWidth="1.1"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      )}

      {/* Persistent purple-washed sumi-e cloud with crisp black ink border */}
      <div
        className="w-full h-full opacity-[0.97]"
        style={{
          animation: `ftg-cloud-hover ${Math.round(2800 * speedScale)}ms ease-in-out infinite`,
        }}
      >
        <svg viewBox="0 0 104 34" className="w-full h-full overflow-visible">
          <defs>
            <InkBrushFilterDef id={inkFilterId} scale={2.1} baseFrequency={0.075} />
            <linearGradient id={`tcCloudG-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#9A80C6" stopOpacity="0.96" />
              <stop offset="58%" stopColor={INK_SUMI.lightningWash} stopOpacity="0.96" />
              <stop offset="100%" stopColor="#4F3B78" stopOpacity="0.96" />
            </linearGradient>
          </defs>
          <g filter={`url(#${inkFilterId})`}>
            <path
              d="M16 28 C6 28, 6 16, 20 16 C25 6, 42 2, 55 10 C68 2, 84 8, 84 18 C96 18, 96 28, 84 28 Z"
              fill={`url(#tcCloudG-${uid})`}
              stroke={INK_SUMI.deep}
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            <path
              d="M22 21 C28 13, 42 9, 52 14 C64 8, 76 13, 78 20"
              fill="none"
              stroke={INK_SUMI.lightningPaper}
              strokeWidth="1.6"
              strokeLinecap="round"
              opacity="0.82"
            />
            <polyline
              points="44,24 41,30 46,31 43,36"
              fill="none"
              stroke={INK_SUMI.deep}
              strokeWidth="2.6"
              strokeLinejoin="round"
            />
            <polyline
              points="44,24 41,30 46,31 43,36"
              fill="none"
              stroke={accentColor}
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
            <polyline
              points="64,24 67,29 62,30 65,35"
              fill="none"
              stroke={INK_SUMI.deep}
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            <polyline
              points="64,24 67,29 62,30 65,35"
              fill="none"
              stroke={strokeColor}
              strokeWidth="1.3"
              strokeLinejoin="round"
            />
          </g>
        </svg>
      </div>
    </div>
  );
};

/* ===== Skill FX 16: Phi Lôi Thần (flying_thunder_god) ===== */
const FlyingThunderGodEffect: React.FC<{
  casterSide: 'player' | 'enemy';
  enemyKind: 'human' | 'beast';
  speedScale: number;
  compact?: boolean;
}> = ({ casterSide, enemyKind, speedScale, compact = false }) => {
  const uid = React.useId().replace(/:/g, '');
  const dur = `${SKILL_EFFECT_META.flying_thunder_god.durationMs * speedScale}ms`;
  const targetIsEnemy = casterSide === 'player';
  const isBeast = targetIsEnemy && enemyKind === 'beast';
  const centerX = targetIsEnemy ? '75%' : '25%';
  const sigilW = (compact ? 116 : 136) * (isBeast ? 1.28 : 1);
  const inkFilterId = `ftgInk-${uid}`;

  return (
    <>
      <svg width="0" height="0" className="absolute">
        <defs>
          <InkBrushFilterDef id={inkFilterId} scale={2.0} baseFrequency={0.08} />
        </defs>
      </svg>

      {/* Tarnished antique-gold & violet sumi-e teleportation sigil split behind & in front of feet */}
      <SplitDepthRing
        boxStyle={{
          left: centerX,
          bottom: 10,
          width: sigilW,
          height: sigilW,
          marginLeft: -sigilW / 2,
          marginBottom: -sigilW / 2,
        }}
        animStyle={{
          animationName: 'ftg-sigil',
          animationDuration: dur,
          animationTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
          animationFillMode: 'both',
        }}
      >
        <svg viewBox="0 0 110 110" className="w-full h-full overflow-visible">
          <g filter={`url(#${inkFilterId})`}>
            <circle cx="55" cy="55" r="46" fill={INK_SUMI.lightningWash} fillOpacity="0.14" stroke={INK_SUMI.lightningDeep} strokeWidth="2.8" />
            <circle cx="55" cy="55" r="39" fill="none" stroke={INK_SUMI.thunderGold} strokeWidth="2.2" opacity="0.92" />
            <circle cx="55" cy="55" r="29" fill="none" stroke={INK_SUMI.lightningInk} strokeWidth="2.0" strokeDasharray="11 6" opacity="0.9" />
            <polygon points="55,14 63,46 96,55 63,64 55,96 47,64 14,55 47,46" fill="none" stroke={INK_SUMI.thunderGold} strokeWidth="1.6" opacity="0.88" />
          </g>
        </svg>
      </SplitDepthRing>
    </>
  );
};

/* ===== Skill FX 17: Thuấn Bộ (quickstep) ===== */
const QuickstepEffect: React.FC<{
  casterSide: 'player' | 'enemy';
  enemyKind: 'human' | 'beast';
  speedScale: number;
  compact?: boolean;
}> = ({ casterSide, enemyKind, speedScale, compact = false }) => {
  const uid = React.useId();
  const isPlayerCast = casterSide === 'player';
  const geom = getFireballGeometry(casterSide, enemyKind, compact);
  const palm = getPlayerPoseOrigin('palm', compact);
  const startXCss = isPlayerCast ? palm.xCss : geom.startX;
  const startYVal = isPlayerCast ? palm.yBottom : parseFloat(geom.startY);
  const startYCss = `${startYVal}px`;
  const stageRef = React.useRef<HTMLDivElement>(null);
  const stageSize = useStageSize(stageRef);
  const measuredDelta = stageSize
    ? {
        dx:
          (parseFloat(geom.endX) / 100) * stageSize.width -
          (isPlayerCast
            ? stageSize.width * palm.xPct + palm.offsetX
            : (parseFloat(geom.startX) / 100) * stageSize.width),
        dy: startYVal - parseFloat(geom.endY),
      }
    : { dx: geom.dxPx, dy: geom.dyPx };

  const dur = `${SKILL_EFFECT_META.quickstep.durationMs * speedScale}ms`;
  const angleDeg = (Math.atan2(measuredDelta.dy, Math.abs(measuredDelta.dx) || 1) * 180) / Math.PI;
  const inkFilterId = `qsInk-${uid}`;

  return (
    <div
      ref={stageRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-visible z-[22]"
    >
      {/* Two staggered dry-brush bamboo-ink velocity streaks launched from palm */}
      {[-11, 11].map((oy, idx) => (
        <svg
          key={idx}
          viewBox="0 0 80 12"
          preserveAspectRatio="none"
          className="anim-fb-piece absolute overflow-visible"
          style={
            {
              left: startXCss,
              bottom: `calc(${startYCss} + ${oy}px)`,
              width: compact ? 62 : 76,
              height: 10,
              marginLeft: -(compact ? 31 : 38),
              transformOrigin: '50% 50%',
              '--qs-dx': `${measuredDelta.dx}px`,
              '--qs-dy': `${measuredDelta.dy}px`,
              animationName: 'qs-streak',
              animationDuration: dur,
              animationDelay: `${idx * 40 * speedScale}ms`,
              animationTimingFunction: 'cubic-bezier(0.22, 0.04, 0.78, 1)',
              animationFillMode: 'both',
            } as React.CSSProperties
          }
        >
          <path d="M2 6 Q40 1 78 6 Q40 8 2 6 Z" fill={INK_SUMI.windDeep} fillOpacity="0.72" />
          <path d="M10 6 Q42 3 72 6" fill="none" stroke={INK_SUMI.windPaper} strokeWidth="2.0" strokeLinecap="round" opacity="0.92" />
          <path d="M6 8 Q44 6 68 8" fill="none" stroke={INK_SUMI.windJade} strokeWidth="1.2" strokeLinecap="round" opacity="0.82" />
        </svg>
      ))}

      {/* Razor sumi-e diagonal wind slash on target chest */}
      <div
        className="anim-fb-piece absolute"
        style={{
          left: geom.endX,
          bottom: geom.endY,
          width: compact ? 62 : 72,
          height: compact ? 26 : 30,
          marginLeft: -(compact ? 31 : 36),
          marginBottom: -(compact ? 13 : 15),
          animationName: 'qs-cut',
          animationDuration: dur,
          animationTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
          animationFillMode: 'both',
        }}
      >
        <svg
          viewBox="0 0 80 28"
          className="w-full h-full overflow-visible"
          style={{ transform: `${geom.mirror ? 'scaleX(-1) ' : ''}rotate(${angleDeg}deg)` }}
        >
          <defs>
            <InkBrushFilterDef id={inkFilterId} scale={1.9} baseFrequency={0.09} />
          </defs>
          <g filter={`url(#${inkFilterId})`}>
            <path d="M3 14 Q40 2 77 14 Q40 19 3 14 Z" fill={INK_SUMI.windPaper} stroke={INK_SUMI.windDeep} strokeWidth="1.8" strokeLinejoin="round" />
            <path d="M12 19 Q44 11 72 17" fill="none" stroke={INK_SUMI.windJade} strokeWidth="2.0" strokeLinecap="round" />
          </g>
        </svg>
      </div>
    </div>
  );
};

/* ===== Skill FX 18: Phong Bạo Trận (windstorm_array) ===== */
const WindstormArrayEffect: React.FC<{
  casterSide: 'player' | 'enemy';
  enemyKind: 'human' | 'beast';
  speedScale: number;
  compact?: boolean;
}> = ({ casterSide, enemyKind, speedScale, compact = false }) => {
  const uid = React.useId();
  const dur = `${SKILL_EFFECT_META.windstorm_array.durationMs * speedScale}ms`;
  const targetIsEnemy = casterSide === 'player';
  const isBeast = targetIsEnemy && enemyKind === 'beast';
  const targetX = targetIsEnemy ? '75%' : '25%';
  const scale = isBeast ? 1.42 : 1;
  const rings = [
    { bottomPx: 20, size: (compact ? 86 : 100) * scale, delayMs: 0 },
    { bottomPx: isBeast ? 66 : 48, size: (compact ? 100 : 114) * scale, delayMs: 55 },
    { bottomPx: isBeast ? 116 : 78, size: (compact ? 78 : 90) * scale, delayMs: 110 },
  ];
  const inkFilterId = `wsInk-${uid}`;

  return (
    <>
      <svg width="0" height="0" className="absolute">
        <defs>
          <InkBrushFilterDef id={inkFilterId} scale={2.2} baseFrequency={0.075} />
        </defs>
      </svg>

      {/* Layered broken Enso bamboo-ink cyclone rings wrapping behind & in front of target */}
      {rings.map((r, idx) => (
        <SplitDepthRing
          key={idx}
          boxStyle={{
            left: targetX,
            bottom: r.bottomPx,
            width: r.size,
            height: r.size,
            marginLeft: -r.size / 2,
            marginBottom: -r.size / 2,
          }}
          animStyle={{
            animationName: 'ws-ring',
            animationDuration: dur,
            animationDelay: `${r.delayMs * speedScale}ms`,
            animationTimingFunction: 'ease-out',
            animationFillMode: 'both',
          }}
        >
          <svg viewBox="0 0 110 110" className="w-full h-full overflow-visible">
            <g filter={`url(#${inkFilterId})`}>
              <circle
                cx="55"
                cy="55"
                r="46"
                fill="none"
                stroke={INK_SUMI.windDeep}
                strokeWidth="3.6"
                strokeDasharray="36 16 24 14"
                strokeLinecap="round"
                opacity="0.86"
              />
              <circle
                cx="55"
                cy="55"
                r="36"
                fill="none"
                stroke={INK_SUMI.windJade}
                strokeWidth="2.4"
                strokeDasharray="28 18"
                strokeLinecap="round"
                opacity="0.88"
              />
              <circle
                cx="55"
                cy="55"
                r="26"
                fill="none"
                stroke={INK_SUMI.windPaper}
                strokeWidth="1.4"
                strokeDasharray="20 18"
                strokeLinecap="round"
                opacity="0.84"
              />
            </g>
          </svg>
        </SplitDepthRing>
      ))}

      {/* Rising brushed bamboo-leaf wind flecks */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden z-[22]">
        {[-28, -10, 14, 28].map((ox, idx) => (
          <svg
            key={idx}
            viewBox="0 0 14 8"
            className="anim-fb-piece absolute overflow-visible"
            style={
              {
                left: targetX,
                bottom: 24 + idx * 12,
                width: 14,
                height: 8,
                '--ws-x': `${ox * scale}px`,
                animationName: 'ws-fleck',
                animationDuration: dur,
                animationDelay: `${idx * 45 * speedScale}ms`,
                animationTimingFunction: 'ease-out',
                animationFillMode: 'both',
              } as React.CSSProperties
            }
          >
            <path
              d="M1 4 C5 1, 9 1, 13 4 C9 7, 5 7, 1 4 Z"
              fill={idx % 2 === 0 ? INK_SUMI.windMist : INK_SUMI.windPaper}
              stroke={INK_SUMI.windDeep}
              strokeWidth="1.1"
            />
          </svg>
        ))}
      </div>
    </>
  );
};

/* ===== Skill FX 19: Liệt Phong Chưởng (gale_palm) ===== */
const GalePalmEffect: React.FC<{
  casterSide: 'player' | 'enemy';
  enemyKind: 'human' | 'beast';
  speedScale: number;
  compact?: boolean;
}> = ({ casterSide, enemyKind, speedScale, compact = false }) => {
  const uid = React.useId();
  const isPlayerCast = casterSide === 'player';
  const geom = getFireballGeometry(casterSide, enemyKind, compact);
  const palm = getPlayerPoseOrigin('palm', compact);
  const startXCss = isPlayerCast ? palm.xCss : geom.startX;
  const startYVal = isPlayerCast ? palm.yBottom : parseFloat(geom.startY);
  const startYCss = `${startYVal}px`;
  const stageRef = React.useRef<HTMLDivElement>(null);
  const stageSize = useStageSize(stageRef);
  const measuredDelta = stageSize
    ? {
        dx:
          (parseFloat(geom.endX) / 100) * stageSize.width -
          (isPlayerCast
            ? stageSize.width * palm.xPct + palm.offsetX
            : (parseFloat(geom.startX) / 100) * stageSize.width),
        dy: startYVal - parseFloat(geom.endY),
      }
    : { dx: geom.dxPx, dy: geom.dyPx };

  const dur = `${SKILL_EFFECT_META.gale_palm.durationMs * speedScale}ms`;
  const angleDeg = (Math.atan2(measuredDelta.dy, Math.abs(measuredDelta.dx) || 1) * 180) / Math.PI;
  const inkFilterId = `gpInk-${uid}`;

  return (
    <div
      ref={stageRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-visible z-[22]"
    >
      {/* Sweeping calligraphy crescent palm gust launched from open palm */}
      <div
        className="anim-fb-piece absolute"
        style={
          {
            left: startXCss,
            bottom: startYCss,
            width: compact ? 48 : 56,
            height: compact ? 70 : 82,
            marginLeft: -(compact ? 24 : 28),
            marginBottom: -(compact ? 35 : 41),
            '--gp-dx': `${measuredDelta.dx}px`,
            '--gp-dy': `${measuredDelta.dy}px`,
            animationName: 'gp-wave',
            animationDuration: dur,
            animationTimingFunction: 'cubic-bezier(0.24, 0.04, 0.78, 1)',
            animationFillMode: 'both',
          } as React.CSSProperties
        }
      >
        <svg
          viewBox="0 0 54 84"
          className="w-full h-full overflow-visible"
          style={{ transform: `${geom.mirror ? 'scaleX(-1) ' : ''}rotate(${angleDeg}deg)` }}
        >
          <defs>
            <InkBrushFilterDef id={inkFilterId} scale={2.2} baseFrequency={0.075} />
          </defs>
          <g filter={`url(#${inkFilterId})`}>
            <path
              d="M8 6 C36 18, 46 32, 46 42 C46 52, 36 66, 8 78 C24 60, 30 50, 30 42 C30 34, 24 24, 8 6 Z"
              fill={INK_SUMI.windMist}
              fillOpacity="0.82"
              stroke={INK_SUMI.windDeep}
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            <path
              d="M16 14 C36 25, 41 35, 41 42 C41 49, 36 59, 16 70"
              fill="none"
              stroke={INK_SUMI.windPaper}
              strokeWidth="2.6"
              strokeLinecap="round"
            />
            <path
              d="M4 22 C16 30, 22 36, 22 42 C22 48, 16 54, 4 62"
              fill="none"
              stroke={INK_SUMI.windJade}
              strokeWidth="1.8"
              strokeLinecap="round"
              opacity="0.82"
            />
          </g>
        </svg>
      </div>
    </div>
  );
};

/* ===== Skill FX 20: Loa Toàn Hoàn (rasengan) ===== */
const RasenganEffect: React.FC<{
  casterSide: 'player' | 'enemy';
  enemyKind: 'human' | 'beast';
  speedScale: number;
  compact?: boolean;
}> = ({ casterSide, enemyKind, speedScale, compact = false }) => {
  const uid = React.useId();
  const isPlayerCast = casterSide === 'player';
  const geom = getFireballGeometry(casterSide, enemyKind, compact);
  const palm = getPlayerPoseOrigin('palm', compact);
  const startXCss = isPlayerCast ? palm.xCss : geom.startX;
  const startYVal = isPlayerCast ? palm.yBottom : parseFloat(geom.startY);
  const startYCss = `${startYVal}px`;
  const stageRef = React.useRef<HTMLDivElement>(null);
  const stageSize = useStageSize(stageRef);
  const measuredDelta = stageSize
    ? {
        dx:
          (parseFloat(geom.endX) / 100) * stageSize.width -
          (isPlayerCast
            ? stageSize.width * palm.xPct + palm.offsetX
            : (parseFloat(geom.startX) / 100) * stageSize.width),
        dy: startYVal - parseFloat(geom.endY),
      }
    : { dx: geom.dxPx, dy: geom.dyPx };

  const dur = `${SKILL_EFFECT_META.rasengan.durationMs * speedScale}ms`;
  const orbSize = compact ? 46 : 52;
  const burstSize = compact ? 80 : 92;
  const inkFilterId = `rsgInk-${uid}`;

  return (
    <div
      ref={stageRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-visible z-[22]"
    >
      {/* Spinning sumi-e ink vortex sphere shooting straight from open palm */}
      <div
        className="anim-fb-piece absolute"
        style={
          {
            left: startXCss,
            bottom: startYCss,
            width: orbSize,
            height: orbSize,
            marginLeft: -orbSize / 2,
            marginBottom: -orbSize / 2,
            '--rsg-dx': `${measuredDelta.dx}px`,
            '--rsg-dy': `${measuredDelta.dy}px`,
            animationName: 'rsg-fly',
            animationDuration: dur,
            animationTimingFunction: 'cubic-bezier(0.24, 0.04, 0.78, 1)',
            animationFillMode: 'both',
          } as React.CSSProperties
        }
      >
        <div
          className="anim-fb-piece w-full h-full"
          style={{
            animationName: 'rsg-spin',
            animationDuration: `${480 * speedScale}ms`,
            animationTimingFunction: 'linear',
            animationIterationCount: 'infinite',
          }}
        >
          <svg viewBox="0 0 64 64" className="w-full h-full overflow-visible">
            <defs>
              <InkBrushFilterDef id={inkFilterId} scale={1.9} baseFrequency={0.085} />
              <radialGradient id={`rsgG-${uid}`} cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor={INK_SUMI.windPaper} stopOpacity="0.98" />
                <stop offset="48%" stopColor={INK_SUMI.windMist} stopOpacity="0.86" />
                <stop offset="82%" stopColor={INK_SUMI.indigo} stopOpacity="0.72" />
                <stop offset="100%" stopColor={INK_SUMI.windDeep} stopOpacity="0" />
              </radialGradient>
            </defs>
            <g filter={`url(#${inkFilterId})`}>
              <circle cx="32" cy="32" r="28" fill={`url(#rsgG-${uid})`} stroke={INK_SUMI.windDeep} strokeWidth="2.0" strokeDasharray="18 7 12 6" />
              <path d="M32 9 A23 23 0 0 1 54 36" fill="none" stroke={INK_SUMI.windDeep} strokeWidth="3.2" strokeLinecap="round" />
              <path d="M32 9 A23 23 0 0 1 54 36" fill="none" stroke={INK_SUMI.windPaper} strokeWidth="1.6" strokeLinecap="round" />
              <path d="M32 55 A23 23 0 0 1 10 28" fill="none" stroke={INK_SUMI.indigoDeep} strokeWidth="2.8" strokeLinecap="round" />
              <path d="M32 55 A23 23 0 0 1 10 28" fill="none" stroke={INK_SUMI.windPaper} strokeWidth="1.4" strokeLinecap="round" />
              <circle cx="32" cy="32" r="10.5" fill={INK_SUMI.windPaper} stroke={INK_SUMI.windDeep} strokeWidth="1.6" />
            </g>
          </svg>
        </div>
      </div>

      {/* Expanding calligraphic vortex impact ring */}
      <div
        className="anim-fb-piece absolute"
        style={{
          left: geom.endX,
          bottom: geom.endY,
          width: burstSize,
          height: burstSize,
          marginLeft: -burstSize / 2,
          marginBottom: -burstSize / 2,
          animationName: 'rsg-burst',
          animationDuration: dur,
          animationTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
          animationFillMode: 'both',
        }}
      >
        <svg viewBox="0 0 90 90" className="w-full h-full overflow-visible">
          <g filter={`url(#${inkFilterId})`}>
            <circle cx="45" cy="45" r="36" fill="none" stroke={INK_SUMI.windDeep} strokeWidth="3.6" strokeDasharray="20 10" strokeLinecap="round" opacity="0.88" />
            <circle cx="45" cy="45" r="24" fill="none" stroke={INK_SUMI.windJade} strokeWidth="2.6" strokeDasharray="14 8" strokeLinecap="round" opacity="0.88" />
            <circle cx="45" cy="45" r="14" fill="none" stroke={INK_SUMI.windPaper} strokeWidth="1.5" strokeDasharray="10 6" opacity="0.9" />
          </g>
        </svg>
      </div>
    </div>
  );
};

/* ===== Skill FX 21: Liên Hoa (lotus_skill) ===== */
const LotusSkillEffect: React.FC<{
  casterSide: 'player' | 'enemy';
  enemyKind: 'human' | 'beast';
  speedScale: number;
  compact?: boolean;
}> = ({ casterSide, enemyKind, speedScale, compact = false }) => {
  const uid = React.useId().replace(/:/g, '');
  const dur = `${SKILL_EFFECT_META.lotus_skill.durationMs * speedScale}ms`;
  const targetIsEnemy = casterSide === 'player';
  const isBeast = targetIsEnemy && enemyKind === 'beast';
  const targetX = targetIsEnemy ? '75%' : '25%';
  const targetY = isBeast ? (compact ? 94 : 114) : compact ? 54 : 62;
  const size = (compact ? 92 : 108) * (isBeast ? 1.38 : 1);
  const inkId = `ltInk-${uid}`;

  return (
    <>
      <svg aria-hidden="true" width="0" height="0" className="absolute pointer-events-none">
        <defs>
          <InkBrushFilterDef id={inkId} scale={2.4} baseFrequency={0.075} />
        </defs>
      </svg>

      {/* Wrapping lotus ink ribbons split behind/in front of fighter */}
      {[0, 1].map((idx) => (
        <SplitDepthRing
          key={idx}
          boxStyle={{
            left: targetX,
            bottom: targetY + (idx === 0 ? -14 : 10),
            width: size,
            height: size,
            marginLeft: -size / 2,
            marginBottom: -size / 2,
          }}
          animStyle={{
            animationName: 'lt-ribbon',
            animationDuration: dur,
            animationDelay: `${idx * 60 * speedScale}ms`,
            animationTimingFunction: 'cubic-bezier(0.2, 0.85, 0.25, 1)',
            animationFillMode: 'both',
          }}
        >
          <svg viewBox="0 0 110 110" className="w-full h-full overflow-visible">
            <g filter={`url(#${inkId})`}>
              <circle
                cx="55"
                cy="55"
                r="45"
                fill="none"
                stroke={INK_SUMI.deep}
                strokeWidth="7.2"
                strokeDasharray="48 16"
                strokeLinecap="round"
                opacity="0.88"
              />
              <circle
                cx="55"
                cy="55"
                r="45"
                fill="none"
                stroke={idx === 0 ? INK_SUMI.ochre : INK_SUMI.cinnabar}
                strokeWidth="3.8"
                strokeDasharray="46 18"
                strokeLinecap="round"
                opacity="0.94"
              />
              <circle
                cx="55"
                cy="55"
                r="45"
                fill="none"
                stroke={INK_SUMI.parchmentCore}
                strokeWidth="1.2"
                strokeDasharray="34 30"
                strokeLinecap="round"
                opacity="0.72"
              />
            </g>
          </svg>
        </SplitDepthRing>
      ))}

      {/* Blooming sumi-e lotus emblem burst */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-visible z-[22]">
        <div
          className="anim-fb-piece absolute"
          style={{
            left: targetX,
            bottom: targetY,
            width: compact ? 68 : 80,
            height: compact ? 68 : 80,
            marginLeft: -(compact ? 34 : 40),
            marginBottom: -(compact ? 34 : 40),
            animationName: 'lt-bloom',
            animationDuration: dur,
            animationTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
            animationFillMode: 'both',
          }}
        >
          <svg viewBox="0 0 80 80" className="w-full h-full overflow-visible">
            <g filter={`url(#${inkId})`}>
              {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
                <path
                  key={deg}
                  d="M40 40 Q31 21 40 7 Q49 21 40 40 Z"
                  fill={deg % 90 === 0 ? INK_SUMI.parchmentCore : INK_SUMI.cinnabar}
                  fillOpacity={deg % 90 === 0 ? '0.82' : '0.78'}
                  stroke={INK_SUMI.deep}
                  strokeWidth="1.8"
                  strokeLinejoin="round"
                  transform={`rotate(${deg} 40 40)`}
                />
              ))}
              <circle cx="40" cy="40" r="6" fill={INK_SUMI.goldWash} stroke={INK_SUMI.deep} strokeWidth="1.8" />
            </g>
          </svg>
        </div>
      </div>
    </>
  );
};

/* ===== Skill FX 22: Quái Lực (great_strength) ===== */
const STRENGTH_ROCKS = [
  { sx: -42, sy: -26, size: 7.5, rot: -24 },
  { sx: -22, sy: -38, size: 6.2, rot: 18 },
  { sx: 18, sy: -42, size: 7.0, rot: -32 },
  { sx: 38, sy: -24, size: 7.8, rot: 26 },
  { sx: 8, sy: -30, size: 5.8, rot: 12 },
];

const GreatStrengthEffect: React.FC<{
  casterSide: 'player' | 'enemy';
  enemyKind: 'human' | 'beast';
  speedScale: number;
  compact?: boolean;
}> = ({ casterSide, enemyKind, speedScale, compact = false }) => {
  const uid = React.useId().replace(/:/g, '');
  const dur = `${SKILL_EFFECT_META.great_strength.durationMs * speedScale}ms`;
  const targetIsEnemy = casterSide === 'player';
  const isBeast = targetIsEnemy && enemyKind === 'beast';
  const targetX = targetIsEnemy ? '75%' : '25%';
  const crackW = (compact ? 116 : 136) * (isBeast ? 1.42 : 1);
  const palmSize = (compact ? 92 : 108) * (isBeast ? 1.24 : 1);
  const inkId = `gsInk-${uid}`;

  return (
    <>
      <svg aria-hidden="true" width="0" height="0" className="absolute pointer-events-none">
        <defs>
          <InkBrushFilterDef id={inkId} scale={2.2} baseFrequency={0.08} />
          <linearGradient id={`gsPalmGrad-${uid}`} x1="0%" y1="0%" x2="85%" y2="100%">
            <stop offset="0%" stopColor="#FAF2DC" stopOpacity="0.96" />
            <stop offset="52%" stopColor="#E6BA5C" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#B8762E" stopOpacity="0.92" />
          </linearGradient>
          <linearGradient id={`gsTrailGrad-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#1C1714" stopOpacity="0" />
            <stop offset="55%" stopColor="#D6A954" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#FAF2DC" stopOpacity="0.62" />
          </linearGradient>
        </defs>
      </svg>

      {/* Giant heavenly palm slamming diagonally down from the sky */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute z-[24] ${targetIsEnemy ? '' : '-scale-x-100'}`}
        style={{
          left: targetX,
          bottom: isBeast ? 22 : 18,
          width: palmSize,
          height: palmSize,
          marginLeft: -palmSize / 2,
        }}
      >
        <div
          className="w-full h-full"
          style={{
            transformOrigin: '55% 78%',
            animationName: 'gs-sky-palm',
            animationDuration: dur,
            animationTimingFunction: 'cubic-bezier(0.28, 0.08, 0.24, 1)',
            animationFillMode: 'both',
          }}
        >
          <svg viewBox="0 0 120 120" className="w-full h-full overflow-visible drop-shadow-[0_6px_12px_rgba(24,20,16,0.45)]">
            {/* Diagonal qi wind streaks behind descending palm */}
            <path
              d="M -26 -24 L 30 34 M -8 -36 L 44 18 M -38 -4 L 18 52"
              stroke={`url(#gsTrailGrad-${uid})`}
              strokeWidth="4.2"
              strokeLinecap="round"
            />
            <path
              d="M -18 -18 L 28 30 M 2 -28 L 42 12"
              stroke={INK_SUMI.deep}
              strokeOpacity="0.32"
              strokeWidth="2"
              strokeLinecap="round"
              strokeDasharray="16 8"
            />
            {/* Giant Sumi-Ink Palm angled diagonally with all 5 fingers pointing upward */}
            <g transform="rotate(24 60 62) translate(0 124) scale(1 -1)" filter={`url(#${inkId})`}>
              {/* Thumb (left side, extended outward and upward) */}
              <path
                d="M 38 66 Q 18 62 14 74 Q 14 82 26 84 L 40 82 Z"
                fill={`url(#gsPalmGrad-${uid})`}
                stroke={INK_SUMI.deep}
                strokeWidth="3.6"
                strokeLinejoin="round"
              />
              {/* Four massive fingers angled down to slam the earth */}
              <path
                d="M 38 76 L 34 102 Q 36 110 43 108 Q 48 106 49 98 L 50 78"
                fill={`url(#gsPalmGrad-${uid})`}
                stroke={INK_SUMI.deep}
                strokeWidth="3.4"
                strokeLinejoin="round"
              />
              <path
                d="M 49 78 L 48 110 Q 51 118 58 117 Q 63 115 64 107 L 64 78"
                fill={`url(#gsPalmGrad-${uid})`}
                stroke={INK_SUMI.deep}
                strokeWidth="3.4"
                strokeLinejoin="round"
              />
              <path
                d="M 63 77 L 65 108 Q 68 115 75 113 Q 80 111 79 102 L 77 75"
                fill={`url(#gsPalmGrad-${uid})`}
                stroke={INK_SUMI.deep}
                strokeWidth="3.4"
                strokeLinejoin="round"
              />
              <path
                d="M 76 72 L 81 98 Q 84 105 90 102 Q 95 99 92 91 L 87 68"
                fill={`url(#gsPalmGrad-${uid})`}
                stroke={INK_SUMI.deep}
                strokeWidth="3.4"
                strokeLinejoin="round"
              />
              {/* Broad palm body */}
              <path
                d="M 36 46 Q 34 68 38 80 Q 60 88 86 78 Q 92 60 86 44 Q 62 34 36 46 Z"
                fill={`url(#gsPalmGrad-${uid})`}
                stroke={INK_SUMI.deep}
                strokeWidth="4"
                strokeLinejoin="round"
              />
              {/* Palm crease lines & cinnabar Daoist seal glyph */}
              <path
                d="M 44 60 Q 62 56 80 62 M 48 70 Q 62 66 76 71"
                fill="none"
                stroke={INK_SUMI.deep}
                strokeOpacity="0.48"
                strokeWidth="2"
                strokeLinecap="round"
              />
              <circle
                cx="61"
                cy="58"
                r="10.5"
                fill="#A83226"
                fillOpacity="0.22"
                stroke="#9C2A1E"
                strokeWidth="1.8"
                strokeDasharray="6 3"
              />
              <path
                d="M 61 50 L 63.5 55.5 L 69 58 L 63.5 60.5 L 61 66 L 58.5 60.5 L 53 58 L 58.5 55.5 Z"
                fill="#FAF2DC"
                stroke="#9C2A1E"
                strokeWidth="1.2"
                strokeLinejoin="round"
              />
              {/* Wrist cuff arc */}
              <path
                d="M 38 39 Q 61 31 84 39"
                fill="none"
                stroke={INK_SUMI.parchmentCore}
                strokeWidth="2.4"
                strokeLinecap="round"
              />
            </g>
          </svg>
        </div>
      </div>

      {/* Golden-ink burst flash right when the sky palm crashes into the earth */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute z-[21]"
        style={{
          left: targetX,
          bottom: 4,
          width: crackW * 0.92,
          height: crackW * 0.48,
          marginLeft: -(crackW * 0.92) / 2,
          borderRadius: '50%',
          background: 'radial-gradient(ellipse at center, rgba(250,242,220,0.92) 0%, rgba(230,186,92,0.55) 45%, rgba(28,23,20,0) 78%)',
          animationName: 'gs-sky-palm-flash',
          animationDuration: dur,
          animationTimingFunction: 'ease-out',
          animationFillMode: 'both',
        }}
      />

      {/* Cracked ground shock ring split behind/in front of feet */}
      <SplitDepthRing
        boxStyle={{
          left: targetX,
          bottom: 10,
          width: crackW,
          height: crackW * 0.44,
          marginLeft: -crackW / 2,
          marginBottom: -(crackW * 0.44) / 2,
        }}
        animStyle={{
          animationName: 'gs-crack',
          animationDuration: dur,
          animationTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
          animationFillMode: 'both',
        }}
      >
        <svg viewBox="0 0 120 56" className="w-full h-full overflow-visible">
          <g filter={`url(#${inkId})`}>
            <ellipse
              cx="60"
              cy="28"
              rx="50"
              ry="19"
              fill={INK_SUMI.rawOchre}
              fillOpacity="0.18"
              stroke={INK_SUMI.deep}
              strokeWidth="4.6"
              strokeDasharray="62 10 38 8"
            />
            <ellipse
              cx="60"
              cy="28"
              rx="50"
              ry="19"
              fill="none"
              stroke={INK_SUMI.ochre}
              strokeWidth="2.0"
              strokeDasharray="58 14 34 12"
            />
            <polyline points="60,28 24,14 12,8" fill="none" stroke={INK_SUMI.deep} strokeWidth="2.8" strokeLinecap="round" />
            <polyline points="60,28 96,15 110,9" fill="none" stroke={INK_SUMI.deep} strokeWidth="2.5" strokeLinecap="round" />
            <polyline points="60,28 30,43 16,49" fill="none" stroke={INK_SUMI.deep} strokeWidth="2.8" strokeLinecap="round" />
            <polyline points="60,28 92,43 106,49" fill="none" stroke={INK_SUMI.deep} strokeWidth="2.5" strokeLinecap="round" />
            <polyline points="60,28 24,14 12,8" fill="none" stroke={INK_SUMI.parchmentCore} strokeWidth="1.0" />
            <polyline points="60,28 92,43 106,49" fill="none" stroke={INK_SUMI.goldWash} strokeWidth="1.0" />
          </g>
        </svg>
      </SplitDepthRing>

      {/* Flying stone fragments kicked up from ground slam */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-visible z-[22]">
        {STRENGTH_ROCKS.map((r, idx) => (
          <svg
            key={idx}
            viewBox="0 0 12 12"
            className="anim-fb-piece absolute overflow-visible"
            style={
              {
                left: targetX,
                bottom: 14,
                width: r.size,
                height: r.size,
                marginLeft: -r.size / 2,
                '--sx': `${r.sx * (isBeast ? 1.3 : 1)}px`,
                '--sy': `${r.sy * (isBeast ? 1.2 : 1)}px`,
                animationName: 'gs-rock',
                animationDuration: dur,
                animationTimingFunction: 'cubic-bezier(0.16, 0.85, 0.25, 1)',
                animationFillMode: 'both',
              } as React.CSSProperties
            }
          >
            <polygon
              points="2,9 4,2 10,3 11,9 6,11"
              fill={idx % 2 === 0 ? INK_SUMI.sandInk : INK_SUMI.rawOchre}
              stroke={INK_SUMI.deep}
              strokeWidth="1.6"
              strokeLinejoin="round"
              transform={`rotate(${r.rot} 6 6)`}
            />
          </svg>
        ))}
      </div>
    </>
  );
};

const StunStarSvg: React.FC<{ accent?: boolean }> = ({ accent = false }) => (
  <svg viewBox="0 0 24 24" className="w-full h-full overflow-visible drop-shadow-[0_1px_2px_rgba(24,20,16,0.45)]">
    <polygon
      points="12,1.6 14.9,8.2 22,8.9 16.6,13.6 18.2,20.6 12,16.9 5.8,20.6 7.4,13.6 2,8.9 9.1,8.2"
      fill={accent ? '#F7D874' : '#E8BA4A'}
      stroke={INK_SUMI.deep}
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
    <polygon
      points="12,5.4 13.4,9.2 17.3,9.6 14.3,12.1 15.2,15.9 12,13.9 8.8,15.9 9.7,12.1 6.7,9.6 10.6,9.2"
      fill={INK_SUMI.parchmentCore}
      fillOpacity="0.65"
    />
  </svg>
);

/* Persistent 2 circling dizzy stars above head while target has 'Choáng' status */
export const StunStarsMark: React.FC<{
  side: 'player' | 'enemy';
  enemyKind: 'human' | 'beast';
  compact?: boolean;
}> = ({ side, enemyKind, compact = false }) => {
  const isBeast = side === 'enemy' && enemyKind === 'beast';
  const targetX = side === 'player' ? '25%' : '75%';
  const headTopY = isBeast ? (compact ? 142 : 166) : compact ? 96 : 112;
  const starSize = compact ? 15 : 18;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute z-[26]"
      style={{
        left: targetX,
        bottom: headTopY,
        width: 56,
        height: 24,
        marginLeft: -28,
        marginBottom: -12,
      }}
    >
      {/* Subtle dashed gold-ink orbit path above target head */}
      <svg viewBox="0 0 56 24" className="w-full h-full overflow-visible">
        <ellipse
          cx="28"
          cy="12"
          rx="22"
          ry="7"
          fill="none"
          stroke={INK_SUMI.goldWash}
          strokeOpacity="0.45"
          strokeWidth="1.15"
          strokeDasharray="6 4"
        />
      </svg>

      {/* Star 1 & Star 2 orbiting 180 deg apart along a tilted horizontal 3D ellipse */}
      {[0, 1].map((idx) => {
        const delayX = idx === 0 ? '0ms' : '-550ms';
        const delayY = idx === 0 ? '-275ms' : '-825ms';
        return (
          <div
            key={idx}
            className="anim-stun-orbit-x absolute left-1/2 top-1/2"
            style={{
              width: starSize,
              height: starSize,
              marginLeft: -starSize / 2,
              marginTop: -starSize / 2,
              animationDelay: delayX,
            }}
          >
            <div
              className="anim-stun-orbit-y w-full h-full"
              style={{ animationDelay: delayY }}
            >
              <div
                className="anim-stun-star-tilt w-full h-full"
                style={{ animationDelay: delayX }}
              >
                <StunStarSvg accent={idx === 0} />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};

/* ===== Skill FX 23: Bát Quái Chưởng (eight_trigram_palm) ===== */
const EightTrigramPalmEffect: React.FC<{
  casterSide: 'player' | 'enemy';
  enemyKind: 'human' | 'beast';
  speedScale: number;
  compact?: boolean;
}> = ({ casterSide, enemyKind, speedScale, compact = false }) => {
  const uid = React.useId().replace(/:/g, '');
  const dur = `${SKILL_EFFECT_META.eight_trigram_palm.durationMs * speedScale}ms`;
  const targetIsEnemy = casterSide === 'player';
  const isBeast = targetIsEnemy && enemyKind === 'beast';
  const targetX = targetIsEnemy ? '75%' : '25%';
  const targetY = isBeast ? (compact ? 94 : 114) : compact ? 56 : 64;
  const sealW = (compact ? 132 : 156) * (isBeast ? 1.25 : 1);
  const sealH = (compact ? 38 : 46) * (isBeast ? 1.18 : 1);
  const palmSize = compact ? 46 : 54;
  const inkId = `bqInk-${uid}`;

  return (
    <>
      <svg aria-hidden="true" width="0" height="0" className="absolute pointer-events-none">
        <defs>
          <InkBrushFilterDef id={inkId} scale={2.0} baseFrequency={0.075} />
        </defs>
      </svg>

      {/* Eight Trigram octagonal ink seal matching Thổ Lưu Hà footprint, split behind/in front of feet */}
      <SplitDepthRing
        boxStyle={{
          left: targetX,
          bottom: 2,
          width: sealW,
          height: sealH,
          marginLeft: -sealW / 2,
        }}
        animClassName="w-full h-full flex items-center justify-center"
        animStyle={{
          transform: `scaleY(${sealH / sealW})`,
        }}
      >
        <div
          className="anim-fb-piece shrink-0"
          style={{
            width: sealW,
            height: sealW,
            animationName: 'bq-seal',
            animationDuration: dur,
            animationTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
            animationFillMode: 'both',
          }}
        >
          <svg viewBox="0 0 120 120" className="w-full h-full overflow-visible">
            <g filter={`url(#${inkId})`}>
              <polygon
                points="60,4 99,21 116,60 99,99 60,116 21,99 4,60 21,21"
                fill={INK_SUMI.parchmentCore}
                fillOpacity="0.22"
                stroke={INK_SUMI.deep}
                strokeWidth="5.2"
                strokeLinejoin="round"
              />
              <polygon
                points="60,4 99,21 116,60 99,99 60,116 21,99 4,60 21,21"
                fill="none"
                stroke={INK_SUMI.bronze}
                strokeWidth="2.8"
                strokeLinejoin="round"
              />
              <circle cx="60" cy="60" r="38" fill="none" stroke={INK_SUMI.deep} strokeWidth="2.4" strokeDasharray="10 6" />
              <circle cx="60" cy="60" r="24" fill="none" stroke={INK_SUMI.goldWash} strokeWidth="1.8" />
              <path d="M60 36 A12 12 0 0 1 60 60 A12 12 0 0 0 60 84" fill="none" stroke={INK_SUMI.deep} strokeWidth="2.8" strokeLinecap="round" />
            </g>
          </svg>
        </div>
      </SplitDepthRing>

      {/* Two staggered ink-brushed open-palm (bàn tay) strikes over target chest */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-visible z-[22]">
        {[
          { ox: -15, oy: -4, delay: 0, flip: false, rot: -14 },
          { ox: 15, oy: 10, delay: 130, flip: true, rot: 14 },
        ].map((p, idx) => (
          <div
            key={idx}
            className="anim-fb-piece absolute"
            style={{
              left: `calc(${targetX} + ${p.ox}px)`,
              bottom: targetY + p.oy,
              width: palmSize,
              height: palmSize,
              marginLeft: -palmSize / 2,
              marginBottom: -palmSize / 2,
              animationName: 'bq-palm',
              animationDuration: dur,
              animationDelay: `${p.delay * speedScale}ms`,
              animationTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
              animationFillMode: 'both',
            }}
          >
            <svg
              viewBox="0 0 64 64"
              className="w-full h-full overflow-visible"
              style={{
                transform: `${p.flip ? 'scaleX(-1) ' : ''}rotate(${p.rot}deg)`,
              }}
            >
              <defs>
                <radialGradient id={`bqPalm-${uid}-${idx}`} cx="50%" cy="62%" r="48%">
                  <stop offset="0%" stopColor={INK_SUMI.parchmentCore} stopOpacity="0.92" />
                  <stop offset="58%" stopColor={INK_SUMI.goldWash} stopOpacity="0.78" />
                  <stop offset="100%" stopColor={INK_SUMI.bronze} stopOpacity="0.34" />
                </radialGradient>
              </defs>
              <g filter={`url(#${inkId})`}>
                {/* Broken Enso ink ring around palm imprint */}
                <circle cx="32" cy="36" r="24" fill="none" stroke={INK_SUMI.deep} strokeWidth="2.0" strokeDasharray="16 8 22 6" opacity="0.72" />
                {/* Open five-finger palm silhouette */}
                <path
                  d="
                    M20 48 C18 43, 17 37, 17 32
                    L11 24 C9 21, 13 17, 16 20 L21 27
                    L21 12 C21 8, 26 8, 26 12 L26 26
                    L28 9 C28 5, 34 5, 34 9 L34 26
                    L37 11 C37 7, 42 7, 42 11 L41 27
                    L46 18 C48 15, 53 18, 50 22 L44 34
                    C44 43, 39 51, 32 52 C26 53, 22 51, 20 48 Z
                  "
                  fill={`url(#bqPalm-${uid}-${idx})`}
                  stroke={INK_SUMI.deep}
                  strokeWidth="2.4"
                  strokeLinejoin="round"
                />
                {/* Cinnabar meridian stamp on palm */}
                <circle cx="32" cy="38" r="3.6" fill={INK_SUMI.cinnabar} stroke={INK_SUMI.deep} strokeWidth="1.2" />
              </g>
            </svg>
          </div>
        ))}
      </div>
    </>
  );
};

/* ===== Skill FX 24: Bát Môn Độn Giáp (eight_inner_gates) ===== */
const EightInnerGatesEffect: React.FC<{
  casterSide: 'player' | 'enemy';
  enemyKind: 'human' | 'beast';
  speedScale: number;
  compact?: boolean;
}> = ({ casterSide, enemyKind, speedScale, compact = false }) => {
  const uid = React.useId().replace(/:/g, '');
  const dur = `${SKILL_EFFECT_META.eight_inner_gates.durationMs * speedScale}ms`;
  const isPlayerCaster = casterSide === 'player';
  const isBeast = !isPlayerCaster && enemyKind === 'beast';
  const centerX = isPlayerCaster ? '25%' : '75%';
  const torsoY = isBeast ? (compact ? 94 : 114) : compact ? 54 : 62;
  const colH = isBeast ? (compact ? 148 : 176) : compact ? 104 : 118;
  const ringSize = (compact ? 82 : 96) * (isBeast ? 1.4 : 1);
  const inkId = `eigInk-${uid}`;

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-visible z-[9]">
      <svg width="0" height="0" className="absolute">
        <defs>
          <InkBrushFilterDef id={inkId} scale={2.4} baseFrequency={0.075} />
        </defs>
      </svg>

      {/* Flanking jade-cinnabar sumi-e gate qi ribbons behind caster */}
      {[-1, 1].map((side) => (
        <svg
          key={side}
          viewBox="0 0 28 110"
          className="anim-fb-piece absolute overflow-visible"
          style={{
            left: `calc(${centerX} + ${side * (isBeast ? 48 : 30)}px)`,
            bottom: 10,
            width: isBeast ? 36 : 28,
            height: colH,
            marginLeft: -(isBeast ? 18 : 14),
            animationName: 'eig-steam',
            animationDuration: dur,
            animationDelay: `${(side === 1 ? 45 : 0) * speedScale}ms`,
            animationTimingFunction: 'ease-out',
            animationFillMode: 'both',
          }}
        >
          <defs>
            <linearGradient id={`eigS-${uid}-${side}`} x1="50%" y1="100%" x2="50%" y2="0%">
              <stop offset="0%" stopColor={INK_SUMI.windDeep} stopOpacity="0" />
              <stop offset="28%" stopColor={INK_SUMI.windJade} stopOpacity="0.86" />
              <stop offset="68%" stopColor={INK_SUMI.cinnabar} stopOpacity="0.78" />
              <stop offset="100%" stopColor={INK_SUMI.parchmentCore} stopOpacity="0" />
            </linearGradient>
          </defs>
          <g filter={`url(#${inkId})`}>
            <path
              d="M14 108 C4 84, 24 62, 12 40 C6 24, 18 12, 14 2 C22 18, 12 34, 18 50 C26 70, 10 88, 14 108 Z"
              fill={`url(#eigS-${uid}-${side})`}
              stroke={INK_SUMI.deep}
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
          </g>
        </svg>
      ))}

      {/* Broken Enso gate-opening ring behind chest */}
      <div
        className="anim-fb-piece absolute"
        style={{
          left: centerX,
          bottom: torsoY,
          width: ringSize,
          height: ringSize,
          marginLeft: -ringSize / 2,
          marginBottom: -ringSize / 2,
          animationName: 'eig-ring',
          animationDuration: dur,
          animationTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
          animationFillMode: 'both',
        }}
      >
        <svg viewBox="0 0 96 96" className="w-full h-full overflow-visible">
          <g filter={`url(#${inkId})`}>
            <circle cx="48" cy="48" r="38" fill="none" stroke={INK_SUMI.deep} strokeWidth="5.2" strokeDasharray="58 14 48 16" strokeLinecap="round" opacity="0.82" />
            <circle cx="48" cy="48" r="38" fill="none" stroke={INK_SUMI.goldWash} strokeWidth="2.4" strokeDasharray="54 18 44 20" strokeLinecap="round" />
            <circle cx="48" cy="48" r="28" fill="none" stroke={INK_SUMI.windJade} strokeWidth="2.2" strokeDasharray="12 6" opacity="0.88" />
          </g>
        </svg>
      </div>
    </div>
  );
};

/* ===== Skill FX 25: Khôi Lỗi (puppet) ===== */
const PuppetEffect: React.FC<{
  casterSide: 'player' | 'enemy';
  enemyKind: 'human' | 'beast';
  speedScale: number;
  compact?: boolean;
}> = ({ casterSide, enemyKind, speedScale, compact = false }) => {
  const uid = React.useId().replace(/:/g, '');
  const isPlayerCast = casterSide === 'player';
  const geom = getFireballGeometry(casterSide, enemyKind, compact);
  const palm = getPlayerPoseOrigin('palm', compact);
  const startXCss = isPlayerCast ? palm.xCss : geom.startX;
  const startYVal = isPlayerCast ? palm.yBottom : parseFloat(geom.startY);
  const startYCss = `${startYVal}px`;
  const stageRef = React.useRef<HTMLDivElement>(null);
  const stageSize = useStageSize(stageRef);
  const measuredDelta = stageSize
    ? {
        dx:
          (parseFloat(geom.endX) / 100) * stageSize.width -
          (isPlayerCast
            ? stageSize.width * palm.xPct + palm.offsetX
            : (parseFloat(geom.startX) / 100) * stageSize.width),
        dy: startYVal - parseFloat(geom.endY),
      }
    : { dx: geom.dxPx, dy: geom.dyPx };

  const dur = `${SKILL_EFFECT_META.puppet.durationMs * speedScale}ms`;
  const angleDeg = (Math.atan2(measuredDelta.dy, Math.abs(measuredDelta.dx) || 1) * 180) / Math.PI;
  const isBeast = casterSide === 'player' && enemyKind === 'beast';
  const inkId = `ppInk-${uid}`;

  return (
    <div ref={stageRef} aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-visible z-[22]">
      <svg width="0" height="0" className="absolute">
        <defs>
          <InkBrushFilterDef id={inkId} scale={2.0} baseFrequency={0.08} />
        </defs>
      </svg>

      {/* Twin straight-line ink-threaded senbon needles launched from open palm */}
      {[
        { oy: 8, delay: 0 },
        { oy: -8, delay: 80 },
      ].map((d, idx) => (
        <div
          key={idx}
          className="anim-fb-piece absolute"
          style={
            {
              left: startXCss,
              bottom: `calc(${startYCss} + ${d.oy}px)`,
              width: compact ? 56 : 66,
              height: 14,
              marginLeft: -(compact ? 28 : 33),
              marginBottom: -7,
              '--pp-dx': `${measuredDelta.dx}px`,
              '--pp-dy': `${measuredDelta.dy}px`,
              animationName: 'pp-dart',
              animationDuration: dur,
              animationDelay: `${d.delay * speedScale}ms`,
              animationTimingFunction: 'cubic-bezier(0.24, 0.04, 0.78, 1)',
              animationFillMode: 'both',
            } as React.CSSProperties
          }
        >
          <svg
            viewBox="0 0 80 16"
            className="w-full h-full overflow-visible"
            style={{
              transform: `${geom.mirror ? 'scaleX(-1) ' : ''}rotate(${angleDeg}deg)`,
            }}
          >
            {/* Dashed violet-ink puppet thread */}
            <line x1="0" y1="8" x2="50" y2="8" stroke={INK_SUMI.poisonInk} strokeWidth="1.6" strokeDasharray="5 3" opacity="0.88" />
            {/* Ink-outlined iron senbon needle with jade poison tip */}
            <polygon points="44,5.5 64,4.5 79,8 64,11.5 44,10.5" fill={INK_SUMI.ironLight} stroke={INK_SUMI.deep} strokeWidth="1.5" strokeLinejoin="round" />
            <polygon points="64,4.5 79,8 64,11.5" fill={INK_SUMI.poisonJade} stroke={INK_SUMI.deep} strokeWidth="1.2" strokeLinejoin="round" />
          </svg>
        </div>
      ))}

      {/* Localized watercolor poison ink puff on target */}
      <div
        className="anim-fb-piece absolute"
        style={{
          left: geom.endX,
          bottom: geom.endY,
          width: (compact ? 68 : 78) * (isBeast ? 1.3 : 1),
          height: (compact ? 68 : 78) * (isBeast ? 1.3 : 1),
          marginLeft: -((compact ? 68 : 78) * (isBeast ? 1.3 : 1)) / 2,
          marginBottom: -((compact ? 68 : 78) * (isBeast ? 1.3 : 1)) / 2,
          animationName: 'pp-poison',
          animationDuration: dur,
          animationTimingFunction: 'ease-out',
          animationFillMode: 'both',
        }}
      >
        <svg viewBox="0 0 76 76" className="w-full h-full overflow-visible">
          <g filter={`url(#${inkId})`}>
            <circle cx="30" cy="40" r="18" fill={INK_SUMI.poisonInk} fillOpacity="0.48" stroke={INK_SUMI.deep} strokeWidth="1.4" strokeOpacity="0.65" />
            <circle cx="46" cy="36" r="16" fill={INK_SUMI.poisonJade} fillOpacity="0.46" stroke={INK_SUMI.deep} strokeWidth="1.4" strokeOpacity="0.62" />
            <circle cx="38" cy="30" r="14" fill={INK_SUMI.poisonInk} fillOpacity="0.34" />
          </g>
        </svg>
      </div>

      {/* Rising ink-outlined poison droplets */}
      {[-14, 0, 14].map((ox, i) => (
        <svg
          key={i}
          viewBox="0 0 10 12"
          className="anim-fb-piece absolute overflow-visible"
          style={{
            left: `calc(${geom.endX} + ${ox}px)`,
            bottom: `calc(${geom.endY} + ${i === 1 ? 8 : -2}px)`,
            width: 7,
            height: 8.5,
            marginLeft: -3.5,
            animationName: 'pp-bubble',
            animationDuration: dur,
            animationDelay: `${i * 55 * speedScale}ms`,
            animationTimingFunction: 'ease-out',
            animationFillMode: 'both',
          }}
        >
          <path
            d="M5 1 C2.5 5, 1.5 7, 1.5 8.5 A3.5 3.5 0 0 0 8.5 8.5 C8.5 7, 7.5 5, 5 1 Z"
            fill={i % 2 === 0 ? INK_SUMI.poisonJade : INK_SUMI.poisonInk}
            stroke={INK_SUMI.deep}
            strokeWidth="1.2"
          />
        </svg>
      ))}
    </div>
  );
};

/* ===== Skill FX 26: Bạo Viêm Châu (bomb) ===== */
const BOMB_SPARKS = [
  { sx: -38, sy: -26, color: INK_SUMI.parchmentCore },
  { sx: -22, sy: -42, color: INK_SUMI.vermilion },
  { sx: 20, sy: -40, color: INK_SUMI.goldWash },
  { sx: 40, sy: -20, color: INK_SUMI.cinnabar },
  { sx: 28, sy: 24, color: INK_SUMI.ochre },
  { sx: -30, sy: 22, color: INK_SUMI.cinnabarDeep },
];

const BombEffect: React.FC<{
  casterSide: 'player' | 'enemy';
  enemyKind: 'human' | 'beast';
  speedScale: number;
  compact?: boolean;
}> = ({ casterSide, enemyKind, speedScale, compact = false }) => {
  const uid = React.useId().replace(/:/g, '');
  const isPlayerCast = casterSide === 'player';
  const geom = getFireballGeometry(casterSide, enemyKind, compact);
  const palm = getPlayerPoseOrigin('palm', compact);
  const startXCss = isPlayerCast ? palm.xCss : geom.startX;
  const startYVal = isPlayerCast ? palm.yBottom : parseFloat(geom.startY);
  const startYCss = `${startYVal}px`;
  const stageRef = React.useRef<HTMLDivElement>(null);
  const stageSize = useStageSize(stageRef);
  const measuredDelta = stageSize
    ? {
        dx:
          (parseFloat(geom.endX) / 100) * stageSize.width -
          (isPlayerCast
            ? stageSize.width * palm.xPct + palm.offsetX
            : (parseFloat(geom.startX) / 100) * stageSize.width),
        dy: startYVal - parseFloat(geom.endY),
      }
    : { dx: geom.dxPx, dy: geom.dyPx };

  const dur = `${SKILL_EFFECT_META.bomb.durationMs * speedScale}ms`;
  const isBeast = casterSide === 'player' && enemyKind === 'beast';
  const blastSize = (compact ? 78 : 92) * (isBeast ? 1.32 : 1);
  const inkId = `bmInk-${uid}`;

  return (
    <div ref={stageRef} aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-visible z-[22]">
      <svg width="0" height="0" className="absolute">
        <defs>
          <InkBrushFilterDef id={inkId} scale={2.6} baseFrequency={0.075} />
        </defs>
      </svg>

      {/* Round iron incendiary ink bomb flying straight from open palm */}
      <div
        className="anim-fb-piece absolute"
        style={
          {
            left: startXCss,
            bottom: startYCss,
            width: compact ? 30 : 36,
            height: compact ? 30 : 36,
            marginLeft: -(compact ? 15 : 18),
            marginBottom: -(compact ? 15 : 18),
            '--bm-dx': `${measuredDelta.dx}px`,
            '--bm-dy': `${measuredDelta.dy}px`,
            animationName: 'bm-flight',
            animationDuration: dur,
            animationTimingFunction: 'cubic-bezier(0.28, 0.04, 0.78, 1)',
            animationFillMode: 'both',
          } as React.CSSProperties
        }
      >
        <div
          className="w-full h-full"
          style={{
            animationName: 'bm-spin',
            animationDuration: `${480 * speedScale}ms`,
            animationTimingFunction: 'linear',
            animationIterationCount: 'infinite',
          }}
        >
          <svg viewBox="0 0 36 36" className="w-full h-full overflow-visible">
            <circle cx="18" cy="20" r="11" fill={INK_SUMI.ironGray} stroke={INK_SUMI.deep} strokeWidth="2.4" />
            <path d="M12.5 17a5.2 5.2 0 0 1 5-4" fill="none" stroke={INK_SUMI.ironLight} strokeWidth="2.0" strokeLinecap="round" />
            <rect x="14.5" y="7" width="7" height="4.2" rx="1" fill={INK_SUMI.mid} stroke={INK_SUMI.deep} strokeWidth="1.5" />
            <path d="M18 7 Q22 2 27 4" fill="none" stroke={INK_SUMI.ochre} strokeWidth="2.0" strokeLinecap="round" />
            <circle cx="27" cy="4" r="3.2" fill={INK_SUMI.cinnabar} stroke={INK_SUMI.deep} strokeWidth="1.2" />
            <circle cx="27" cy="4" r="1.4" fill={INK_SUMI.parchmentCore} />
          </svg>
        </div>
      </div>

      {/* Explosive sumi-e ink starburst & wash core */}
      <div
        className="anim-fb-piece absolute"
        style={{
          left: geom.endX,
          bottom: geom.endY,
          width: blastSize,
          height: blastSize,
          marginLeft: -blastSize / 2,
          marginBottom: -blastSize / 2,
          animationName: 'bm-blast',
          animationDuration: dur,
          animationTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
          animationFillMode: 'both',
        }}
      >
        <svg viewBox="0 0 90 90" className="w-full h-full overflow-visible">
          <defs>
            <radialGradient id={`bmG-${uid}`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={INK_SUMI.parchmentCore} stopOpacity="0.95" />
              <stop offset="38%" stopColor={INK_SUMI.ochre} stopOpacity="0.88" />
              <stop offset="70%" stopColor={INK_SUMI.cinnabar} stopOpacity="0.72" />
              <stop offset="100%" stopColor={INK_SUMI.deep} stopOpacity="0" />
            </radialGradient>
          </defs>
          <g filter={`url(#${inkId})`}>
            <circle cx="45" cy="45" r="38" fill={`url(#bmG-${uid})`} />
            <polygon
              points="45,4 54,28 80,22 62,44 82,66 56,60 45,84 34,60 10,66 28,44 10,22 36,28"
              fill="none"
              stroke={INK_SUMI.deep}
              strokeWidth="4.2"
              strokeLinejoin="round"
            />
            <polygon
              points="45,4 54,28 80,22 62,44 82,66 56,60 45,84 34,60 10,66 28,44 10,22 36,28"
              fill="none"
              stroke={INK_SUMI.goldWash}
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
          </g>
        </svg>
      </div>

      {/* Sumi-e ink smoke puff */}
      <div
        className="anim-fb-piece absolute"
        style={{
          left: geom.endX,
          bottom: `calc(${geom.endY} + 6px)`,
          width: blastSize * 0.72,
          height: blastSize * 0.56,
          marginLeft: -(blastSize * 0.72) / 2,
          marginBottom: -(blastSize * 0.56) / 2,
          animationName: 'bm-smoke',
          animationDuration: dur,
          animationTimingFunction: 'ease-out',
          animationFillMode: 'both',
        }}
      >
        <svg viewBox="0 0 80 56" className="w-full h-full overflow-visible">
          <g filter={`url(#${inkId})`}>
            <ellipse cx="28" cy="34" rx="19" ry="15" fill={INK_SUMI.ironGray} fillOpacity="0.62" stroke={INK_SUMI.deep} strokeWidth="1.6" />
            <ellipse cx="52" cy="32" rx="18" ry="14" fill={INK_SUMI.mid} fillOpacity="0.58" stroke={INK_SUMI.deep} strokeWidth="1.6" />
            <ellipse cx="40" cy="24" rx="16" ry="14" fill={INK_SUMI.ironLight} fillOpacity="0.46" />
          </g>
        </svg>
      </div>

      {BOMB_SPARKS.map((sp, i) => (
        <svg
          key={i}
          viewBox="0 0 10 10"
          className="anim-fb-piece absolute overflow-visible"
          style={
            {
              left: geom.endX,
              bottom: geom.endY,
              width: 7,
              height: 7,
              marginLeft: -3.5,
              marginBottom: -3.5,
              '--sx': `${sp.sx * (isBeast ? 1.25 : 1)}px`,
              '--sy': `${sp.sy * (isBeast ? 1.2 : 1)}px`,
              animationName: 'fb-spark',
              animationDuration: dur,
              animationTimingFunction: 'cubic-bezier(0.12, 0.85, 0.25, 1)',
              animationFillMode: 'both',
            } as React.CSSProperties
          }
        >
          <polygon points="5,0 8.5,5 5,10 1.5,5" fill={sp.color} stroke={INK_SUMI.deep} strokeWidth="1.2" />
        </svg>
      ))}
    </div>
  );
};

/* ===== Skill FX 27: Túy Tửu (liquor) ===== */
const LiquorEffect: React.FC<{
  casterSide: 'player' | 'enemy';
  enemyKind: 'human' | 'beast';
  speedScale: number;
  compact?: boolean;
}> = ({ casterSide, enemyKind, speedScale, compact = false }) => {
  const uid = React.useId().replace(/:/g, '');
  const isPlayerCast = casterSide === 'player';
  const geom = getFireballGeometry(casterSide, enemyKind, compact);
  const palm = getPlayerPoseOrigin('palm', compact);
  const startXCss = isPlayerCast ? palm.xCss : geom.startX;
  const startYVal = isPlayerCast ? palm.yBottom : parseFloat(geom.startY);
  const startYCss = `${startYVal}px`;
  const targetIsEnemy = casterSide === 'player';
  const isBeast = targetIsEnemy && enemyKind === 'beast';
  const headY = isBeast ? (compact ? 114 : 138) : compact ? 74 : 88;
  const endGourdY = headY + 12;
  const endOffset = targetIsEnemy ? -22 : 22;
  const stageRef = React.useRef<HTMLDivElement>(null);
  const stageSize = useStageSize(stageRef);
  const measuredDelta = stageSize
    ? {
        dx:
          (parseFloat(geom.endX) / 100) * stageSize.width +
          endOffset -
          (isPlayerCast
            ? stageSize.width * palm.xPct + palm.offsetX
            : (parseFloat(geom.startX) / 100) * stageSize.width),
        dy: startYVal - endGourdY,
      }
    : {
        dx: geom.dxPx + endOffset,
        dy: -(endGourdY - startYVal),
      };

  const dur = `${SKILL_EFFECT_META.liquor.durationMs * speedScale}ms`;
  const targetX = targetIsEnemy ? '75%' : '25%';
  const mistSize = (compact ? 72 : 84) * (isBeast ? 1.32 : 1);
  const inkId = `lqInk-${uid}`;

  return (
    <div ref={stageRef} aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-visible z-[22]">
      <svg width="0" height="0" className="absolute">
        <defs>
          <InkBrushFilterDef id={inkId} scale={2.2} baseFrequency={0.075} />
        </defs>
      </svg>

      {/* Amber watercolor intoxicating mist at target head upon arrival */}
      <div
        className="anim-fb-piece absolute"
        style={{
          left: targetX,
          bottom: headY - 22,
          width: mistSize,
          height: mistSize * 0.72,
          marginLeft: -mistSize / 2,
          marginBottom: -(mistSize * 0.72) / 2,
          animationName: 'lq-mist',
          animationDuration: dur,
          animationTimingFunction: 'ease-out',
          animationFillMode: 'both',
        }}
      >
        <svg viewBox="0 0 90 64" className="w-full h-full overflow-visible">
          <g filter={`url(#${inkId})`}>
            <circle cx="30" cy="34" r="19" fill={INK_SUMI.rawOchre} fillOpacity="0.38" stroke={INK_SUMI.deep} strokeWidth="1.2" strokeOpacity="0.48" />
            <circle cx="56" cy="30" r="20" fill={INK_SUMI.goldWash} fillOpacity="0.38" stroke={INK_SUMI.deep} strokeWidth="1.2" strokeOpacity="0.45" />
            <circle cx="42" cy="22" r="16" fill={INK_SUMI.parchmentCore} fillOpacity="0.36" />
          </g>
        </svg>
      </div>

      {/* Calligraphy-outlined wine gourd flying from open palm to target */}
      <div
        className="anim-fb-piece absolute"
        style={
          {
            left: startXCss,
            bottom: startYCss,
            width: 36,
            height: 40,
            marginLeft: -18,
            marginBottom: -20,
            '--lq-dx': `${measuredDelta.dx}px`,
            '--lq-dy': `${measuredDelta.dy}px`,
            animationName: 'lq-gourd',
            animationDuration: dur,
            animationTimingFunction: 'cubic-bezier(0.2, 0.72, 0.32, 1)',
            animationFillMode: 'both',
          } as React.CSSProperties
        }
      >
        <svg
          viewBox="0 0 38 44"
          className="w-full h-full overflow-visible"
          style={!targetIsEnemy ? { transform: 'scaleX(-1)' } : undefined}
        >
          <g filter={`url(#${inkId})`}>
            <path
              d="M19 4 L22 4 L22 10 C27 12, 27 18, 22 21 C30 24, 30 37, 19 39 C8 37, 8 24, 16 21 C11 18, 11 12, 16 10 L16 4 Z"
              fill={INK_SUMI.ochre}
              stroke={INK_SUMI.deep}
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            <path d="M13 28 Q19 25 25 29" fill="none" stroke={INK_SUMI.parchmentCore} strokeWidth="1.6" strokeLinecap="round" opacity="0.82" />
            <rect x="13" y="19" width="12" height="3.8" rx="1.2" fill={INK_SUMI.cinnabar} stroke={INK_SUMI.deep} strokeWidth="1.2" />
          </g>
        </svg>
      </div>

      {/* Swaying ink-outlined dizzy stars after gourd pours */}
      {[
        { ox: -14, x: 14, delay: 0 },
        { ox: 12, x: -16, delay: 110 },
      ].map((st, idx) => (
        <div
          key={idx}
          className="anim-fb-piece absolute"
          style={
            {
              left: `calc(${targetX} + ${st.ox}px)`,
              bottom: headY + 18,
              width: 16,
              height: 16,
              marginLeft: -8,
              marginBottom: -8,
              '--lq-x': `${st.x}px`,
              animationName: 'lq-dizzy',
              animationDuration: dur,
              animationDelay: `${st.delay * speedScale}ms`,
              animationTimingFunction: 'ease-in-out',
              animationFillMode: 'both',
            } as React.CSSProperties
          }
        >
          <svg viewBox="0 0 20 20" className="w-full h-full overflow-visible">
            <polygon
              points="10,2 12,8 18,10 12,12 10,18 8,12 2,10 8,8"
              fill={INK_SUMI.goldWash}
              stroke={INK_SUMI.deep}
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      ))}
    </div>
  );
};

/* ===== Skill FX 28: Cạm Bẫy (snared) ===== */
const SnaredEffect: React.FC<{
  casterSide: 'player' | 'enemy';
  enemyKind: 'human' | 'beast';
  speedScale: number;
  compact?: boolean;
}> = ({ casterSide, enemyKind, speedScale, compact = false }) => {
  const uid = React.useId().replace(/:/g, '');
  const dur = `${SKILL_EFFECT_META.snared.durationMs * speedScale}ms`;
  const targetIsEnemy = casterSide === 'player';
  const isBeast = targetIsEnemy && enemyKind === 'beast';
  const targetX = targetIsEnemy ? '75%' : '25%';
  const trapW = (compact ? 132 : 156) * (isBeast ? 1.38 : 1);
  const jawW = (compact ? 64 : 76) * (isBeast ? 1.38 : 1);
  const jawH = (compact ? 52 : 62) * (isBeast ? 1.38 : 1);
  const jawOffset = (compact ? 25 : 30) * (isBeast ? 1.38 : 1);
  const wireBottom = isBeast ? (compact ? 32 : 38) : compact ? 26 : 30;
  const inkId = `snInk-${uid}`;

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-visible z-[21]">
      <svg width="0" height="0" className="absolute">
        <defs>
          <InkBrushFilterDef id={inkId} scale={2.0} baseFrequency={0.075} />
        </defs>
      </svg>

      {/* Taut ink-drawn steel snare wire */}
      <div
        className="anim-fb-piece absolute h-[3.5px]"
        style={{
          left: targetX,
          bottom: wireBottom,
          width: trapW * 1.18,
          marginLeft: -(trapW * 1.18) / 2,
          background: `linear-gradient(90deg, transparent, ${INK_SUMI.deep}, ${INK_SUMI.ironLight}, ${INK_SUMI.deep}, transparent)`,
          animationName: 'sn-wire',
          animationDuration: dur,
          animationTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
          animationFillMode: 'both',
        }}
      />

      {/* Left snapping iron trap jaw */}
      <div
        className="anim-fb-piece absolute"
        style={{
          left: `calc(${targetX} - ${jawOffset}px)`,
          bottom: 8,
          width: jawW,
          height: jawH,
          marginLeft: -jawW / 2,
          transformOrigin: '100% 100%',
          animationName: 'sn-jaw-left',
          animationDuration: dur,
          animationTimingFunction: 'cubic-bezier(0.2, 0.9, 0.25, 1)',
          animationFillMode: 'both',
        }}
      >
        <svg viewBox="0 0 46 38" className="w-full h-full overflow-visible">
          <g filter={`url(#${inkId})`}>
            <path d="M4 35 C4 16, 17 8, 42 11 L44 18 C22 18, 13 24, 13 35 Z" fill={INK_SUMI.ironGray} stroke={INK_SUMI.deep} strokeWidth="2.4" strokeLinejoin="round" />
            <polygon points="16,12 21,2 25,11" fill={INK_SUMI.clayPaper} stroke={INK_SUMI.deep} strokeWidth="1.6" strokeLinejoin="round" />
            <polygon points="28,11 33,2 37,11" fill={INK_SUMI.clayPaper} stroke={INK_SUMI.deep} strokeWidth="1.6" strokeLinejoin="round" />
          </g>
        </svg>
      </div>

      {/* Right snapping iron trap jaw */}
      <div
        className="anim-fb-piece absolute"
        style={{
          left: `calc(${targetX} + ${jawOffset}px)`,
          bottom: 8,
          width: jawW,
          height: jawH,
          marginLeft: -jawW / 2,
          transformOrigin: '0% 100%',
          animationName: 'sn-jaw-right',
          animationDuration: dur,
          animationTimingFunction: 'cubic-bezier(0.2, 0.9, 0.25, 1)',
          animationFillMode: 'both',
        }}
      >
        <svg viewBox="0 0 46 38" className="w-full h-full overflow-visible">
          <g filter={`url(#${inkId})`}>
            <path d="M42 35 C42 16, 29 8, 4 11 L2 18 C24 18, 33 24, 33 35 Z" fill={INK_SUMI.ironGray} stroke={INK_SUMI.deep} strokeWidth="2.4" strokeLinejoin="round" />
            <polygon points="30,12 25,2 21,11" fill={INK_SUMI.clayPaper} stroke={INK_SUMI.deep} strokeWidth="1.6" strokeLinejoin="round" />
            <polygon points="18,11 13,2 9,11" fill={INK_SUMI.clayPaper} stroke={INK_SUMI.deep} strokeWidth="1.6" strokeLinejoin="round" />
          </g>
        </svg>
      </div>
    </div>
  );
};

/* ===== Skill FX 29: Vĩ Thú Chi Tâm (tailed_beast_heart) ===== */
const PURIFY_SHARDS = [
  { sx: -34, sy: -24, color: INK_SUMI.lightningWash },
  { sx: 36, sy: -20, color: INK_SUMI.poisonInk },
  { sx: -26, sy: 24, color: INK_SUMI.ironGray },
  { sx: 30, sy: 22, color: INK_SUMI.lightningWash },
  { sx: 0, sy: -36, color: INK_SUMI.cinnabar },
];

const TailedBeastHeartEffect: React.FC<{
  casterSide: 'player' | 'enemy';
  enemyKind: 'human' | 'beast';
  speedScale: number;
  compact?: boolean;
}> = ({ casterSide, enemyKind, speedScale, compact = false }) => {
  const uid = React.useId().replace(/:/g, '');
  const dur = `${SKILL_EFFECT_META.tailed_beast_heart.durationMs * speedScale}ms`;
  const isPlayerCaster = casterSide === 'player';
  const isBeast = !isPlayerCaster && enemyKind === 'beast';
  const centerX = isPlayerCaster ? '25%' : '75%';
  const torsoY = isBeast ? (compact ? 94 : 114) : compact ? 54 : 62;
  const heartSize = (compact ? 58 : 68) * (isBeast ? 1.3 : 1);
  const inkId = `tbhInk-${uid}`;

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-visible z-[22]">
      <svg width="0" height="0" className="absolute">
        <defs>
          <InkBrushFilterDef id={inkId} scale={2.2} baseFrequency={0.075} />
        </defs>
      </svg>

      <div
        className="anim-fb-piece absolute"
        style={{
          left: centerX,
          bottom: torsoY,
          width: heartSize,
          height: heartSize,
          marginLeft: -heartSize / 2,
          marginBottom: -heartSize / 2,
          animationName: 'tbh-pulse',
          animationDuration: dur,
          animationTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
          animationFillMode: 'both',
        }}
      >
        <svg viewBox="0 0 64 64" className="w-full h-full overflow-visible">
          <defs>
            <radialGradient id={`tbhG-${uid}`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={INK_SUMI.parchmentCore} stopOpacity="0.9" />
              <stop offset="52%" stopColor={INK_SUMI.cinnabar} stopOpacity="0.56" />
              <stop offset="100%" stopColor={INK_SUMI.cinnabarDeep} stopOpacity="0" />
            </radialGradient>
          </defs>
          <g filter={`url(#${inkId})`}>
            <circle cx="32" cy="32" r="28" fill={`url(#tbhG-${uid})`} />
            <circle cx="32" cy="32" r="22" fill="none" stroke={INK_SUMI.deep} strokeWidth="4.2" strokeDasharray="36 10 24 8" strokeLinecap="round" opacity="0.82" />
            <circle cx="32" cy="32" r="22" fill="none" stroke={INK_SUMI.goldWash} strokeWidth="1.8" strokeDasharray="32 14 20 12" strokeLinecap="round" />
            <path
              d="M32 45 C24 38, 16 32, 16 25 C16 20, 20 16, 25 16 C28 16, 30.5 18, 32 20.5 C33.5 18, 36 16, 39 16 C44 16, 48 20, 48 25 C48 32, 40 38, 32 45 Z"
              fill={INK_SUMI.cinnabar}
              stroke={INK_SUMI.deep}
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            <path d="M23 23 C23 20, 26 19, 28 20" fill="none" stroke={INK_SUMI.parchmentCore} strokeWidth="1.5" strokeLinecap="round" opacity="0.82" />
          </g>
        </svg>
      </div>

      {/* Shattering ink-outlined debuff shards */}
      {PURIFY_SHARDS.map((s, idx) => (
        <svg
          key={idx}
          viewBox="0 0 12 12"
          className="anim-fb-piece absolute overflow-visible"
          style={
            {
              left: centerX,
              bottom: torsoY,
              width: 9,
              height: 9,
              marginLeft: -4.5,
              marginBottom: -4.5,
              '--sx': `${s.sx * (isBeast ? 1.25 : 1)}px`,
              '--sy': `${s.sy * (isBeast ? 1.2 : 1)}px`,
              animationName: 'tbh-shard',
              animationDuration: dur,
              animationTimingFunction: 'cubic-bezier(0.16, 0.85, 0.25, 1)',
              animationFillMode: 'both',
            } as React.CSSProperties
          }
        >
          <polygon points="6,0.5 11.5,6 6,11.5 0.5,6" fill={s.color} stroke={INK_SUMI.deep} strokeWidth="1.5" />
        </svg>
      ))}
    </div>
  );
};

/* ===== Skill FX 30: Thiên Chi Chú Ấn (cursed_seal) ===== */
const CursedSealEffect: React.FC<{
  casterSide: 'player' | 'enemy';
  enemyKind: 'human' | 'beast';
  speedScale: number;
  compact?: boolean;
}> = ({ casterSide, enemyKind, speedScale, compact = false }) => {
  const uid = React.useId().replace(/:/g, '');
  const dur = `${SKILL_EFFECT_META.cursed_seal.durationMs * speedScale}ms`;
  const isPlayerCaster = casterSide === 'player';
  const isBeast = !isPlayerCaster && enemyKind === 'beast';
  const centerX = isPlayerCaster ? '25%' : '75%';
  const torsoY = isBeast ? (compact ? 94 : 114) : compact ? 54 : 62;
  const colH = isBeast ? (compact ? 140 : 164) : compact ? 96 : 110;
  const markSize = compact ? 46 : 54;
  const inkId = `csInk-${uid}`;

  return (
    <>
      <svg aria-hidden="true" width="0" height="0" className="absolute pointer-events-none">
        <defs>
          <InkBrushFilterDef id={inkId} scale={2.4} baseFrequency={0.075} />
        </defs>
      </svg>

      {/* Flanking ink-violet & cinnabar curse wisps behind caster */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-visible z-[9]">
        {[-1, 1].map((side) => (
          <svg
            key={side}
            viewBox="0 0 28 100"
            className="anim-fb-piece absolute overflow-visible"
            style={{
              left: `calc(${centerX} + ${side * (isBeast ? 46 : 28)}px)`,
              bottom: 10,
              width: isBeast ? 32 : 26,
              height: colH,
              marginLeft: -(isBeast ? 16 : 13),
              animationName: 'cs-wisp',
              animationDuration: dur,
              animationDelay: `${(side === 1 ? 50 : 0) * speedScale}ms`,
              animationTimingFunction: 'ease-out',
              animationFillMode: 'both',
            }}
          >
            <defs>
              <linearGradient id={`csW-${uid}-${side}`} x1="50%" y1="100%" x2="50%" y2="0%">
                <stop offset="0%" stopColor={INK_SUMI.reaperInk} stopOpacity="0" />
                <stop offset="32%" stopColor={INK_SUMI.poisonInk} stopOpacity="0.88" />
                <stop offset="72%" stopColor={INK_SUMI.cinnabar} stopOpacity="0.68" />
                <stop offset="100%" stopColor={INK_SUMI.deep} stopOpacity="0" />
              </linearGradient>
            </defs>
            <g filter={`url(#${inkId})`}>
              <path
                d="M14 98 C4 76, 24 54, 12 34 C6 20, 18 10, 14 2 C22 16, 12 30, 18 46 C26 64, 10 82, 14 98 Z"
                fill={`url(#csW-${uid}-${side})`}
                stroke={INK_SUMI.deep}
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
            </g>
          </svg>
        ))}
      </div>

      {/* Hand-brushed three-tomoe Heaven Curse Mark */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-visible z-[22]">
        <div
          className="anim-fb-piece absolute"
          style={{
            left: centerX,
            bottom: torsoY,
            width: markSize,
            height: markSize,
            marginLeft: -markSize / 2,
            marginBottom: -markSize / 2,
            animationName: 'cs-mark',
            animationDuration: dur,
            animationTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
            animationFillMode: 'both',
          }}
        >
          <svg viewBox="0 0 60 60" className="w-full h-full overflow-visible">
            <g filter={`url(#${inkId})`}>
              <circle cx="30" cy="30" r="24" fill={INK_SUMI.parchmentCore} fillOpacity="0.44" stroke={INK_SUMI.deep} strokeWidth="2.8" />
              <circle cx="30" cy="30" r="20" fill="none" stroke={INK_SUMI.poisonInk} strokeWidth="1.6" strokeDasharray="8 5" />
              <circle cx="30" cy="30" r="7" fill={INK_SUMI.deep} stroke={INK_SUMI.cinnabar} strokeWidth="1.8" />
              {[0, 120, 240].map((deg) => (
                <g key={deg} transform={`rotate(${deg} 30 30)`}>
                  <circle cx="30" cy="14" r="5" fill={INK_SUMI.deep} stroke={INK_SUMI.parchmentCore} strokeWidth="1.0" />
                  <path d="M26 14 Q28 21 33 22" fill="none" stroke={INK_SUMI.deep} strokeWidth="2.6" strokeLinecap="round" />
                </g>
              ))}
            </g>
          </svg>
        </div>
      </div>
    </>
  );
};

/* ===== Skill FX 31: Ngũ Hành Phong Ấn (five_element_seal) ===== */
const ELEMENT_GLYPHS = [
  { gx: 0, gy: -44, color: INK_SUMI.cinnabar }, // Hỏa
  { gx: 42, gy: -14, color: INK_SUMI.celadon }, // Thủy
  { gx: 26, gy: 36, color: INK_SUMI.ochre }, // Thổ
  { gx: -26, gy: 36, color: INK_SUMI.lightningWash }, // Lôi
  { gx: -42, gy: -14, color: INK_SUMI.windJade }, // Phong
];

const FiveElementSealEffect: React.FC<{
  casterSide: 'player' | 'enemy';
  enemyKind: 'human' | 'beast';
  speedScale: number;
  compact?: boolean;
}> = ({ casterSide, enemyKind, speedScale, compact = false }) => {
  const uid = React.useId().replace(/:/g, '');
  const dur = `${SKILL_EFFECT_META.five_element_seal.durationMs * speedScale}ms`;
  const targetIsEnemy = casterSide === 'player';
  const isBeast = targetIsEnemy && enemyKind === 'beast';
  const targetX = targetIsEnemy ? '75%' : '25%';
  const targetY = isBeast ? (compact ? 94 : 114) : compact ? 56 : 64;
  const lockSize = (compact ? 70 : 80) * (isBeast ? 1.28 : 1);
  const inkId = `fesInk-${uid}`;

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-visible z-[22]">
      <svg width="0" height="0" className="absolute">
        <defs>
          <InkBrushFilterDef id={inkId} scale={2.0} baseFrequency={0.075} />
        </defs>
      </svg>

      {/* 5 converging mineral-pigment elemental ink orbs */}
      {ELEMENT_GLYPHS.map((g, idx) => (
        <svg
          key={idx}
          viewBox="0 0 16 16"
          className="anim-fb-piece absolute overflow-visible"
          style={
            {
              left: targetX,
              bottom: targetY,
              width: 14,
              height: 14,
              marginLeft: -7,
              marginBottom: -7,
              '--gx': `${g.gx * (isBeast ? 1.25 : 1)}px`,
              '--gy': `${g.gy * (isBeast ? 1.2 : 1)}px`,
              animationName: 'fes-glyph',
              animationDuration: dur,
              animationTimingFunction: 'cubic-bezier(0.28, 0.04, 0.72, 1)',
              animationFillMode: 'both',
            } as React.CSSProperties
          }
        >
          <circle cx="8" cy="8" r="6" fill={g.color} stroke={INK_SUMI.deep} strokeWidth="2.0" />
          <circle cx="6.2" cy="6.2" r="1.6" fill={INK_SUMI.parchmentCore} opacity="0.82" />
        </svg>
      ))}

      {/* Locking ancient ink-gold pentagram seal */}
      <div
        className="anim-fb-piece absolute"
        style={{
          left: targetX,
          bottom: targetY,
          width: lockSize,
          height: lockSize,
          marginLeft: -lockSize / 2,
          marginBottom: -lockSize / 2,
          animationName: 'fes-lock',
          animationDuration: dur,
          animationTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
          animationFillMode: 'both',
        }}
      >
        <svg viewBox="0 0 80 80" className="w-full h-full overflow-visible">
          <g filter={`url(#${inkId})`}>
            <circle cx="40" cy="40" r="32" fill={INK_SUMI.parchmentCore} fillOpacity="0.68" stroke={INK_SUMI.deep} strokeWidth="3.2" />
            <circle cx="40" cy="40" r="28" fill="none" stroke={INK_SUMI.bronze} strokeWidth="1.4" strokeDasharray="6 4" />
            <polygon
              points="40,12 56,64 14,30 66,30 24,64"
              fill="none"
              stroke={INK_SUMI.deep}
              strokeWidth="2.0"
              strokeLinejoin="round"
            />
            <text
              x="40"
              y="46"
              textAnchor="middle"
              fill={INK_SUMI.cinnabar}
              stroke={INK_SUMI.deep}
              strokeWidth="0.4"
              fontSize="18"
              fontWeight="800"
              fontFamily="Georgia, serif"
            >
              封
            </text>
          </g>
        </svg>
      </div>
    </div>
  );
};

/* ===== Skill FX 32: Thi Quỷ Phong Tận (dead_demon_seal) ===== */
const DeadDemonSealEffect: React.FC<{
  casterSide: 'player' | 'enemy';
  enemyKind: 'human' | 'beast';
  speedScale: number;
  compact?: boolean;
}> = ({ casterSide, enemyKind, speedScale, compact = false }) => {
  const uid = React.useId().replace(/:/g, '');
  const targetIsEnemy = casterSide === 'player';
  const casterIsBeast = !targetIsEnemy && enemyKind === 'beast';
  const targetIsBeast = targetIsEnemy && enemyKind === 'beast';
  const casterX = targetIsEnemy ? '25%' : '75%';
  const targetX = targetIsEnemy ? '75%' : '25%';
  const targetY = targetIsBeast ? (compact ? 94 : 114) : compact ? 56 : 64;

  // Towering horned demon reaper visibly larger than before, gripping a long thrusting sword
  const ghostW = (compact ? 142 : 176) * (casterIsBeast ? 1.2 : 1);
  const ghostH = (compact ? 174 : 214) * (casterIsBeast ? 1.16 : 1);
  const bandW = (compact ? 84 : 98) * (targetIsBeast ? 1.32 : 1);
  const startOffsetX = targetIsEnemy ? (compact ? -32 : -40) : compact ? 32 : 40;

  // Align reaper's thrusting sword line directly through the target's chest height
  const ghostBottom = Math.max(0, targetY - Math.round(ghostH * 0.48));

  const stageRef = React.useRef<HTMLDivElement>(null);
  const stageSize = useStageSize(stageRef);
  const motion = (() => {
    if (!stageSize) {
      return {
        enemyDx: targetIsEnemy ? 160 : -160,
        exitDx: targetIsEnemy ? 340 : -340,
        dy: 0,
      };
    }
    const width = stageSize.width;
    const startXPx = (parseFloat(casterX) / 100) * width + startOffsetX;
    const targetXPx = (parseFloat(targetX) / 100) * width;
    // Fly completely through the target and off the far edge of the screen
    const exitXPx = targetIsEnemy ? width + ghostW * 1.15 : -ghostW * 1.15;
    return {
      enemyDx: targetXPx - startXPx,
      exitDx: exitXPx - startXPx,
      dy: targetIsBeast ? -10 : 0,
    };
  })();

  const dur = `${SKILL_EFFECT_META.dead_demon_seal.durationMs * speedScale}ms`;
  const inkId = `ddsInk-${uid}`;

  return (
    <div ref={stageRef} aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-visible">
      <svg aria-hidden="true" width="0" height="0" className="absolute pointer-events-none">
        <defs>
          <InkBrushFilterDef id={inkId} scale={2.8} baseFrequency={0.065} />
        </defs>
      </svg>

      {/* Giant horned reaper behind caster (z-[14]: behind player z-20, pierces across enemy z-10) */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-visible z-[14]">
        <div
          className="anim-fb-piece absolute"
          style={
            {
              left: `calc(${casterX} + ${startOffsetX}px)`,
              bottom: ghostBottom,
              width: ghostW,
              height: ghostH,
              marginLeft: -ghostW / 2,
              '--dds-enemy-dx': `${motion.enemyDx}px`,
              '--dds-exit-dx': `${motion.exitDx}px`,
              '--dds-dy': `${motion.dy}px`,
              animationName: 'dds-reaper-dash',
              animationDuration: dur,
              animationTimingFunction: 'cubic-bezier(0.24, 0.06, 0.42, 1)',
              animationFillMode: 'both',
            } as React.CSSProperties
          }
        >
          <svg
            viewBox="0 0 210 200"
            className="w-full h-full overflow-visible"
            style={!targetIsEnemy ? { transform: 'scaleX(-1)' } : undefined}
          >
            <defs>
              <linearGradient id={`ddsG-${uid}`} x1="50%" y1="0%" x2="50%" y2="100%">
                <stop offset="0%" stopColor={INK_SUMI.lightningWash} stopOpacity="0.92" />
                <stop offset="52%" stopColor={INK_SUMI.reaperInk} stopOpacity="0.88" />
                <stop offset="100%" stopColor={INK_SUMI.deep} stopOpacity="0" />
              </linearGradient>
              <linearGradient id={`ddsTrail-${uid}`} x1="0%" y1="50%" x2="100%" y2="50%">
                <stop offset="0%" stopColor={INK_SUMI.reaperInk} stopOpacity="0" />
                <stop offset="55%" stopColor={INK_SUMI.reaperInk} stopOpacity="0.6" />
                <stop offset="100%" stopColor={INK_SUMI.cinnabar} stopOpacity="0.85" />
              </linearGradient>
              <linearGradient id={`ddsBlade-${uid}`} x1="0%" y1="50%" x2="100%" y2="50%">
                <stop offset="0%" stopColor={INK_SUMI.reaperInk} stopOpacity="0.88" />
                <stop offset="32%" stopColor={INK_SUMI.parchmentCore} stopOpacity="0.98" />
                <stop offset="100%" stopColor={INK_SUMI.parchmentCore} stopOpacity="1" />
              </linearGradient>
            </defs>

            {/* Horizontal speed streaks trailing behind during the thrust lunge */}
            <g
              className="anim-fb-piece"
              style={{
                animationName: 'dds-dash-streaks',
                animationDuration: dur,
                animationTimingFunction: 'ease-out',
                animationFillMode: 'both',
              }}
            >
              <path d="M-36 74 L58 74" stroke={`url(#ddsTrail-${uid})`} strokeWidth="3.6" strokeLinecap="round" />
              <path d="M-54 102 L106 102" stroke={`url(#ddsTrail-${uid})`} strokeWidth="4.4" strokeLinecap="round" />
              <path d="M-28 134 L62 134" stroke={`url(#ddsTrail-${uid})`} strokeWidth="3.0" strokeLinecap="round" />
              <path d="M-12 52 L48 52" stroke={INK_SUMI.parchmentCore} strokeWidth="1.6" strokeLinecap="round" opacity="0.65" />
            </g>

            {/* Body & cloak leaning forward in thrust lunge */}
            <g
              filter={`url(#${inkId})`}
              className="anim-fb-piece"
              style={{
                transformOrigin: '62px 118px',
                animationName: 'dds-reaper-lean',
                animationDuration: dur,
                animationTimingFunction: 'cubic-bezier(0.22, 0.85, 0.3, 1)',
                animationFillMode: 'both',
              }}
            >
              {/* Back fluttering tattered cloak tail */}
              <path
                d="M42 74 C22 92, 6 122, -4 166 C18 158, 30 156, 38 176 C44 152, 54 148, 62 178 C68 148, 78 144, 88 168 C94 134, 96 98, 86 68 Z"
                fill={`url(#ddsG-${uid})`}
                stroke={INK_SUMI.deep}
                strokeWidth="3.0"
                strokeLinejoin="round"
              />
              {/* Broad shoulder mantle */}
              <path
                d="M40 62 C52 46, 84 46, 98 66 L102 96 L42 98 Z"
                fill={INK_SUMI.reaperInk}
                fillOpacity="0.9"
                stroke={INK_SUMI.deep}
                strokeWidth="2.8"
                strokeLinejoin="round"
              />
              {/* Head, fierce tall curved oni horns, glowing eyes & jagged grin */}
              <path
                d="M54 32 L38 10 L50 24 L62 18 L72 6 L72 28 C82 32, 88 44, 86 58 C84 70, 74 78, 62 78 C49 78, 40 68, 40 54 C40 42, 46 34, 54 32 Z"
                fill={INK_SUMI.lightningWash}
                stroke={INK_SUMI.deep}
                strokeWidth="2.8"
                strokeLinejoin="round"
              />
              {/* Tall menacing horn accents */}
              <path d="M52 28 L39 10" stroke={INK_SUMI.cinnabarDeep} strokeWidth="2.0" strokeLinecap="round" opacity="0.85" />
              <path d="M70 26 L72 7" stroke={INK_SUMI.cinnabarDeep} strokeWidth="2.0" strokeLinecap="round" opacity="0.85" />
              {/* Glowing pale eyes */}
              <ellipse cx="56" cy="49" rx="4.2" ry="3.2" fill={INK_SUMI.parchmentCore} stroke={INK_SUMI.deep} strokeWidth="1.2" />
              <ellipse cx="73" cy="49" rx="4.2" ry="3.2" fill={INK_SUMI.parchmentCore} stroke={INK_SUMI.deep} strokeWidth="1.2" />
              {/* Grim crimson jaw */}
              <path d="M51 62 Q64 70 78 60" fill="none" stroke={INK_SUMI.cinnabar} strokeWidth="2.2" strokeLinecap="round" />
              <path d="M57 65 L59 69 M65 66 L66 70 M72 64 L74 68" stroke={INK_SUMI.parchmentCore} strokeWidth="1.4" strokeLinecap="round" />

              {/* Forward spectral arm + clawed hand gripping the hilt in a horizontal thrust */}
              <g
                className="anim-fb-piece"
                style={{
                  transformOrigin: '80px 84px',
                  animationName: 'dds-sword-thrust',
                  animationDuration: dur,
                  animationTimingFunction: 'cubic-bezier(0.18, 0.9, 0.25, 1)',
                  animationFillMode: 'both',
                }}
              >
                {/* Flowing ink sleeve */}
                <path
                  d="M72 78 L108 82 L106 112 L74 102 Z"
                  fill={INK_SUMI.reaperInk}
                  fillOpacity="0.92"
                  stroke={INK_SUMI.deep}
                  strokeWidth="2.6"
                  strokeLinejoin="round"
                />
                {/* Clawed wrist & gripping hand */}
                <path
                  d="M100 94 L116 92 L119 104 L100 106 Z"
                  fill={INK_SUMI.lightningWash}
                  stroke={INK_SUMI.deep}
                  strokeWidth="2.2"
                  strokeLinejoin="round"
                />
                {/* Spirit sword hilt, tsuba & long thrusting blade aimed dead ahead */}
                <rect x="94" y="96" width="22" height="7" rx="1.8" fill={INK_SUMI.cinnabarDeep} stroke={INK_SUMI.deep} strokeWidth="1.6" />
                <line x1="118" y1="84" x2="118" y2="115" stroke={INK_SUMI.goldWash} strokeWidth="3.6" strokeLinecap="round" />
                <path
                  d="M119 94 L196 96 L216 99.5 L196 103 L119 105 Z"
                  fill={`url(#ddsBlade-${uid})`}
                  stroke={INK_SUMI.deep}
                  strokeWidth="2.6"
                  strokeLinejoin="round"
                />
                <line x1="122" y1="99.5" x2="205" y2="99.5" stroke={INK_SUMI.cinnabar} strokeWidth="1.8" strokeLinecap="round" opacity="0.92" />
                <line x1="124" y1="96.5" x2="188" y2="97.5" stroke={INK_SUMI.parchmentCore} strokeWidth="1.4" strokeLinecap="round" />
              </g>
            </g>
          </svg>
        </div>
      </div>

      {/* Pierce flash & binding dark-purple talisman band clamped onto target chest when reaper dashes through */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-visible z-[22]">
        <div
          className="anim-fb-piece absolute"
          style={{
            left: targetX,
            bottom: targetY,
            width: bandW,
            height: 24,
            marginLeft: -bandW / 2,
            marginBottom: -12,
            animationName: 'dds-band',
            animationDuration: dur,
            animationTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
            animationFillMode: 'both',
          }}
        >
          <svg viewBox="0 0 92 24" className="w-full h-full overflow-visible">
            <g filter={`url(#${inkId})`}>
              <rect x="4" y="6" width="84" height="12" rx="1.5" fill={INK_SUMI.reaperInk} fillOpacity="0.88" stroke={INK_SUMI.deep} strokeWidth="2.2" />
              <line x1="12" y1="12" x2="80" y2="12" stroke={INK_SUMI.clayPaper} strokeWidth="1.4" strokeDasharray="6 4" />
              <polygon points="46,2 55,12 46,22 37,12" fill={INK_SUMI.cinnabar} stroke={INK_SUMI.deep} strokeWidth="1.8" strokeLinejoin="round" />
            </g>
          </svg>
        </div>
      </div>
    </div>
  );
};

/* ===== Skill FX 33: Ám Sát (assasinate) ===== */
const AssasinateEffect: React.FC<{
  casterSide: 'player' | 'enemy';
  enemyKind: 'human' | 'beast';
  speedScale: number;
  compact?: boolean;
}> = ({ casterSide, enemyKind, speedScale, compact = false }) => {
  const uid = React.useId().replace(/:/g, '');
  // Exact center-to-center coordinates so blood droplets travel strictly into the caster's body
  const playerIsCaster = casterSide === 'player';
  const startX = playerIsCaster ? '75%' : '25%';
  const endX = playerIsCaster ? '25%' : '75%';
  const isBeastEnemy = enemyKind === 'beast';
  const playerY = compact ? 39 : 45;
  const enemyY = isBeastEnemy ? (compact ? 66 : 80) : compact ? 39 : 45;
  const startY = playerIsCaster ? enemyY : playerY;
  const endY = playerIsCaster ? playerY : enemyY;

  const stageRef = React.useRef<HTMLDivElement>(null);
  const stageSize = useStageSize(stageRef);
  const measuredDelta = stageSize
    ? {
        dx: ((parseFloat(endX) - parseFloat(startX)) / 100) * stageSize.width,
        dy: startY - endY,
      }
    : {
        dx: playerIsCaster ? -(compact ? 160 : 220) : compact ? 160 : 220,
        dy: playerY - enemyY,
      };

  const dur = `${SKILL_EFFECT_META.assasinate.durationMs * speedScale}ms`;
  const slashSize = (compact ? 66 : 76) * (playerIsCaster && isBeastEnemy ? 1.28 : 1);
  const inkId = `asInk-${uid}`;

  return (
    <div ref={stageRef} aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-visible z-[22]">
      <svg width="0" height="0" className="absolute">
        <defs>
          <InkBrushFilterDef id={inkId} scale={2.4} baseFrequency={0.08} />
        </defs>
      </svg>

      {/* Dry-brush cinnabar & deep ink cross slash on enemy */}
      <div
        className="anim-fb-piece absolute"
        style={{
          left: startX,
          bottom: startY,
          width: slashSize,
          height: slashSize,
          marginLeft: -slashSize / 2,
          marginBottom: -slashSize / 2,
          animationName: 'as-slash',
          animationDuration: dur,
          animationTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
          animationFillMode: 'both',
        }}
      >
        <svg viewBox="0 0 80 80" className="w-full h-full overflow-visible">
          <g filter={`url(#${inkId})`}>
            <path d="M10 70 Q40 42 72 8 Q44 48 10 70 Z" fill={INK_SUMI.cinnabar} stroke={INK_SUMI.deep} strokeWidth="2.0" strokeLinejoin="round" />
            <path d="M14 14 Q42 38 68 66 Q38 44 14 14 Z" fill={INK_SUMI.deep} stroke={INK_SUMI.cinnabar} strokeWidth="1.4" strokeLinejoin="round" />
          </g>
        </svg>
      </div>

      {/* Twin straight ink-outlined crimson blood siphon orbs */}
      {[
        { oy: 8, delay: 0 },
        { oy: -8, delay: 65 },
      ].map((orb, idx) => (
        <svg
          key={idx}
          viewBox="0 0 14 14"
          className="anim-fb-piece absolute overflow-visible"
          style={
            {
              left: startX,
              bottom: `${startY + orb.oy}px`,
              width: 13,
              height: 13,
              marginLeft: -6.5,
              marginBottom: -6.5,
              '--as-dx': `${measuredDelta.dx}px`,
              '--as-dy': `${measuredDelta.dy - orb.oy}px`,
              animationName: 'as-siphon',
              animationDuration: dur,
              animationDelay: `${orb.delay * speedScale}ms`,
              animationTimingFunction: 'cubic-bezier(0.24, 0.04, 0.78, 1)',
              animationFillMode: 'both',
            } as React.CSSProperties
          }
        >
          <circle cx="7" cy="7" r="5.2" fill={INK_SUMI.cinnabar} stroke={INK_SUMI.deep} strokeWidth="1.8" />
          <circle cx="5.4" cy="5.4" r="1.4" fill={INK_SUMI.parchmentCore} opacity="0.85" />
        </svg>
      ))}

      {/* Brushed cinnabar Enso absorb ring at caster center */}
      <div
        className="anim-fb-piece absolute"
        style={{
          left: endX,
          bottom: endY,
          width: 52,
          height: 52,
          marginLeft: -26,
          marginBottom: -26,
          animationName: 'as-absorb',
          animationDuration: dur,
          animationTimingFunction: 'ease-out',
          animationFillMode: 'both',
        }}
      >
        <svg viewBox="0 0 56 56" className="w-full h-full overflow-visible">
          <g filter={`url(#${inkId})`}>
            <circle cx="28" cy="28" r="22" fill={INK_SUMI.cinnabar} fillOpacity="0.24" stroke={INK_SUMI.deep} strokeWidth="3.2" strokeDasharray="36 8 24 8" strokeLinecap="round" />
            <circle cx="28" cy="28" r="22" fill="none" stroke={INK_SUMI.cinnabar} strokeWidth="1.4" strokeDasharray="32 12 20 12" strokeLinecap="round" />
          </g>
        </svg>
      </div>
    </div>
  );
};

/* ===== Skill FX 34: Thế Thân Thuật (substitution) ===== */
const SubstitutionEffect: React.FC<{
  casterSide: 'player' | 'enemy';
  enemyKind: 'human' | 'beast';
  speedScale: number;
  compact?: boolean;
}> = ({ casterSide, enemyKind, speedScale, compact = false }) => {
  const uid = React.useId().replace(/:/g, '');
  const dur = `${SKILL_EFFECT_META.substitution.durationMs * speedScale}ms`;
  const isPlayerCaster = casterSide === 'player';
  const isBeast = !isPlayerCaster && enemyKind === 'beast';
  const centerX = isPlayerCaster ? '25%' : '75%';
  const logY = isBeast ? (compact ? 64 : 80) : compact ? 40 : 48;
  const puffSize = (compact ? 78 : 90) * (isBeast ? 1.3 : 1);
  const inkId = `subInk-${uid}`;

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-visible z-[22]">
      <svg width="0" height="0" className="absolute">
        <defs>
          <InkBrushFilterDef id={inkId} scale={2.4} baseFrequency={0.075} />
        </defs>
      </svg>

      {/* Sumi-e ink smoke poof cloud */}
      <div
        className="anim-fb-piece absolute"
        style={{
          left: centerX,
          bottom: logY,
          width: puffSize,
          height: puffSize * 0.72,
          marginLeft: -puffSize / 2,
          marginBottom: -(puffSize * 0.72) / 2,
          animationName: 'sub-poof',
          animationDuration: dur,
          animationTimingFunction: 'ease-out',
          animationFillMode: 'both',
        }}
      >
        <svg viewBox="0 0 96 70" className="w-full h-full overflow-visible">
          <g filter={`url(#${inkId})`}>
            <circle cx="28" cy="40" r="20" fill={INK_SUMI.ironLight} fillOpacity="0.68" stroke={INK_SUMI.deep} strokeWidth="2.0" />
            <circle cx="52" cy="30" r="22" fill={INK_SUMI.clayPaper} fillOpacity="0.82" stroke={INK_SUMI.deep} strokeWidth="2.0" />
            <circle cx="70" cy="42" r="18" fill={INK_SUMI.ironGray} fillOpacity="0.56" stroke={INK_SUMI.deep} strokeWidth="1.8" />
          </g>
        </svg>
      </div>

      {/* Hand-inked wooden substitution log */}
      <div
        className="anim-fb-piece absolute"
        style={{
          left: centerX,
          bottom: logY,
          width: compact ? 48 : 56,
          height: compact ? 40 : 46,
          marginLeft: -(compact ? 24 : 28),
          marginBottom: -(compact ? 20 : 23),
          animationName: 'sub-log',
          animationDuration: dur,
          animationTimingFunction: 'cubic-bezier(0.2, 0.9, 0.25, 1)',
          animationFillMode: 'both',
        }}
      >
        <svg viewBox="0 0 60 48" className="w-full h-full overflow-visible">
          <g filter={`url(#${inkId})`}>
            <path d="M12 14 L46 10 L50 32 L14 38 Z" fill={INK_SUMI.woodBark} stroke={INK_SUMI.deep} strokeWidth="2.4" strokeLinejoin="round" />
            <ellipse cx="13" cy="26" rx="6" ry="12" fill={INK_SUMI.woodRing} stroke={INK_SUMI.deep} strokeWidth="2.0" />
            <ellipse cx="13" cy="26" rx="2.5" ry="5" fill="none" stroke={INK_SUMI.woodBark} strokeWidth="1.3" />
            <line x1="22" y1="19" x2="40" y2="17" stroke={INK_SUMI.deep} strokeWidth="1.6" strokeLinecap="round" opacity="0.68" />
            <line x1="24" y1="29" x2="42" y2="27" stroke={INK_SUMI.deep} strokeWidth="1.6" strokeLinecap="round" opacity="0.68" />
          </g>
        </svg>
      </div>

      {/* Pair of drifting bamboo-jade ink leaves */}
      {[
        { ox: -16, lx: -20, delay: 0 },
        { ox: 14, lx: 22, delay: 75 },
      ].map((lf, idx) => (
        <svg
          key={idx}
          viewBox="0 0 18 12"
          className="anim-fb-piece absolute overflow-visible"
          style={
            {
              left: `calc(${centerX} + ${lf.ox}px)`,
              bottom: logY + 14,
              width: 15,
              height: 11,
              '--sl-x': `${lf.lx}px`,
              animationName: 'sub-leaf',
              animationDuration: dur,
              animationDelay: `${lf.delay * speedScale}ms`,
              animationTimingFunction: 'ease-out',
              animationFillMode: 'both',
            } as React.CSSProperties
          }
        >
          <path d="M1 6 Q9 -1 17 6 Q9 13 1 6 Z" fill={INK_SUMI.windMist} stroke={INK_SUMI.deep} strokeWidth="1.4" strokeLinejoin="round" />
        </svg>
      ))}
    </div>
  );
};

/* ===== Skill FX 35: Mị Hoặc Thuật (sexy_technique) ===== */
const CHARM_PETALS = [
  { sx: -34, sy: -22, delay: 0 },
  { sx: 34, sy: -18, delay: 55 },
  { sx: -22, sy: 18, delay: 95 },
  { sx: 26, sy: 16, delay: 35 },
];

const SexyTechniqueEffect: React.FC<{
  casterSide: 'player' | 'enemy';
  enemyKind: 'human' | 'beast';
  speedScale: number;
  compact?: boolean;
}> = ({ casterSide, enemyKind, speedScale, compact = false }) => {
  const uid = React.useId().replace(/:/g, '');
  const isPlayerCast = casterSide === 'player';
  const geom = getFireballGeometry(casterSide, enemyKind, compact);
  const targetIsEnemy = casterSide === 'player';
  const isBeast = enemyKind === 'beast';
  const playerChestY = compact ? 54 : 62;
  const enemyChestY = isBeast ? (compact ? 66 : 78) : playerChestY;
  const startXCss = isPlayerCast ? '28%' : '72%';
  const endXCss = isPlayerCast ? '75%' : '25%';
  const startYVal = isPlayerCast ? playerChestY : enemyChestY;
  const targetYVal = isPlayerCast ? enemyChestY : playerChestY;
  const startYCss = `${startYVal}px`;
  const stageRef = React.useRef<HTMLDivElement>(null);
  const stageSize = useStageSize(stageRef);
  const measuredDelta = stageSize
    ? {
        dx: ((parseFloat(endXCss) - parseFloat(startXCss)) / 100) * stageSize.width,
        dy: startYVal - targetYVal,
      }
    : {
        dx: geom.dxPx,
        dy: -(targetYVal - startYVal),
      };

  const dur = `${SKILL_EFFECT_META.sexy_technique.durationMs * speedScale}ms`;
  const targetX = targetIsEnemy ? '75%' : '25%';
  const inkId = `sxInk-${uid}`;

  return (
    <div ref={stageRef} aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-visible z-[22]">
      <svg width="0" height="0" className="absolute">
        <defs>
          <InkBrushFilterDef id={inkId} scale={1.9} baseFrequency={0.075} />
        </defs>
      </svg>

      {/* Painted mineral-rose heart charm flying straight & swelling toward target */}
      <div
        className="anim-fb-piece absolute"
        style={
          {
            left: startXCss,
            bottom: startYCss,
            width: 46,
            height: 46,
            marginLeft: -23,
            marginBottom: -23,
            '--sx-dx': `${measuredDelta.dx}px`,
            '--sx-dy': `${measuredDelta.dy}px`,
            animationName: 'sx-heart',
            animationDuration: dur,
            animationTimingFunction: 'linear',
            animationFillMode: 'both',
          } as React.CSSProperties
        }
      >
        <svg viewBox="0 0 48 48" className="w-full h-full overflow-visible">
          <g filter={`url(#${inkId})`}>
            <path
              d="M24 40 C15 32, 7 25, 7 17 C7 11, 12 7, 17 7 C20 7, 22.5 9, 24 12 C25.5 9, 28 7, 31 7 C36 7, 41 11, 41 17 C41 25, 33 32, 24 40 Z"
              fill={INK_SUMI.sakura}
              stroke={INK_SUMI.deep}
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            <path d="M13 15 C14 12, 16 11, 18 12" fill="none" stroke={INK_SUMI.sakuraLight} strokeWidth="2.0" strokeLinecap="round" />
          </g>
        </svg>
      </div>

      {/* Drifting ink-outlined peach blossom petals blooming on target */}
      {CHARM_PETALS.map((p, idx) => (
        <svg
          key={idx}
          viewBox="0 0 18 14"
          className="anim-fb-piece absolute overflow-visible"
          style={
            {
              left: targetX,
              bottom: targetYVal,
              width: 15,
              height: 12,
              marginLeft: -7.5,
              marginBottom: -6,
              '--sx': `${p.sx * (isBeast ? 1.25 : 1)}px`,
              '--sy': `${p.sy * (isBeast ? 1.15 : 1)}px`,
              animationName: 'sx-petal',
              animationDuration: dur,
              animationDelay: `${p.delay * speedScale}ms`,
              animationTimingFunction: 'ease-out',
              animationFillMode: 'both',
            } as React.CSSProperties
          }
        >
          <path d="M2 7 C5 1, 13 1, 16 7 C13 13, 5 13, 2 7 Z" fill={INK_SUMI.sakuraLight} stroke={INK_SUMI.deep} strokeWidth="1.35" strokeLinejoin="round" />
        </svg>
      ))}
    </div>
  );
};

/* ===== Skill FX 36: Tử Vong Huyễn Cảnh (death_mirage) ===== */
const DeathMirageEffect: React.FC<{
  casterSide: 'player' | 'enemy';
  enemyKind: 'human' | 'beast';
  speedScale: number;
  compact?: boolean;
}> = ({ casterSide, enemyKind, speedScale, compact = false }) => {
  const uid = React.useId().replace(/:/g, '');
  const dur = `${SKILL_EFFECT_META.death_mirage.durationMs * speedScale}ms`;
  const targetIsEnemy = casterSide === 'player';
  const isBeast = targetIsEnemy && enemyKind === 'beast';
  const targetX = targetIsEnemy ? '75%' : '25%';
  const eyeY = isBeast ? (compact ? 110 : 132) : compact ? 68 : 80;
  const eyeSize = (compact ? 180 : 208) * (isBeast ? 1.25 : 1);
  const inkId = `dmInk-${uid}`;

  return (
    <>
      <svg aria-hidden="true" width="0" height="0" className="absolute pointer-events-none">
        <defs>
          <InkBrushFilterDef id={inkId} scale={2.4} baseFrequency={0.075} />
        </defs>
      </svg>

      {/* Monumental spinning sumi-e crimson mirage eye behind target (2x scale) */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-visible z-[9]">
        <div
          className="anim-fb-piece absolute"
          style={{
            left: targetX,
            bottom: eyeY,
            width: eyeSize,
            height: eyeSize,
            marginLeft: -eyeSize / 2,
            marginBottom: -eyeSize / 2,
            animationName: 'dm-eye',
            animationDuration: dur,
            animationTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
            animationFillMode: 'both',
          }}
        >
          <svg viewBox="0 0 100 100" className="w-full h-full overflow-visible">
            <g filter={`url(#${inkId})`}>
              <circle cx="50" cy="50" r="42" fill={INK_SUMI.reaperInk} fillOpacity="0.62" stroke={INK_SUMI.deep} strokeWidth="4.0" />
              <circle cx="50" cy="50" r="40" fill="none" stroke={INK_SUMI.cinnabar} strokeWidth="2.2" strokeDasharray="46 8 34 6" />
              <circle cx="50" cy="50" r="24" fill="none" stroke={INK_SUMI.lightningWash} strokeWidth="1.9" strokeDasharray="8 6" />
              <circle cx="50" cy="50" r="9" fill={INK_SUMI.deep} stroke={INK_SUMI.parchmentCore} strokeWidth="1.4" />
              {[0, 120, 240].map((deg) => (
                <circle
                  key={deg}
                  cx="50"
                  cy="26"
                  r="5.5"
                  fill={INK_SUMI.deep}
                  stroke={INK_SUMI.cinnabar}
                  strokeWidth="1.8"
                  transform={`rotate(${deg} 50 50)`}
                />
              ))}
            </g>
          </svg>
        </div>
      </div>

      {/* Draining HP (cinnabar) & Chakra (lightningWash/celadon) ink droplets */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-visible z-[22]">
        {[
          { ox: -18, color: INK_SUMI.cinnabar, delay: 0 },
          { ox: 0, color: INK_SUMI.lightningWash, delay: 65 },
          { ox: 18, color: INK_SUMI.celadon, delay: 120 },
        ].map((d, idx) => (
          <svg
            key={idx}
            viewBox="0 0 10 12"
            className="anim-fb-piece absolute overflow-visible"
            style={{
              left: `calc(${targetX} + ${d.ox}px)`,
              bottom: eyeY - 12,
              width: 8,
              height: 10,
              marginLeft: -4,
              animationName: 'dm-drain',
              animationDuration: dur,
              animationDelay: `${d.delay * speedScale}ms`,
              animationTimingFunction: 'ease-in',
              animationFillMode: 'both',
            }}
          >
            <path d="M5 1 C2.5 5, 1.5 7, 1.5 8.5 A3.5 3.5 0 0 0 8.5 8.5 C8.5 7, 7.5 5, 5 1 Z" fill={d.color} stroke={INK_SUMI.deep} strokeWidth="1.3" />
          </svg>
        ))}
      </div>
    </>
  );
};

/* ===== Skill FX 37: Hồi Xuân Chưởng (mystical_palm) ===== */
const MysticalPalmEffect: React.FC<{
  casterSide: 'player' | 'enemy';
  enemyKind: 'human' | 'beast';
  speedScale: number;
  compact?: boolean;
}> = ({ casterSide, enemyKind, speedScale, compact = false }) => {
  const uid = React.useId().replace(/:/g, '');
  const dur = `${SKILL_EFFECT_META.mystical_palm.durationMs * speedScale}ms`;
  const isPlayerCaster = casterSide === 'player';
  const isBeast = !isPlayerCaster && enemyKind === 'beast';
  const centerX = isPlayerCaster ? '25%' : '75%';
  const torsoY = isBeast ? (compact ? 94 : 114) : compact ? 54 : 62;
  const glowSize = (compact ? 68 : 80) * (isBeast ? 1.28 : 1);
  const inkId = `mpInk-${uid}`;

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-visible z-[22]">
      <svg width="0" height="0" className="absolute">
        <defs>
          <InkBrushFilterDef id={inkId} scale={2.1} baseFrequency={0.075} />
        </defs>
      </svg>

      {/* Ancient jade ink-wash pulse aura & broken Enso ring */}
      <div
        className="anim-fb-piece absolute"
        style={{
          left: centerX,
          bottom: torsoY,
          width: glowSize,
          height: glowSize,
          marginLeft: -glowSize / 2,
          marginBottom: -glowSize / 2,
          animationName: 'mp-hand',
          animationDuration: dur,
          animationTimingFunction: 'ease-out',
          animationFillMode: 'both',
        }}
      >
        <svg viewBox="0 0 80 80" className="w-full h-full overflow-visible">
          <defs>
            <radialGradient id={`mpG-${uid}`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={INK_SUMI.parchmentCore} stopOpacity="0.78" />
              <stop offset="48%" stopColor={INK_SUMI.windMist} stopOpacity="0.54" />
              <stop offset="100%" stopColor={INK_SUMI.windJade} stopOpacity="0" />
            </radialGradient>
          </defs>
          <g filter={`url(#${inkId})`}>
            <circle cx="40" cy="40" r="35" fill={`url(#mpG-${uid})`} />
            <circle
              cx="40"
              cy="40"
              r="25"
              fill="none"
              stroke={INK_SUMI.deep}
              strokeWidth="2.8"
              strokeDasharray="48 10 38 8"
              strokeLinecap="round"
            />
            <circle
              cx="40"
              cy="40"
              r="22"
              fill="none"
              stroke={INK_SUMI.windJade}
              strokeWidth="1.9"
              strokeDasharray="34 8 22 6"
              strokeLinecap="round"
            />
          </g>
        </svg>
      </div>

      {/* Rising ink-outlined jade healing crosses */}
      {[
        { ox: -22, oy: -4, delay: 0 },
        { ox: 0, oy: 12, delay: 90 },
        { ox: 22, oy: -2, delay: 150 },
      ].map((c, idx) => (
        <svg
          key={idx}
          viewBox="0 0 18 18"
          className="anim-fb-piece absolute overflow-visible"
          style={{
            left: `calc(${centerX} + ${c.ox}px)`,
            bottom: torsoY + c.oy,
            width: 14,
            height: 14,
            marginLeft: -7,
            animationName: 'mp-plus',
            animationDuration: dur,
            animationDelay: `${c.delay * speedScale}ms`,
            animationTimingFunction: 'ease-out',
            animationFillMode: 'both',
          }}
        >
          <path d="M7 2 H11 V7 H16 V11 H11 V16 H7 V11 H2 V7 H7 Z" fill={INK_SUMI.windMist} stroke={INK_SUMI.deep} strokeWidth="1.45" strokeLinejoin="round" />
        </svg>
      ))}
    </div>
  );
};

/* ===== Skill FX 38: Dự Trị Liệu (pre_healing) ===== */
const PreHealingEffect: React.FC<{
  casterSide: 'player' | 'enemy';
  enemyKind: 'human' | 'beast';
  speedScale: number;
  compact?: boolean;
}> = ({ casterSide, enemyKind, speedScale, compact = false }) => {
  const uid = React.useId().replace(/:/g, '');
  const dur = `${SKILL_EFFECT_META.pre_healing.durationMs * speedScale}ms`;
  const isPlayerCaster = casterSide === 'player';
  const isBeast = !isPlayerCaster && enemyKind === 'beast';
  const centerX = isPlayerCaster ? '25%' : '75%';
  const torsoY = isBeast ? (compact ? 96 : 116) : compact ? 56 : 66;
  const sealW = (compact ? 104 : 122) * (isBeast ? 1.32 : 1);
  const sealH = sealW * 0.34;
  const inkId = `phInk-${uid}`;

  return (
    <>
      <svg aria-hidden="true" width="0" height="0" className="absolute pointer-events-none">
        <defs>
          <InkBrushFilterDef id={inkId} scale={2.0} baseFrequency={0.075} />
        </defs>
      </svg>

      {/* Split-depth jade recovery Enso ring under feet */}
      <SplitDepthRing
        boxStyle={{
          left: centerX,
          bottom: 2,
          width: sealW,
          height: sealH,
          marginLeft: -sealW / 2,
          marginBottom: -sealH / 2,
        }}
        animClassName="w-full h-full flex items-center justify-center"
        animStyle={{ transform: `scaleY(${sealH / sealW})` }}
      >
        <div
          className="anim-fb-piece shrink-0"
          style={{
            width: sealW,
            height: sealW,
            animationName: 'ph-seal',
            animationDuration: dur,
            animationTimingFunction: 'ease-out',
            animationFillMode: 'both',
          }}
        >
          <svg viewBox="0 0 100 100" className="w-full h-full overflow-visible">
            <g filter={`url(#${inkId})`}>
              <circle cx="50" cy="50" r="42" fill={INK_SUMI.windPaper} fillOpacity="0.28" stroke={INK_SUMI.deep} strokeWidth="3.6" strokeDasharray="56 10 40 8" />
              <circle cx="50" cy="50" r="39" fill="none" stroke={INK_SUMI.windJade} strokeWidth="2.4" strokeDasharray="38 8" />
              <circle cx="50" cy="50" r="28" fill="none" stroke={INK_SUMI.windMist} strokeWidth="1.8" strokeDasharray="10 6" />
            </g>
          </svg>
        </div>
      </SplitDepthRing>

      {/* Centered vertical jade-parchment healing talisman bearing 治 */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-visible z-[22]">
        <div
          className="anim-fb-piece absolute"
          style={{
            left: centerX,
            bottom: torsoY,
            width: 30,
            height: 46,
            marginLeft: -15,
            marginBottom: -23,
            animationName: 'ph-charm',
            animationDuration: dur,
            animationTimingFunction: 'ease-out',
            animationFillMode: 'both',
          }}
        >
          <svg viewBox="0 0 32 50" className="w-full h-full overflow-visible">
            <g filter={`url(#${inkId})`}>
              <rect x="3" y="3" width="26" height="44" rx="1.5" fill={INK_SUMI.windPaper} fillOpacity="0.96" stroke={INK_SUMI.deep} strokeWidth="2.3" />
              <rect x="6" y="6" width="20" height="38" rx="1" fill={INK_SUMI.clayPaper} fillOpacity="0.45" stroke={INK_SUMI.windJade} strokeWidth="1.3" />
              <text
                x="16"
                y="32"
                textAnchor="middle"
                fill={INK_SUMI.windJade}
                stroke={INK_SUMI.deep}
                strokeWidth="0.4"
                fontSize="19"
                fontWeight="700"
                fontFamily="Georgia, serif"
              >
                治
              </text>
            </g>
          </svg>
        </div>
      </div>
    </>
  );
};

/* ===== Skill FX 39: Linh Lực Nhận (chakra_blade) ===== */
const CHAKRA_SHARDS = [
  { sx: -34, sy: -20 },
  { sx: -16, sy: -36 },
  { sx: 22, sy: -32 },
  { sx: 38, sy: -10 },
  { sx: 24, sy: 24 },
];

const ChakraBladeEffect: React.FC<{
  casterSide: 'player' | 'enemy';
  enemyKind: 'human' | 'beast';
  speedScale: number;
  compact?: boolean;
}> = ({ casterSide, enemyKind, speedScale, compact = false }) => {
  const uid = React.useId().replace(/:/g, '');
  const dur = `${SKILL_EFFECT_META.chakra_blade.durationMs * speedScale}ms`;
  const targetIsEnemy = casterSide === 'player';
  const isBeast = targetIsEnemy && enemyKind === 'beast';
  const targetX = targetIsEnemy ? '75%' : '25%';
  const targetY = isBeast ? (compact ? 94 : 114) : compact ? 56 : 64;
  const arcSize = (compact ? 78 : 92) * (isBeast ? 1.3 : 1);
  const inkId = `chbInk-${uid}`;

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-visible z-[22]">
      <svg width="0" height="0" className="absolute">
        <defs>
          <InkBrushFilterDef id={inkId} scale={2.2} baseFrequency={0.08} />
        </defs>
      </svg>

      {/* Dry-brush cyan-indigo ink scalpel crescent */}
      <div
        className="anim-fb-piece absolute"
        style={{
          left: targetX,
          bottom: targetY,
          width: arcSize,
          height: arcSize,
          marginLeft: -arcSize / 2,
          marginBottom: -arcSize / 2,
          animationName: 'chb-arc',
          animationDuration: dur,
          animationTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
          animationFillMode: 'both',
        }}
      >
        <svg
          viewBox="0 0 90 90"
          className="w-full h-full overflow-visible"
          style={!targetIsEnemy ? { transform: 'scaleX(-1)' } : undefined}
        >
          <g filter={`url(#${inkId})`}>
            <path d="M10 74 Q42 36 80 12 Q52 50 10 74 Z" fill={INK_SUMI.mistBlue} fillOpacity="0.88" stroke={INK_SUMI.deep} strokeWidth="2.5" strokeLinejoin="round" />
            <path d="M16 68 Q45 38 76 16" fill="none" stroke={INK_SUMI.indigo} strokeWidth="2.4" strokeLinecap="round" />
            <path d="M22 62 Q48 39 72 22" fill="none" stroke={INK_SUMI.icePaper} strokeWidth="2.0" strokeLinecap="round" />
          </g>
        </svg>
      </div>

      {/* Shattering ink-outlined diamond chakra shards */}
      {CHAKRA_SHARDS.map((s, idx) => (
        <svg
          key={idx}
          viewBox="0 0 12 12"
          className="anim-fb-piece absolute overflow-visible"
          style={
            {
              left: targetX,
              bottom: targetY,
              width: 10,
              height: 10,
              marginLeft: -5,
              marginBottom: -5,
              '--sx': `${s.sx * (isBeast ? 1.25 : 1)}px`,
              '--sy': `${s.sy * (isBeast ? 1.2 : 1)}px`,
              animationName: 'chb-shard',
              animationDuration: dur,
              animationTimingFunction: 'cubic-bezier(0.16, 0.85, 0.25, 1)',
              animationFillMode: 'both',
            } as React.CSSProperties
          }
        >
          <polygon points="6,1 11,6 6,11 1,6" fill={idx % 2 === 0 ? INK_SUMI.mistBlue : INK_SUMI.celadon} stroke={INK_SUMI.deep} strokeWidth="1.4" strokeLinejoin="round" />
        </svg>
      ))}
    </div>
  );
};

/* ===== Skill FX 40: Tạo Hóa Hồi Sinh (creation_rebirth) ===== */
const CreationRebirthEffect: React.FC<{
  casterSide: 'player' | 'enemy';
  enemyKind: 'human' | 'beast';
  speedScale: number;
  compact?: boolean;
}> = ({ casterSide, enemyKind, speedScale, compact = false }) => {
  const uid = React.useId().replace(/:/g, '');
  const dur = `${SKILL_EFFECT_META.creation_rebirth.durationMs * speedScale}ms`;
  const isPlayerCaster = casterSide === 'player';
  const isBeast = !isPlayerCaster && enemyKind === 'beast';
  const centerX = isPlayerCaster ? '25%' : '75%';
  const torsoY = isBeast ? (compact ? 94 : 114) : compact ? 54 : 62;
  const wingW = (compact ? 120 : 140) * (isBeast ? 1.38 : 1);
  const inkId = `crInk-${uid}`;

  return (
    <>
      <svg aria-hidden="true" width="0" height="0" className="absolute pointer-events-none">
        <defs>
          <InkBrushFilterDef id={inkId} scale={2.1} baseFrequency={0.075} />
        </defs>
      </svg>

      {/* Painted lotus wings unfolding behind caster */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-visible z-[9]">
        <div
          className="anim-fb-piece absolute"
          style={{
            left: centerX,
            bottom: torsoY,
            width: wingW,
            height: wingW * 0.72,
            marginLeft: -wingW / 2,
            marginBottom: -(wingW * 0.72) / 2,
            animationName: 'cr-wing',
            animationDuration: dur,
            animationTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
            animationFillMode: 'both',
          }}
        >
          <svg viewBox="0 0 140 100" className="w-full h-full overflow-visible">
            <defs>
              <linearGradient id={`crW-${uid}`} x1="50%" y1="0%" x2="50%" y2="100%">
                <stop offset="0%" stopColor={INK_SUMI.parchmentCore} stopOpacity="0.9" />
                <stop offset="56%" stopColor={INK_SUMI.windMist} stopOpacity="0.62" />
                <stop offset="100%" stopColor={INK_SUMI.lightningWash} stopOpacity="0" />
              </linearGradient>
            </defs>
            <g filter={`url(#${inkId})`}>
              <path d="M70 68 Q34 52 8 22 Q40 24 70 50 Z" fill={`url(#crW-${uid})`} stroke={INK_SUMI.deep} strokeWidth="1.9" strokeLinejoin="round" />
              <path d="M70 68 Q106 52 132 22 Q100 24 70 50 Z" fill={`url(#crW-${uid})`} stroke={INK_SUMI.deep} strokeWidth="1.9" strokeLinejoin="round" />
              <path d="M70 64 Q42 28 24 6 Q52 20 70 46 Z" fill={INK_SUMI.parchmentCore} fillOpacity="0.58" stroke={INK_SUMI.deep} strokeWidth="1.4" strokeLinejoin="round" />
              <path d="M70 64 Q98 28 116 6 Q88 20 70 46 Z" fill={INK_SUMI.parchmentCore} fillOpacity="0.58" stroke={INK_SUMI.deep} strokeWidth="1.4" strokeLinejoin="round" />
            </g>
          </svg>
        </div>
      </div>

      {/* Byakugo diamond seal blooming at caster chest */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-visible z-[22]">
        <div
          className="anim-fb-piece absolute"
          style={{
            left: centerX,
            bottom: torsoY,
            width: 46,
            height: 46,
            marginLeft: -23,
            marginBottom: -23,
            animationName: 'cr-diamond',
            animationDuration: dur,
            animationTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
            animationFillMode: 'both',
          }}
        >
          <svg viewBox="0 0 48 48" className="w-full h-full overflow-visible">
            <g filter={`url(#${inkId})`}>
              <circle cx="24" cy="24" r="20" fill="none" stroke={INK_SUMI.deep} strokeWidth="2.4" strokeDasharray="16 5 12 4" />
              <circle cx="24" cy="24" r="18" fill="none" stroke={INK_SUMI.goldWash} strokeWidth="1.6" strokeDasharray="10 5" />
              <polygon points="24,6 38,24 24,42 10,24" fill={INK_SUMI.poisonInk} stroke={INK_SUMI.deep} strokeWidth="2.2" strokeLinejoin="round" />
              <polygon points="24,14 31,24 24,34 17,24" fill={INK_SUMI.windMist} stroke={INK_SUMI.parchmentCore} strokeWidth="1.2" strokeLinejoin="round" />
            </g>
          </svg>
        </div>
      </div>
    </>
  );
};

/* ===== Skill FX 41: Thiên Chiếu (amaterasu) ===== */
const AmaterasuEffect: React.FC<{
  casterSide: 'player' | 'enemy';
  enemyKind: 'human' | 'beast';
  speedScale: number;
  compact?: boolean;
}> = ({ casterSide, enemyKind, speedScale, compact = false }) => {
  const uid = React.useId().replace(/:/g, '');
  const dur = `${SKILL_EFFECT_META.amaterasu.durationMs * speedScale}ms`;
  const targetIsEnemy = casterSide === 'player';
  const isBeast = targetIsEnemy && enemyKind === 'beast';
  const targetX = targetIsEnemy ? '75%' : '25%';
  const wScale = isBeast ? 1.38 : 1;
  const inkId = `amtInk-${uid}`;

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-visible z-[22]">
      <svg width="0" height="0" className="absolute">
        <defs>
          <InkBrushFilterDef id={inkId} scale={2.8} baseFrequency={0.08} />
        </defs>
      </svg>

      {/* Void-black sumi-e flame tongues clinging around target torso */}
      {[
        { ox: -22, h: 68, delay: 0 },
        { ox: 0, h: 86, delay: 45 },
        { ox: 22, h: 64, delay: 85 },
      ].map((f, idx) => (
        <svg
          key={idx}
          viewBox="0 0 36 86"
          className="anim-fb-piece absolute overflow-visible"
          style={{
            left: `calc(${targetX} + ${f.ox * wScale}px)`,
            bottom: 14,
            width: 30 * wScale,
            height: (compact ? f.h * 0.88 : f.h) * (isBeast ? 1.24 : 1),
            marginLeft: -(15 * wScale),
            transformOrigin: '50% 100%',
            animationName: 'amt-flame',
            animationDuration: dur,
            animationDelay: `${f.delay * speedScale}ms`,
            animationTimingFunction: 'ease-out',
            animationFillMode: 'both',
          }}
        >
          <g filter={`url(#${inkId})`}>
            <path
              d="M18 4 C25 22, 34 38, 30 66 C28 80, 8 80, 6 66 C2 40, 12 24, 18 4 Z"
              fill={INK_SUMI.deep}
              stroke={INK_SUMI.cinnabar}
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            <path
              d="M18 22 C23 34, 26 48, 22 64 C20 71, 14 71, 12 64 C10 48, 13 34, 18 22 Z"
              fill={INK_SUMI.reaperInk}
              stroke={INK_SUMI.lightningWash}
              strokeWidth="1.4"
              opacity="0.9"
            />
          </g>
        </svg>
      ))}

      {/* Rising ink-outlined black-crimson teardrop embers */}
      {[-28, -10, 12, 26].map((ox, i) => (
        <svg
          key={i}
          viewBox="0 0 10 14"
          className="anim-fb-piece absolute overflow-visible"
          style={{
            left: `calc(${targetX} + ${ox * wScale}px)`,
            bottom: 42 + (i % 2) * 14,
            width: 8,
            height: 11,
            marginLeft: -4,
            animationName: 'amt-ember',
            animationDuration: dur,
            animationDelay: `${i * 55 * speedScale}ms`,
            animationTimingFunction: 'ease-out',
            animationFillMode: 'both',
          }}
        >
          <path d="M5 1 C2.2 5.5, 1.5 8, 1.5 9.8 A3.5 3.5 0 0 0 8.5 9.8 C8.5 8, 7.8 5.5, 5 1 Z" fill={INK_SUMI.deep} stroke={INK_SUMI.cinnabar} strokeWidth="1.5" />
        </svg>
      ))}
    </div>
  );
};

/* ===== Skill FX 42: Thủy Ba Bạo (water_colliding_wave) ===== */
const WaterCollidingWaveEffect: React.FC<{
  casterSide: 'player' | 'enemy';
  enemyKind: 'human' | 'beast';
  speedScale: number;
  compact?: boolean;
}> = ({ casterSide, enemyKind, speedScale, compact = false }) => {
  const uid = React.useId().replace(/:/g, '');
  const isPlayerCast = casterSide === 'player';
  const geom = getFireballGeometry(casterSide, enemyKind, compact);
  const palm = getPlayerPoseOrigin('palm', compact);
  const startXCss = isPlayerCast ? palm.xCss : geom.startX;
  const startYVal = isPlayerCast ? palm.yBottom : parseFloat(geom.startY);
  const startYCss = `${startYVal}px`;
  const stageRef = React.useRef<HTMLDivElement>(null);
  const stageSize = useStageSize(stageRef);
  const measuredDelta = stageSize
    ? {
        dx:
          (parseFloat(geom.endX) / 100) * stageSize.width -
          (isPlayerCast
            ? stageSize.width * palm.xPct + palm.offsetX
            : (parseFloat(geom.startX) / 100) * stageSize.width),
        dy: startYVal - parseFloat(geom.endY),
      }
    : { dx: geom.dxPx, dy: geom.dyPx };

  const dur = `${SKILL_EFFECT_META.water_colliding_wave.durationMs * speedScale}ms`;
  const isBeast = casterSide === 'player' && enemyKind === 'beast';
  const angleDeg = (Math.atan2(measuredDelta.dy, Math.abs(measuredDelta.dx) || 1) * 180) / Math.PI;
  const burstW = (compact ? 136 : 162) * (isBeast ? 1.38 : 1);
  const burstH = burstW * 0.36;
  const waveW = (compact ? 150 : 182) * (isBeast ? 1.24 : 1);
  const waveH = (compact ? 128 : 154) * (isBeast ? 1.22 : 1);
  const inkId = `wcwInk-${uid}`;

  return (
    <div ref={stageRef} aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-visible">
      <svg aria-hidden="true" width="0" height="0" className="absolute pointer-events-none">
        <defs>
          <InkBrushFilterDef id={inkId} scale={2.6} baseFrequency={0.075} />
        </defs>
      </svg>

      {/* Split-depth foaming crash ring around target feet */}
      <SplitDepthRing
        boxStyle={{
          left: geom.endX,
          bottom: 2,
          width: burstW,
          height: burstH,
          marginLeft: -burstW / 2,
          marginBottom: -burstH / 2,
        }}
        animClassName="w-full h-full flex items-center justify-center"
        animStyle={{ transform: `scaleY(${burstH / burstW})` }}
      >
        <div
          className="anim-fb-piece shrink-0"
          style={{
            width: burstW,
            height: burstW,
            animationName: 'wcw-burst',
            animationDuration: dur,
            animationTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
            animationFillMode: 'both',
          }}
        >
          <svg viewBox="0 0 120 120" className="w-full h-full overflow-visible">
            <g filter={`url(#${inkId})`}>
              <circle cx="60" cy="60" r="50" fill={INK_SUMI.celadon} fillOpacity="0.28" stroke={INK_SUMI.deep} strokeWidth="3.8" strokeDasharray="58 10 42 8" />
              <circle cx="60" cy="60" r="46" fill="none" stroke={INK_SUMI.icePaper} strokeWidth="2.6" strokeDasharray="36 8" />
              <circle cx="60" cy="60" r="32" fill="none" stroke={INK_SUMI.indigo} strokeWidth="2.0" strokeDasharray="14 8" />
            </g>
          </svg>
        </div>
      </SplitDepthRing>

      {/* Surging sumi-e ink-tsunami dragon crest traveling strictly straight */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-visible z-[22]">
        <div
          className="anim-fb-piece absolute"
          style={
            {
              left: startXCss,
              bottom: startYCss,
              width: waveW,
              height: waveH,
              marginLeft: -waveW / 2,
              marginBottom: -waveH / 2,
              '--wcw-dx': `${measuredDelta.dx}px`,
              '--wcw-dy': `${measuredDelta.dy}px`,
              animationName: 'wcw-surge',
              animationDuration: dur,
              animationTimingFunction: 'cubic-bezier(0.24, 0.04, 0.78, 1)',
              animationFillMode: 'both',
            } as React.CSSProperties
          }
        >
          <svg
            viewBox="0 0 96 80"
            className="w-full h-full overflow-visible"
            style={{
              transform: `${geom.mirror ? 'scaleX(-1) ' : ''}rotate(${angleDeg}deg)`,
            }}
          >
            <defs>
              <linearGradient id={`wcwG-${uid}`} x1="0%" y1="50%" x2="100%" y2="50%">
                <stop offset="0%" stopColor={INK_SUMI.indigoDeep} stopOpacity="0.16" />
                <stop offset="52%" stopColor={INK_SUMI.indigo} stopOpacity="0.92" />
                <stop offset="86%" stopColor={INK_SUMI.celadon} stopOpacity="0.95" />
                <stop offset="100%" stopColor={INK_SUMI.icePaper} stopOpacity="1" />
              </linearGradient>
            </defs>
            <g filter={`url(#${inkId})`}>
              <path
                d="M4 66 C28 56, 48 16, 86 24 C74 36, 76 54, 92 64 L4 70 Z"
                fill={`url(#wcwG-${uid})`}
                stroke={INK_SUMI.deep}
                strokeWidth="2.8"
                strokeLinejoin="round"
              />
              <path d="M46 28 Q68 14 86 24" fill="none" stroke={INK_SUMI.icePaper} strokeWidth="3.2" strokeLinecap="round" />
              <path d="M18 62 Q48 40 76 48" fill="none" stroke={INK_SUMI.deep} strokeWidth="1.8" strokeLinecap="round" opacity="0.72" />
            </g>
          </svg>
        </div>
      </div>
    </div>
  );
};

/* ===== Skill FX 43: Y Tà Na Kỳ (izanagi) ===== */
const IzanagiEyeGlyph: React.FC<{
  side: 'left' | 'right';
}> = ({ side }) => {
  // Subtle inward gaze slant for a calm, majestic twin-eye silhouette
  const innerOffset = side === 'left' ? 5 : -5;
  return (
    <svg viewBox="0 0 156 96" className="w-full h-full overflow-visible">
      {/* Outer dark-ink aura rim */}
      <path
        d={`M8 ${48 - innerOffset * 0.5} Q78 -6 148 ${48 + innerOffset} Q78 100 8 ${48 - innerOffset * 0.5} Z`}
        fill={INK_SUMI.deep}
        fillOpacity="0.86"
        stroke={INK_SUMI.goldWash}
        strokeWidth="3.2"
        strokeLinejoin="round"
      />
      {/* Crisp inner ink rim */}
      <path
        d={`M12 ${48 - innerOffset * 0.45} Q78 2 144 ${48 + innerOffset * 0.85} Q78 92 12 ${48 - innerOffset * 0.45} Z`}
        fill={INK_SUMI.deep}
        fillOpacity="0.92"
        stroke={INK_SUMI.cinnabar}
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      {/* Crimson iris */}
      <circle
        cx="78"
        cy="48"
        r="27"
        fill={INK_SUMI.cinnabar}
        stroke={INK_SUMI.parchmentCore}
        strokeWidth="2.1"
      />
      {/* Inner seal ring */}
      <circle
        cx="78"
        cy="48"
        r="17"
        fill="none"
        stroke={INK_SUMI.deep}
        strokeWidth="1.6"
      />
      {/* Three static tomoe dots */}
      {[0, 120, 240].map((deg) => (
        <g key={deg} transform={`rotate(${deg} 78 48)`}>
          <circle cx="78" cy="31" r="3.4" fill={INK_SUMI.deep} />
          <path d="M75.5 31 Q79 27 82 29" fill="none" stroke={INK_SUMI.deep} strokeWidth="2.1" strokeLinecap="round" />
        </g>
      ))}
      {/* Pupil & crisp specular highlight */}
      <circle cx="78" cy="48" r="8.2" fill={INK_SUMI.deep} />
      <circle cx="73" cy="43" r="3.0" fill={INK_SUMI.parchmentCore} />
    </svg>
  );
};

const IzanagiEffect: React.FC<{
  casterSide: 'player' | 'enemy';
  enemyKind: 'human' | 'beast';
  speedScale: number;
  compact?: boolean;
}> = ({ casterSide, enemyKind, speedScale, compact = false }) => {
  const dur = `${SKILL_EFFECT_META.izanagi.durationMs * speedScale}ms`;
  const isPlayerCaster = casterSide === 'player';
  const isBeast = !isPlayerCaster && enemyKind === 'beast';
  const centerX = isPlayerCaster ? '25%' : '75%';
  const centerY = isBeast ? (compact ? 162 : 182) : compact ? 118 : 132;
  const eyeW = compact ? 84 : 98;
  const eyeH = Math.round(eyeW * 0.62);
  const gapPx = compact ? 32 : 40;
  const pairW = eyeW * 2 + gapPx;

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-visible z-[22]">
      <div
        className="anim-fb-piece absolute flex items-center justify-between"
        style={{
          left: centerX,
          bottom: centerY,
          width: pairW,
          height: eyeH,
          marginLeft: -pairW / 2,
          marginBottom: -eyeH / 2,
          animationName: 'iz-eye',
          animationDuration: dur,
          animationTimingFunction: 'ease-in-out',
          animationFillMode: 'both',
        }}
      >
        <div style={{ width: eyeW, height: eyeH }}>
          <IzanagiEyeGlyph side="left" />
        </div>
        <div style={{ width: eyeW, height: eyeH }}>
          <IzanagiEyeGlyph side="right" />
        </div>
      </div>
    </div>
  );
};

interface SkillEffectLayerProps {
  effects: ActiveSkillEffect[];
  enemyKind: 'human' | 'beast';
  speedScale?: number;
  compact?: boolean;
}

export const SkillEffectLayer: React.FC<SkillEffectLayerProps> = ({
  effects,
  enemyKind,
  speedScale = 1,
  compact = false,
}) => {
  // Keep this unscaled wrapper permanently mounted (no z-index/transform/opacity so child
  // stacking contexts remain unchanged) so exact stage width/height are already measured
  // before any projectile effect mounts its CSS keyframe animation.
  const layerRef = React.useRef<HTMLDivElement>(null);
  const stageSize = useObserveElementSize(layerRef, true);

  return (
    <div
      ref={layerRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-visible"
    >
      {stageSize && effects.length > 0 && (
        <StageSizeContext.Provider value={stageSize}>
          {effects.map((fx) => {
        const meta = SKILL_EFFECT_META[fx.skillId];
        const isPlayerCaster = fx.casterSide === 'player';
        const isBeastCaster = !isPlayerCaster && enemyKind === 'beast';
        const casterX = isPlayerCaster ? '25%' : '75%';
        const labelDurMs = Math.max(820, (meta?.durationMs ?? 880)) * speedScale;

        const labelNode =
          meta && fx.skillId !== 'aid_block' ? (
          <div
            aria-hidden="true"
            className="anim-fb-piece pointer-events-none absolute whitespace-nowrap z-[22]"
            style={{
              left: casterX,
              ...(isBeastCaster ? { top: compact ? 30 : 34 } : { bottom: compact ? 86 : 98 }),
              animationName: 'fx-caster-label',
              animationDuration: `${labelDurMs}ms`,
              animationTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
              animationFillMode: 'both',
            }}
          >
            <span
              className={`font-display text-xs font-bold tracking-wide px-1.5 py-0.5 rounded-[2px] bg-[#0C0D10]/70 border ${
                isPlayerCaster
                  ? 'text-[#E8C574] border-[#C29A4E]/45'
                  : 'text-[#F28482] border-[#C93B3B]/45'
              } drop-shadow-[0_2px_4px_rgba(0,0,0,0.98)]`}
            >
              {meta.label}
            </span>
          </div>
        ) : null;

        let effectNode: React.ReactNode = null;
        switch (fx.skillId) {
          case 'fireball':
            effectNode = <FireballEffect casterSide={fx.casterSide} enemyKind={enemyKind} speedScale={speedScale} compact={compact} />;
            break;
          case 'balsam':
            effectNode = <BalsamEffect casterSide={fx.casterSide} enemyKind={enemyKind} speedScale={speedScale} compact={compact} />;
            break;
          case 'bloodboil':
            effectNode = <BloodboilEffect casterSide={fx.casterSide} enemyKind={enemyKind} speedScale={speedScale} compact={compact} />;
            break;
          case 'sunset':
            effectNode = <SunsetEffect casterSide={fx.casterSide} enemyKind={enemyKind} speedScale={speedScale} compact={compact} />;
            break;
          case 'mist_hide':
            effectNode = <MistHideEffect casterSide={fx.casterSide} enemyKind={enemyKind} speedScale={speedScale} />;
            break;
          case 'giant_waterfall':
            effectNode = <GiantWaterfallEffect casterSide={fx.casterSide} enemyKind={enemyKind} speedScale={speedScale} compact={compact} />;
            break;
          case 'crystal_blade':
            effectNode = <CrystalBladeEffect casterSide={fx.casterSide} enemyKind={enemyKind} speedScale={speedScale} compact={compact} />;
            break;
          case 'prayer':
            effectNode = <PrayerEffect casterSide={fx.casterSide} enemyKind={enemyKind} speedScale={speedScale} compact={compact} />;
            break;
          case 'great_mud_river':
            effectNode = <GreatMudRiverEffect casterSide={fx.casterSide} enemyKind={enemyKind} speedScale={speedScale} compact={compact} />;
            break;
          case 'detonating_clay':
            effectNode = <DetonatingClayEffect casterSide={fx.casterSide} enemyKind={enemyKind} speedScale={speedScale} compact={compact} />;
            break;
          case 'earth_prison':
            effectNode = <EarthPrisonEffect casterSide={fx.casterSide} enemyKind={enemyKind} speedScale={speedScale} compact={compact} />;
            break;
          case 'mud_wall':
            effectNode = <MudWallEffect casterSide={fx.casterSide} enemyKind={enemyKind} speedScale={speedScale} compact={compact} />;
            break;
          case 'thunderfall':
            effectNode = <ThunderfallEffect casterSide={fx.casterSide} enemyKind={enemyKind} speedScale={speedScale} compact={compact} />;
            break;
          case 'chidori':
            effectNode = <ChidoriEffect casterSide={fx.casterSide} enemyKind={enemyKind} speedScale={speedScale} compact={compact} />;
            break;
          case 'static_field':
            effectNode = <StaticFieldEffect casterSide={fx.casterSide} enemyKind={enemyKind} speedScale={speedScale} compact={compact} />;
            break;
          case 'flying_thunder_god':
            effectNode = <FlyingThunderGodEffect casterSide={fx.casterSide} enemyKind={enemyKind} speedScale={speedScale} compact={compact} />;
            break;
          case 'quickstep':
            effectNode = <QuickstepEffect casterSide={fx.casterSide} enemyKind={enemyKind} speedScale={speedScale} compact={compact} />;
            break;
          case 'windstorm_array':
            effectNode = <WindstormArrayEffect casterSide={fx.casterSide} enemyKind={enemyKind} speedScale={speedScale} compact={compact} />;
            break;
          case 'gale_palm':
            effectNode = <GalePalmEffect casterSide={fx.casterSide} enemyKind={enemyKind} speedScale={speedScale} compact={compact} />;
            break;
          case 'rasengan':
            effectNode = <RasenganEffect casterSide={fx.casterSide} enemyKind={enemyKind} speedScale={speedScale} compact={compact} />;
            break;
          case 'lotus_skill':
            effectNode = <LotusSkillEffect casterSide={fx.casterSide} enemyKind={enemyKind} speedScale={speedScale} compact={compact} />;
            break;
          case 'great_strength':
            effectNode = <GreatStrengthEffect casterSide={fx.casterSide} enemyKind={enemyKind} speedScale={speedScale} compact={compact} />;
            break;
          case 'eight_trigram_palm':
            effectNode = <EightTrigramPalmEffect casterSide={fx.casterSide} enemyKind={enemyKind} speedScale={speedScale} compact={compact} />;
            break;
          case 'eight_inner_gates':
            effectNode = <EightInnerGatesEffect casterSide={fx.casterSide} enemyKind={enemyKind} speedScale={speedScale} compact={compact} />;
            break;
          case 'puppet':
            effectNode = <PuppetEffect casterSide={fx.casterSide} enemyKind={enemyKind} speedScale={speedScale} compact={compact} />;
            break;
          case 'bomb':
            effectNode = <BombEffect casterSide={fx.casterSide} enemyKind={enemyKind} speedScale={speedScale} compact={compact} />;
            break;
          case 'liquor':
            effectNode = <LiquorEffect casterSide={fx.casterSide} enemyKind={enemyKind} speedScale={speedScale} compact={compact} />;
            break;
          case 'snared':
            effectNode = <SnaredEffect casterSide={fx.casterSide} enemyKind={enemyKind} speedScale={speedScale} compact={compact} />;
            break;
          case 'tailed_beast_heart':
            effectNode = <TailedBeastHeartEffect casterSide={fx.casterSide} enemyKind={enemyKind} speedScale={speedScale} compact={compact} />;
            break;
          case 'cursed_seal':
            effectNode = <CursedSealEffect casterSide={fx.casterSide} enemyKind={enemyKind} speedScale={speedScale} compact={compact} />;
            break;
          case 'five_element_seal':
            effectNode = <FiveElementSealEffect casterSide={fx.casterSide} enemyKind={enemyKind} speedScale={speedScale} compact={compact} />;
            break;
          case 'dead_demon_seal':
            effectNode = <DeadDemonSealEffect casterSide={fx.casterSide} enemyKind={enemyKind} speedScale={speedScale} compact={compact} />;
            break;
          case 'assasinate':
            effectNode = <AssasinateEffect casterSide={fx.casterSide} enemyKind={enemyKind} speedScale={speedScale} compact={compact} />;
            break;
          case 'substitution':
            effectNode = <SubstitutionEffect casterSide={fx.casterSide} enemyKind={enemyKind} speedScale={speedScale} compact={compact} />;
            break;
          case 'sexy_technique':
            effectNode = <SexyTechniqueEffect casterSide={fx.casterSide} enemyKind={enemyKind} speedScale={speedScale} compact={compact} />;
            break;
          case 'death_mirage':
            effectNode = <DeathMirageEffect casterSide={fx.casterSide} enemyKind={enemyKind} speedScale={speedScale} compact={compact} />;
            break;
          case 'mystical_palm':
            effectNode = <MysticalPalmEffect casterSide={fx.casterSide} enemyKind={enemyKind} speedScale={speedScale} compact={compact} />;
            break;
          case 'pre_healing':
            effectNode = <PreHealingEffect casterSide={fx.casterSide} enemyKind={enemyKind} speedScale={speedScale} compact={compact} />;
            break;
          case 'chakra_blade':
            effectNode = <ChakraBladeEffect casterSide={fx.casterSide} enemyKind={enemyKind} speedScale={speedScale} compact={compact} />;
            break;
          case 'creation_rebirth':
            effectNode = <CreationRebirthEffect casterSide={fx.casterSide} enemyKind={enemyKind} speedScale={speedScale} compact={compact} />;
            break;
          case 'amaterasu':
            effectNode = <AmaterasuEffect casterSide={fx.casterSide} enemyKind={enemyKind} speedScale={speedScale} compact={compact} />;
            break;
          case 'water_colliding_wave':
            effectNode = <WaterCollidingWaveEffect casterSide={fx.casterSide} enemyKind={enemyKind} speedScale={speedScale} compact={compact} />;
            break;
          case 'izanagi':
            effectNode = <IzanagiEffect casterSide={fx.casterSide} enemyKind={enemyKind} speedScale={speedScale} compact={compact} />;
            break;
          case 'aid_block':
            effectNode = <PetBlockBarrierEffect side={fx.casterSide} compact={compact} speedScale={speedScale} />;
            break;
          default:
            return null;
        }

        return (
          <React.Fragment key={fx.id}>
            {effectNode}
            {labelNode}
          </React.Fragment>
        );
          })}
        </StageSizeContext.Provider>
      )}
    </div>
  );
};
