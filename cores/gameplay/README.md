# `/cores/gameplay` — Module Quy Tắc Gameplay Độc Lập (Headless)

> **Phạm vi module:** Tài liệu đặc tả **100% thuần gameplay logic** cho game tu tiên text-based RPG nhận đầu vào là `story.json`, đi qua **10 map (`group 1..10`) / 100 level (`Lv 0 → Lv 100`)**. Thư mục này được đóng gói **độc lập hoàn toàn** để có thể sao chép hoặc bàn giao trực tiếp sang một agent/dự án khác triển khai engine hoặc UI.

---

## 1. Cấu Trúc Module & Ranh Giới Độc Lập

Toàn bộ tài liệu chia thành **2 vùng tách biệt tuyệt đối**:

### Nhóm A — 11 Tài Liệu Gameplay Rules (KHÔNG chứa UI, hiển thị hay chuyển động)

| # | Tệp | Trách nhiệm cốt lõi |
| :---: | :--- | :--- |
| 01 | `README.md` | Tổng quan vòng chơi, cấu trúc `RunState`, trạng thái kết thúc, seed RNG, quy ước bàn giao |
| 02 | `02_STORY_DATA_AND_ADAPTER.md` | Interface `StoryData`, ánh xạ 8 thực thể truyện sang 10 map, suy dẫn mốc năm mặc định |
| 03 | `03_MAP_AND_MOVEMENT.md` | Bản đồ tọa độ chuẩn hóa `[0, 1]²`, node hoạt động, chỉ di chuyển tới node (từ chối vùng trống), spawn 1–3 NPC/năm |
| 04 | `04_TIME_LIFESPAN_AND_EVENTS.md` | Đơn vị năm, tuổi, thọ nguyên, `skipYear()`, cửa sổ đóng vĩnh viễn của Bí cảnh/Truyền thừa, cổng điều kiện sự kiện |
| 05 | `05_CHARACTER_LEVELS_AND_STATS.md` | Chỉ số gốc, mã cảnh giới `0..11`, **Cổng Boss Full Cấp + Full EXP**, công thức Thể chất/Thần thức/Tư chất/Nhân quả |
| 06 | `06_INNATE_TALENTS.md` | Hệ thống Thiên Phú (Innate) chọn 1 lần đầu game & khóa vĩnh viễn, phân bậc, ngân sách sức mạnh |
| 07 | `07_COMBAT_SKILLS_AND_ENEMIES.md` | Mô phỏng chiến đấu thuần toán theo `speedSec`, 8 bước sát thương, ưu tiên ô `1..6`, mở 1 skill/level, AI & passive enemy |
| 08 | `08_PETS.md` | Linh thú: 5 tộc Hào Quang, 20 loài, 3 hình thái tiến hóa, mở ô `1..6`, cộng hưởng sau trang bị |
| 09 | `09_ITEMS_ECONOMY_AND_QUESTS.md` | Trang bị 4 slot, cường hóa `+0..+12`, rơi đồ, giữ HP sau trận, hồi phục, nhiệm vụ nhỏ & phụ lục `[Optional]` |
| 10 | `10_BALANCE_CURVES.md` | Công thức tăng trưởng chuẩn cho nhân vật, EXP, linh thạch thu/chi, tỷ lệ rơi đồ, scale NPC/Boss, quỹ thọ nguyên |
| 11 | `11_FINETUNE_SYSTEM.md` | Hệ thống Auto Fine-Tune 5 tầng, KPI kiểm định, rollback guard, hash-gate & danh mục đầy đủ `[TUNE]` |

### Nhóm B — 1 Tài Liệu UI Riêng Biệt (Tách rời khỏi logic)

| # | Tệp | Trách nhiệm cốt lõi |
| :---: | :--- | :--- |
| 12 | `UI_RULES.md` | Hợp đồng hiển thị độc lập dành riêng cho agent làm UI: từ điển nhãn cảnh giới, canvas, hit-test click, phát lại trận đấu, nguyên tắc hiển thị lựa chọn |

> **Quy tắc tách biệt bắt buộc (Hash-Gate Rule):**
> - Mọi tệp trong **Nhóm A (`#01–#11`)** tuyệt đối **không** chứa logic giao diện, tốc độ phát lại/khung hình, màu sắc, biểu tượng, bố cục hay câu chữ thông báo.
> - **Mọi thay đổi ở Nhóm A** bắt buộc kích hoạt chạy lại quy trình Fine-Tune (`11_FINETUNE_SYSTEM.md`).
> - **Thay đổi chỉ nằm trong `UI_RULES.md`** sẽ bỏ qua bước Fine-Tune.

