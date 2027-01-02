# 06.1 — Điểm Móc Nối & Tính Năng Mở Rộng (`EXTENSION_HOOKS`)

> Quy định hợp đồng **Plugin / Extension Hooks** để thêm cơ chế mới mà **không phá vỡ** `01_core` → `05_balance`. Toàn bộ tính năng dưới đây mang trạng thái **`[Optional]`**, được bật/tắt tường minh qua `state.enabledExtensions` và lưu dữ liệu riêng tại `state.extensionState` (`01_core/CONTRACTS.md`).

---

## 1. Giao Ước Điểm Móc Nối Chính Thức (`GameplayExtensionHooks`)

Mỗi module mở rộng đăng ký một `extensionId` và chỉ chạy khi `state.enabledExtensions?.[extensionId] === true`:

```ts
export interface GameplayExtensionHooks {
  extensionId: string;

  /** Chạy cuối bước createRun (vd: khởi tạo cấp bậc Tông môn hoặc nạp buff Luân hồi) */
  onCreateRun?(state: RunState, input: CreateRunInput): RunState;

  /** Chạy cuối skipYear() hoặc khi cộng thêm n năm (vd: cột mốc tuổi, hồi phục nghề luyện đan) */
  onYearAdvance?(state: RunState, yearsElapsed: number): { nextState: RunState; triggeredEventId?: string };

  /** Chạy ở Tầng 5 trước khi áp trần cứng toàn cục (vd: cộng % chuyên môn Tông môn) */
  onStatsPipeline?(state: RunState, stats: FighterStats): FighterStats;

  /** Chạy trước khi mở trận Boss Gate (vd: Thiên kiếp trước Boss) */
  onBeforeBossGate?(state: RunState, group: number): RunState;

  /** Chạy sau khi giải quyết lựa chọn sự kiện (vd: kích hoạt kết cục peaceful) */
  onResolveChoice?(state: RunState, resolution: ChoiceResolution): RunState;

  /** Chạy khi status chuyển sang victory / dead_* / peaceful (vd: cộng điểm Luân hồi vào meta) */
  onRunEnd?(state: RunState): { metaDelta?: Record<string, number> };
}
```

> **Nguyên tắc an toàn:** Khi tất cả `enabledExtensions` đều tắt (`false` / `undefined`), vòng chơi phải vận hành đầy đủ từ `Lv 0 → Lv 100` và hoàn tất thắng/thua độc lập chỉ với `01_core` → `05_balance`.

---

## 2. Danh Mục 6 Module Mở Rộng Chuẩn (`[Optional]`)

| `extensionId` | Hook sử dụng | Cơ chế gameplay đề xuất |
| :--- | :--- | :--- |
| `ext_sects` | `onCreateRun`, `onStatsPipeline`, `onResolveChoice` | **Tông môn 2 cấp & Khảo hạch nhập môn** *(xem chi tiết ở `04_systems/ECONOMY_AND_QUESTS.md`)*: `5` tông cấp thấp (`Lv >= 10`) và `5` tông cấp cao (`Lv >= 50`). Phải thắng đấu khảo hạch hoặc đạt chỉ số `Body`/`Spirit` yêu cầu mới được nhập môn; thua đấu còn `1 HP` và chờ sang năm sau; rời tông cũ sang tông mới mất toàn bộ cống hiến & buff cũ. |
| `ext_tribulation` | `onBeforeBossGate` | **Thiên Kiếp trước Boss:** Khi đạt Full Cấp + Full EXP (`Lv 10k`), cho phép chọn *độ kiếp chuẩn* (đánh thẳng Boss) hoặc *nhập thất củng cố* (tốn năm & linh thạch đổi buff tạm cho trận Boss). |
| `ext_reincarnation` | `onCreateRun`, `onRunEnd` | **Luân Hồi / Di Sản đa kiếp:** Khi kết thúc lượt (`victory` / `dead_*`), tích lũy điểm đạo tâm vào `meta` ngoài lượt chơi để mở thêm lựa chọn Thiên Phú hoặc điểm khởi đầu ở kiếp sau. |
| `ext_age_milestones` | `onYearAdvance` | **Cột mốc suy ngẫm theo tuổi:** Tại các mốc tuổi `20, 35, 50, 100, 200, ...`, mở 1 sự kiện định hướng nhân sinh tác động nhẹ tới `karma`, `maxLifespan` hoặc cờ cốt truyện. |
| `ext_peaceful_ending` | `onResolveChoice` | **Kết cục an phận (`peaceful`):** Cho phép kết thúc sớm yên bình qua lựa chọn đời thường đặc biệt (cộng thêm tuổi và chốt `status = 'peaceful'`). |
| `ext_alchemy` | `onYearAdvance` | **Chế tạo / Luyện đan:** Kết hợp nguyên liệu rơi từ NPC/Bí cảnh để tự luyện `heal_pill` / `exp_pill` với chi phí linh thạch thấp hơn cửa hàng (tốn `+1` năm tuổi). |
