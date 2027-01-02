# 01.3 — Dữ Liệu `story.json` & Bộ Ánh Xạ (`STORY_ADAPTER`)

> Quy định hợp đồng dữ liệu đầu vào **`story.json`**, quy tắc ánh xạ 8 thực thể truyện sang **10 map (`group 1..10`)**, suy dẫn mốc năm mặc định cho Bí cảnh/Truyền thừa khi JSON chưa khai báo, và kiểm tra toàn vẹn `validateStoryData`.

---

## 1. Cấu Trúc Đầu Vào `story.json`

```ts
import type { ChoiceEffectSpec, EventRequirements } from './CONTRACTS';

export interface StoryData {
  storyId: string;
  source: StorySource;
  groups: StoryGroup[];
  events: StoryEvent[];
  characters: StoryCharacter[];
  locations: StoryLocation[];
  rewards: StoryReward[];
  secretRealms: StorySecretRealm[];
  inheritances: StoryInheritance[];
}

export interface StorySource {
  title: string;
  author: string;
  chapterCount: number;
  firstChapter: string;
  lastChapter: string;
}

export interface StoryGroup {
  group: number;               // Chuẩn hóa 1..10
  realm: string;
  maxCultivation: number;
  bossEventId: string;
  name: string;
  chapterRange: [number, number];
  accumulation: {
    cultivation: string;
    spiritStones: string;
  };
  unlockNext: string;
}

export type StoryEventKind =
  | 'story'
  | 'cultivation'
  | 'social'
  | 'secret'
  | 'trial'
  | 'ally'
  | 'battle'
  | 'boss'
  | 'travel'
  | 'reward'
  | 'dungeon'
  | 'ending';

export interface StoryEventChoice {
  choiceId: string;
  text: string;
  requirements?: EventRequirements;
  effects?: ChoiceEffectSpec;
  failEffects?: ChoiceEffectSpec;
  chance?: number;             // 0..1; mặc định 1
  requiresCombat?: boolean;
  rewardOnWinOnly?: boolean;
  noRewardNoPenalty?: boolean;
  outcomeType?: 'neutral' | 'reward' | 'risky' | 'combat';
}

export interface StoryEventUnlock {
  groups: number[];
  boss?: boolean;
  requiresPeakCultivation?: boolean;
}

export interface StoryEventBoss {
  name: string;
  enemies: string[];
}

export interface StoryEvent {
  eventId: string;
  group: number;
  kind: StoryEventKind;
  text: string;
  choices: StoryEventChoice[];
  unlock: StoryEventUnlock;
  locationId: string;
  characterIds: string[];
  rewardIds: string[];
  inheritanceId?: string;
  secretRealmId?: string;
  boss?: StoryEventBoss;
  requirements?: EventRequirements;
  requiresCombat?: boolean;
  rewardsOnlyOnCombatWin?: boolean;
  combatType?: 'boss' | 'inheritance_guardian';
}

export interface StoryCharacter {
  id: string;
  name: string;
  firstChapter: number;
  mentions: number;
}

export interface StoryLocation {
  id: string;
  name: string;
  group: number;
  anchor: string;
  mentions: number;
  coord?: { x: number; y: number }; // Ghi đè tọa độ chuẩn hóa [0, 1]²
}

export interface StoryReward {
  id: string;
  description: string;
}

export interface StorySecretRealm {
  id: string;
  name: string;
  group: number;
  description: string;
  eventId: string;
  startYear?: number;
  endYear?: number;
  recurrence?: 'once' | 'periodic';
  cycleYears?: number;
  openDurationYears?: number;
}

export interface StoryInheritance {
  id: string;
  name: string;
  group: number;
  description: string;
  eventId: string;
  startYear?: number;
  endYear?: number;
  recurrence?: 'once' | 'periodic';
  cycleYears?: number;
  openDurationYears?: number;
}
```

---

## 2. Quy Tắc Ánh Xạ Sang 10 Map Gameplay