---

## 2. Nguồn Tham Chiếu Thiết Kế

Bộ quy tắc này được tổng hợp và chuẩn hóa từ:
- **Nhịp sống theo năm & lựa chọn đánh đổi:** *1 in 8 Billion* (tiến trình theo năm, quyết định rủi ro gắn chỉ số, áp lực thời gian hữu hạn, hồi kết theo tuổi thọ).
- **Cấu trúc tu tiên & sinh tồn:** *Vạn Kiếp Tu Tiên* (cảnh giới đột phá, ngũ hành tương khắc, thọ nguyên, tông môn, đan dược, cày tài nguyên đối kháng Boss/kiếp nạn).
- **Kho lõi kỹ thuật `cores/` hiện có:** `SKILLS.md`, `EQUIPMENTS.md`, `PETS.md`, `ENEMIES.md`, `GAMEPLAY.md`, `data/gameplay.json`, `data/starting-elements.json`, `fine-tunes/` và `drawCanvasMap`. *(Các yếu tố trình bày và chi tiết cũ không còn phù hợp như 9 vực/tầng nút, xuất thân cố định hoặc bản đồ lưới có che phủ đều đã được loại bỏ khỏi Nhóm A.)*

---

## 3. Kiến Trúc Tổng Thể & Dòng Dữ Liệu

```text
┌─────────────────────────────────────────────────────────────────────────┐
│                          INPUT: story.json                              │
│  groups[10] │ events │ characters │ locations │ rewards                 │
│             │ secretRealms │ inheritances                               │
└──────────────────────────────────┬──────────────────────────────────────┘
                                   ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                STORY ADAPTER (02_STORY_DATA_AND_ADAPTER)                │
│  • Ánh xạ 10 map (group 1..10) ↔ realmId (0..11) ↔ Lv 0..100           │
│  • Suy dẫn cửa sổ năm [startYear, endYear] cho Bí cảnh & Truyền thừa   │
└───────────────┬─────────────────────────────────────────┬───────────────┘
                ▼                                         ▼
┌───────────────────────────────┐         ┌───────────────────────────────┐
│   WORLD MAP (03_MAP_AND_MOVE) │◄───────►│  TIME & YEAR (04_TIME_EVENTS) │
│  • Tọa độ chuẩn hóa [0, 1]²   │         │  • year, age, maxLifespan     │
│  • Toàn bộ node luôn hiện     │         │  • skipYear() → reset NPC     │
│  • Chỉ tới node status=active │         │  • Bí cảnh/TT đóng vĩnh viễn  │
│  • 1–3 NPC ngẫu nhiên / năm   │         │  • Event luôn hiện, cổng req* │
└───────────────┬───────────────┘         └───────────────┬───────────────┘
                └────────────────────┬────────────────────┘
                                     ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                        CORE RUN STATE & STATS                           │
│  • 05_CHARACTER: Lv 0..100, EXP, Boss Gate (Lv 10k + Full EXP)          │
│  • 06_INNATE_TALENTS: Chọn 1 lần đầu game, khóa vĩnh viễn               │
│  • Pipeline 5 tầng: Base+Lv → Equip → Pet → Innate → InCombat (+ Caps)  │
└───────────────┬────────────────────┬────────────────────┬───────────────┘
                ▼                    ▼                    ▼
┌───────────────────┐  ┌─────────────────────────┐  ┌─────────────────────┐
│ 07_COMBAT_SKILLS  │  │ 08_PETS & 09_ITEMS_ECON │  │ 10 & 11 FINE-TUNE   │
│ • speedSec sched  │  │ • 5 tộc linh thú        │  │ • Balance Curves    │
│ • 8-step dmg math │  │ • 4 slot trang bị       │  │ • 5-stage AutoTune  │
│ • Slot 1..6 prio  │  │ • Mini-quests & Loot    │  │ • Rollback & Report │
│ • Enemy mana/AI   │  │ • Giữ HP & Dưỡng thương │  │ • [TUNE] catalog    │
└───────────────────┘  └─────────────────────────┘  └─────────────────────┘
```

---

## 4. Vòng Chơi Cốt Lõi (Core Loop)

