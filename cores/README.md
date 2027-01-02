# Kiến Trúc `/cores` — Nguồn Dữ Liệu Đơn & Quy Trình Cân Bằng

## 1. Cấu trúc chuẩn

```
/cores/
├── README.md                 # Tài liệu quy ước này
├── UI_THEME.md               # Quy chuẩn giao diện & Bảng Token Theme (tự sinh CSS)
├── GAMEPLAY.md               # Đặc tả cơ chế vận hành game, map, sự kiện, quy tắc
├── SKILLS.md                 # Đặc tả võ kỹ, công thức chiến đấu & bảng thông số
├── PETS.md                   # Đặc tả linh thú, 70 kỹ năng & lịch sử cân bằng
├── EQUIPMENTS.md             # Đặc tả vũ khí, mũ hộ đầu, nhẫn & dây chuyền
├── ENEMIES.md                # Đặc tả 33 enemy, 20 skill & 12 passive riêng (tự sinh TS)
├── ENEMIES_PLAN.md           # Tiến độ fine-tune từng enemy (chỉ theo dõi)
├── STORY.md                  # Kịch bản sự kiện, bí cảnh, ngoại truyện, lore
├── STORY_PLAN.md             # Kế hoạch cốt truyện tổng thể
├── SKILL_FX_TODO.md          # Tiến độ hiệu ứng kỹ năng (chỉ theo dõi mỹ thuật)
├── data/                     # Dữ liệu thuần (JSON, KHÔNG chứa code logic)
│   ├── gameplay.json         # Mốc tu vi, thọ nguyên, trọng số bản đồ, công thức nghỉ/tu luyện
│   ├── world.json            # 9 vực, kẻ địch, tông môn, bảo vật, xuất thân, shop kỹ năng
│   └── starting-elements.json# 6 hệ khởi đầu & 5 hệ mở khóa
└── fine-tunes/               # Toàn bộ script đồng bộ & cân bằng tự động
    ├── autotune.ts           # Auto-Tune kỹ năng & mô phỏng hàng loạt (dùng chung CLI & UI)
    ├── petAutotune.ts        # Auto-Tune linh thú & mô phỏng A/B (dùng chung CLI & UI)
    ├── equipmentAutotune.ts  # Auto-Tune trang bị & cân bằng 1–6 dòng thuộc tính
    ├── sync-cores.ts         # Sinh tự động theme CSS & dữ liệu TS từ /cores
    ├── run-finetunes.ts      # Chạy fine-tunes headless (skills + pets + equipments) và lưu báo cáo
    ├── check-and-run.ts      # Kiểm tra hash /cores (bỏ qua UI_THEME.md & SKILL_FX_TODO.md)
    ├── finetune-report.json  # Kết quả fine-tune gần nhất (tự sinh)
    └── .cores-state.json     # Lưu SHA-256 hash lần fine-tune gần nhất (tự sinh)
```

## 2. Nguyên tắc tách biệt

1. **Không chứa code logic trong dữ liệu `/cores`:** Mọi file `.md` và `/cores/data/*.json` chỉ chứa thông số, rules, kế hoạch, cốt truyện, cơ chế vận hành và token giao diện. Ngoại lệ duy nhất là thư mục `/cores/fine-tunes/` chứa các script fine-tunes & đồng bộ.
2. **Tách biệt hoàn toàn UI Theme:** Mọi màu sắc, phông chữ, độ mờ ảnh nền, bo góc và đổ bóng được định nghĩa trong `cores/UI_THEME.md` (khối `THEME_TOKENS_START`..`THEME_TOKENS_END`). Chạy `npm run sync:cores` (hoặc `npm run build`) sẽ tự động sinh lại `src/styles/theme.generated.css`.
3. **Chỉnh sửa gameplay chỉ cần sửa `/cores`:**
   - Tu vi, thọ nguyên, công thức hồi máu/bế quan, trọng số bản đồ → `cores/data/gameplay.json`
   - Vực, bản đồ, kẻ địch, tông môn, bảo vật, kỹ năng shop → `cores/data/world.json`
   - Hệ khởi đầu & hệ khóa → `cores/data/starting-elements.json`
   - Sự kiện, bí cảnh, ngoại truyện, lore → `cores/STORY.md` (được parse trực tiếp lúc runtime)
   - Thông số kỹ năng → `cores/SKILLS.md` (tự sinh `src/data/generated/skills.generated.ts`)
   - Thông số linh thú → `cores/PETS.md` (tự sinh `src/data/generated/pets.generated.ts`)
   - Thông số trang bị → `cores/EQUIPMENTS.md` (tự sinh `src/data/generated/equipments.generated.ts`)
   - Thông số enemy → `cores/ENEMIES.md` (tự sinh `src/data/generated/enemies.generated.ts`, fine-tune riêng bằng `npm run finetune:enemies -- --report` hoặc `--all --write`)
   - Giao diện / Theme → `cores/UI_THEME.md` (tự sinh `src/styles/theme.generated.css`)

## 3. Quy tắc chạy lại Fine-Tunes

- **Mỗi khi cập nhật BẤT KỲ file nào trong `/cores` NGOẠI TRỪ `UI_THEME.md` (và `SKILL_FX_TODO.md`)**, bắt buộc chạy:
  ```bash
  npm run finetune:check
  ```
- Script này luôn chạy `sync:cores` trước, sau đó kiểm tra SHA-256 của toàn bộ file lõi (trừ `UI_THEME.md` & `SKILL_FX_TODO.md`). Nếu có thay đổi, nó sẽ tự động chạy lại cả Skill Auto-Tune và Pet Auto-Tune và ghi kết quả vào `cores/fine-tunes/finetune-report.json`.
- Khi **chỉ sửa `cores/UI_THEME.md`**, chỉ cần chạy `npm run sync:cores` — fine-tunes sẽ được bỏ qua tự động.