| Thực thể `story.json` | Đối tượng gameplay | Quy tắc ánh xạ |
| :--- | :--- | :--- |
| `groups[]` | 10 Map (`group = 1..10`) | Chuẩn hóa số thứ tự `1..10` (nếu JSON đánh `0..9` thì dịch `+1`). Nếu `length !== 10` → báo lỗi validation. |
| `group.bossEventId` | Node `boss` của Map `k` | Trỏ tới `StoryEvent` tương ứng (`kind === 'boss'`). Khóa cho tới khi đạt `level === k * 10 && exp >= expRequired(k * 10)`. |
| `group.maxCultivation` | Tham chiếu nội bộ | **Không** ghi đè `expRequired(level)` của hệ 100 level; chỉ dùng làm hệ số tham chiếu tùy chọn `[TUNE]`. |
| `locations[]` | Neo vị trí & `settlement` | `location` có `mentions` cao nhất trong `group` làm `capital` (điểm xuất phát map); các location khác làm mốc đặt `town`/`sect` hoặc cụm sự kiện. |
| `events[]` | Node `event` hoặc chuỗi sự kiện | `unlock.groups` quy định map xuất hiện; `boss` gắn Boss Gate; sự kiện gắn `secretRealmId` / `inheritanceId` chạy theo cửa sổ năm; `ending` gắn kết cục tùy chọn. |
| `secretRealms[]` | Node `secretRealm` (có hạn năm) | Chỉ mở trong cửa sổ `[startYear, endYear]` (hoặc chu kỳ cố định nếu `periodic`). Xem `02_world/TIME_AND_LIFESPAN.md`. |
| `inheritances[]` | Node `inheritance` (có hạn năm) | Ưu tiên thưởng kỹ năng, Tư chất hiếm (tuân thủ trần `10`), trang bị cao cấp hoặc linh thú. **Bắt buộc thắng trận** (`requiresCombat: true`, cấm bỏ chạy) mới nhận thưởng. |
| `characters[]` | Đồng hành / địch / NPC tên riêng | Dùng `firstChapter` & `mentions` gán vai trò đối thoại, nhiệm vụ, đồng minh `ally` hoặc boss phụ. |
| `rewards[]` | Gói phần thưởng tham chiếu | Ánh xạ `reward.id` sang `RewardBundle` qua bảng adapter để cân bằng độc lập với `story.json`. |

---

## 3. Phân Loại Xử Lý Theo `StoryEventKind`

| `kind` | Hành vi gameplay mặc định | Rủi ro / Ghi chú |
| :--- | :--- | :--- |
| `story` | Sự kiện cốt truyện, đặt `flags`, biến động `karma`, mở chuỗi tiếp theo | Luôn hiện; có thể khóa lựa chọn bằng `req*` |
| `cultivation` | Tăng EXP dương (qua pipeline Tư chất), có thể tốn `ageDelta` | Đôi khi kèm `chance` ngộ đạo |
| `social` | Tương tác `characters`, đổi `karma`, mở cờ đồng minh / nhiệm vụ nhỏ | Khóa/mở theo `reqKarmaMin`/`Max` |
| `secret` | Khám phá cơ duyên, thưởng vật phẩm/kỹ năng/linh thạch | Thường có `reqMinSpirit` hoặc `chance < 1` |
| `trial` | Thử thách sức mạnh (`reqMinBody` / `reqMinLevel` / chiến đấu bắt buộc) | Cấm bỏ chạy nếu vào trận từ `trial` |
| `ally` | Kết giao đạo hữu / nhận cờ hỗ trợ (`allyFlag`) hoặc linh thú | Có thể hỗ trợ khi gặp Boss |
| `battle` | Giao tranh với quái thường/tinh anh theo cấp map | Thắng giữ nguyên HP, nhận EXP/đá/drop |
| `boss` | Gắn với Boss Gate của `group`; **không** sinh như node thường | Chỉ mở khi đạt Full Cấp + Full EXP |
| `travel` | Sự kiện hành trình (`ageDelta` hoặc tài nguyên) | Không chuyển map khi chưa hạ Boss map hiện tại |
| `reward` | Trao gói `rewardIds` (tối đa 1 lần mỗi `eventId`) | Đánh dấu `completed` sau khi nhận |
| `dungeon` | Chuỗi nhiều lựa chọn rủi ro hoặc nhiều trận liên tiếp | Áp dụng quy tắc tương tự `secretRealm` |
| `ending` | Kích hoạt kết cục phụ (vd. `peaceful` `[Optional]`) | Không ghi đè chiến thắng chính nếu `boss` chưa xong |