1. **Khởi tạo lượt chơi (`createRun`):**
   - Sinh `seed` ngẫu nhiên nguyên dương (`1 .. 1_000_000`) cho bộ sinh số tất định duy nhất (`rng`).
   - Nhân vật bắt đầu ở **`level = 0`**, **`realmId = 0`**, **`exp = 0`**, **`currentGroup = 1`**, **`year = 1`**, **`age = 16`** `[TUNE]`, **`spiritStones = 50`** `[TUNE]`, **`karma = 50`** *(chỉ số ẩn, `0..100`)*.
   - Chọn **1 hệ linh căn khởi đầu** (trong 6 hệ: `fire`, `water`, `earth`, `lightning`, `wind`, `body`) và **1 kỹ năng bậc 1** phù hợp hệ.
   - Phân bổ quỹ **`25` điểm tự do đầu game** `[TUNE]` (tối đa **`10`** điểm vào Tư chất — khóa cộng khi lên level).
   - Chọn **Thiên Phú (`innate`)** — khóa vĩnh viễn suốt lượt chơi (`06_INNATE_TALENTS.md`).
   - Đặt nhân vật tại node `capital` (hoặc node khởi đầu) của Map `1`.
   - Sinh ngẫu nhiên **1–3 quái NPC** cho `year = 1`.
2. **Di chuyển & Tương tác:**
   - Gọi lệnh `moveToNode(nodeId)` tới **một node đang hoạt động (`status === 'active'`)** thuộc map hiện tại.
   - Mọi lệnh yêu cầu di chuyển tới tọa độ trống hoặc node bị khóa/hết hạn/đã diệt đều bị **từ chối (`no-op`)**.
   - Thực thi tương tác theo `node.type`: đánh NPC, giải Event, vào Bí cảnh/Truyền thừa, làm nhiệm vụ nhỏ, ghé thị trấn/tông môn (cửa hàng, dưỡng thương, bế quan), hoặc khiêu chiến Boss.
3. **Chu kỳ năm & `skipYear()`:**
   - Trong cùng 1 năm, NPC đã bị tiêu diệt (`status = 'defeated'`) **không xuất hiện lại**.
   - Người chơi có thể chủ động gọi `skipYear()` (hoặc tiêu tốn năm qua hành động dưỡng thương/bế quan/lựa chọn sự kiện).
   - Khi sang năm mới: tăng `year`, tăng `age`, kiểm tra `age >= maxLifespan` (nếu đúng → kết thúc `dead_old_age`); nếu còn sống thì cập nhật trạng thái mở/đóng vĩnh viễn của Bí cảnh/Truyền thừa và random lại **1–3 NPC mới**.
4. **Hồi phục, Rơi đồ & Nâng cấp:**
   - Sau trận thắng **giữ nguyên HP hiện tại** (sàn `1` HP). Muốn hồi phục phải dùng đan dược, dưỡng thương (linh thạch + tuổi), tự tĩnh dưỡng chậm (tuổi), đột phá level/cảnh giới hoặc sự kiện hồi phục.
   - Tích lũy EXP, linh thạch, trang bị (`weapon`, `helm`, `ring`, `necklace`), vật phẩm và linh thú.
5. **Lên cấp & Cổng Boss (Full Cấp + Full EXP):**
   - Mỗi lần đủ `expRequired(level)` (trừ lúc bị khóa ở cổng Boss): tăng `level + 1`, cấp điểm stats tự do (không cộng vào Tư chất), **mở khóa 1 kỹ năng mới**, tăng thọ nguyên theo bảng.
   - Tại mốc cấp cuối mỗi map (`level = k * 10`, với `k = 1..10`): **bắt buộc tích lũy đủ 100% EXP** (`exp >= expRequired(k * 10)`) mới mở khóa node Boss Map `k`.
   - Thắng Boss Map `k` (`k = 1..9`): mở khóa Map `k + 1`, đột phá lên `level = k * 10 + 1`, chuyển `currentGroup = k + 1`, sinh 1–3 NPC mới cho map mới.
   - Thắng **Boss cuối tại Map 10 (`level = 100` + Full EXP)**: kết thúc thắng lợi (`victory`).

---

## 5. Mô Hình Trạng Thái Tổng Thể (`RunState`)

```ts
export type RunStatus =
  | 'playing'
  | 'victory'        // Hạ Boss cuối ở Map 10 (Lv 100 + Full EXP)
  | 'dead_battle'    // HP về 0 trong chiến đấu (hết hiệu ứng hồi sinh)
  | 'dead_old_age'   // age >= maxLifespan
  | 'peaceful';      // [Optional] Kết thúc an phận qua sự kiện đời thường

export interface RunState {
  seed: number;
  rngState: number;
  status: RunStatus;

  // Thời gian & tiến trình
  year: number;
  age: number;
  maxLifespan: number;
  currentGroup: number;        // 1..10
  level: number;               // 0..100
  realmId: number;             // 0..11 (xem bảng ở 05_CHARACTER_LEVELS_AND_STATS.md)
  exp: number;                 // EXP hiện tại trong level hiện tại
  bossGateUnlocked: boolean;   // true khi level === currentGroup*10 && exp >= expRequired(level)

  // Kinh tế & đạo đức
  spiritStones: number;        // >= 0
  karma: number;               // chỉ số ẩn nhân quả (0..100, khởi đầu 50; <50 là ma tính, >50 là chính khí)

  // Nhân vật
  startingElement: ElementId;
  innateTalentIds: string[];   // Khóa vĩnh viễn sau createRun
  baseStats: FighterStats;
  allocatedPoints: StatAllocMap;
  aptitude: number;            // Điểm Tư chất (effective clamp 0..10)
  currentHp: number;           // 1..computedMaxHp (giữ nguyên sau trận)
  currentChakra: number;

  // Kỹ năng, trang bị, linh thú
  unlockedSkillIds: string[];
  equippedSkillIds: string[];  // tối đa 6 ô (ưu tiên 1 < 2 < ... < 6)
  passiveMasteryId: string | null;
  equipment: EquipmentLoadout;
  inventory: InventoryItem[];
  pets: PetInstance[];
  activePetId: string | null;

  // Cờ truyện, sự kiện & nhiệm vụ
  flags: Record<string, boolean>;
  completedEventIds: string[];
  recentEventIdsByGroup: Record<number, string[]>; // chống lặp (window = 4)
  activeStoryChains: Record<string, number>;       // storyChainId -> nextStep
  expiredSecretRealmIds: string[];                 // đóng vĩnh viễn
  expiredInheritanceIds: string[];                 // đóng vĩnh viễn
  claimedSecretRealmIds: string[];
  claimedInheritanceIds: string[];
  activeQuests: QuestInstance[];
  completedQuestIdsThisYear: string[];

  // Thế giới hiện tại
  playerPos: { x: number; y: number };             // Tọa độ chuẩn hóa [0, 1]²
  maps: Record<number, GroupMapState>;
  pendingEncounter: PendingEncounter | null;
  reviveUsedThisRun: boolean;
  statsSummary: RunStatsSummary;                   // phục vụ thống kê & fine-tune
}
```

---

## 6. Nguyên Tắc RNG Tất Định & Quy Ước Nhãn

- **Một nguồn RNG duy nhất:** Mọi yếu tố ngẫu nhiên (sinh tọa độ 1–3 NPC/năm, chọn sự kiện từ pool, xáo thứ tự `choices`, tung xác suất `chance`, combat roll, rơi đồ, roll dòng trang bị) bắt buộc đi qua `rngState` lưu trong `RunState`. Cùng `seed` → cùng diễn biến, giúp tái lập lỗi và chạy fine-tune ổn định.
- **Quy ước ký hiệu xuyên suốt module:**
  - **`[TUNE]`**: Hằng số hoặc công thức cần kiểm định/hiệu chỉnh ở plan Fine-Tune sau (tổng hợp tại `11_FINETUNE_SYSTEM.md`).
  - **`[Optional]`**: Tính năng đề xuất mở rộng, không bắt buộc cho MVP cốt lõi (engine có thể bật/tắt bằng cấu hình).
- **Quy ước bàn giao cho agent xây Engine / UI:**
  1. Engine chỉ triển khai **Nhóm A (`#01–#11`)** dưới dạng headless pure functions (`(state, command) => { nextState, events }`).
  2. Lớp UI đọc thêm **`UI_RULES.md`** để dựng màn hình, map canvas, hit-test click, playback chiến đấu và từ điển nhãn hiển thị (`realmLabels`).
  3. Mọi trường `id` (`realmId`, `nodeId`, `eventId`, `skillId`, `itemId`, `innateId`, `petId`) giữ ổn định độc lập với ngôn ngữ hay tên gọi hiển thị.