---

## 4. Quy Tắc Suy Dẫn Mốc Năm Mặc Định (Khi `story.json` Thiếu Trường Năm)

Nếu `StorySecretRealm` hoặc `StoryInheritance` không khai báo `startYear` / `endYear`, adapter suy dẫn tất định từ `baseMapStartYear(g)` (`05_balance/TUNEABLES_AND_CURVES.md`, mặc định tích lũy `EXPECTED_YEARS_PER_MAP = 12` `[TUNE]`):

- **Bí cảnh (`i = 0, 1, ..., n-1` trong Map `g`):**
  - `openOffset = 1 + (i % 3) * 2` năm `[TUNE]`
  - `duration = SECRET_REALM_DURATION` (`4` năm `[TUNE]`, biên `3..6`)
  - `startYear = baseMapStartYear(g) + openOffset`, `endYear = startYear + duration - 1`
- **Truyền thừa (`j = 0, 1, ..., m-1` trong Map `g`):**
  - `openOffset = 2 + (j % 3) * 2` năm `[TUNE]`
  - `duration = INHERITANCE_DURATION` (`3` năm `[TUNE]`, biên `2..5`)
  - `startYear = baseMapStartYear(g) + openOffset`, `endYear = startYear + duration - 1`

> Nếu `story.json` có khai báo tường minh `startYear` / `endYear` (hoặc `recurrence`, `cycleYears`, `openDurationYears`), adapter ưu tiên giá trị khai báo.

---

## 5. Kiểm Tra Toàn Vẹn (`validateStoryData`)

Trước khi chạy `createRun`, adapter bắt buộc kiểm tra:
1. Đủ `10` nhóm (`groups.length === 10`), mọi `group.bossEventId` tồn tại trong `events[]`.
2. Mọi `event.locationId` (nếu có) tồn tại trong `locations[]`; mọi `characterIds[]` tồn tại trong `characters[]`; mọi `rewardIds[]` tồn tại trong `rewards[]`.
3. Mọi `secretRealm.eventId` và `inheritance.eventId` tồn tại trong `events[]` và thuộc cùng `group`.
4. Mọi `event` có `unlock.groups` không rỗng; sự kiện `ending` phải có ít nhất 1 lựa chọn an toàn không gây tử vong tức thì.
5. Nếu `startYear` / `endYear` khai báo tường minh: bắt buộc `1 <= startYear <= endYear`.
6. **Quy tắc an toàn nội dung:** Mọi sự kiện thường (không phải `boss`) phải có tối thiểu `2–3` lựa chọn và ít nhất **1 lựa chọn an toàn** (không rủi ro xác suất, không ép đánh, không hạ HP về `0`), cho phép lựa chọn **trung tính** (`noRewardNoPenalty: true`, `outcomeType: 'neutral'`).
7. **Quy tắc bắt buộc chiến đấu (`boss` & `inheritance`):** Mọi sự kiện `kind === 'boss'`, có `boss`, hoặc có `inheritanceId` bắt buộc đặt `requiresCombat: true` và `rewardsOnlyOnCombatWin: true`. Mọi lựa chọn có phần thưởng đều phải thắng trận bắt buộc (cấm bỏ chạy) mới nhận thưởng; riêng `inheritance` có thể có 1 lựa chọn rút lui trung tính `noRewardNoPenalty: true`.
