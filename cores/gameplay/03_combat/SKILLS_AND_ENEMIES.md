# 03.4 — Kỹ Năng Người Chơi, Mở Khóa Theo Level & Đặc Tả Quái/Boss (`SKILLS_AND_ENEMIES`)

> Đặc tả hệ kỹ năng người chơi (tinh thông hệ, 6 hệ khởi đầu + 5 nhánh mở khóa, quy tắc mỗi lên level mở khóa 1 kỹ năng, 6 ô ưu tiên) và cơ chế AI / tài nguyên / bị động của Quái thường, Tinh anh & Boss.

---

## 1. Tinh Thông Hệ & 6 Hệ Khởi Đầu / 5 Nhóm Mở Khóa

- **10 Tinh thông hệ (`PASSIVES`):** Khi bật `applyPassiveMasteryBonus = true`, kỹ năng cùng hệ nhận thêm **`+5%` sát thương thô** `[TUNE]`:
  `p_fire`, `p_water`, `p_earth`, `p_lightning`, `p_wind`, `p_body`, `p_tool`, `p_seal`, `p_illusion`, `p_healing`.
- **6 hệ khởi đầu (`StarterElementId` từ `data/starting-elements.json`):** `fire`, `water`, `earth`, `lightning`, `wind`, `body` (lúc `Lv 0` chọn `1` hệ và `1` kỹ năng bậc `1`).
- **5 nhóm mở khóa dần:** `tool` (nhẫn cụ), `seal` (phong ấn), `illusion` (ảo thuật), `healing` (y thuật), `scroll` (quyển trục cấm thuật — nhận từ sự kiện/bí cảnh/truyền thừa/tông môn).

---

## 2. Quy Tắc "Mỗi Lên Level Mở Khóa 1 Kỹ Năng"

Mỗi khi tăng từ `level - 1 → level` (`Lv 1 .. 100`), engine gọi `unlockSkillForLevel(state)`:
1. Lọc danh sách kỹ năng chưa mở khóa thỏa điều kiện hệ hiện tại (`startingElement` hoặc nhóm đã mở khóa) và bậc kỹ năng `tier <= ceil(level / 15)` `[TUNE]`.
2. Nếu còn kỹ năng chưa học → chọn `1` kỹ năng mới (ưu tiên kỹ năng cùng hệ trước, sau đó tới kỹ năng bổ trợ/trung tính; dùng `rngState` nếu nhiều ứng viên đồng hạng) và thêm vào `unlockedSkillIds`.
3. **Khi toàn bộ bộ kỹ năng gốc đã mở hết (giai đoạn cấp cao):** Chuyển sang nâng bậc thông thạo (`state.skillMasteryRank += 1`, mỗi bậc tăng nhẹ `+2%` uy lực/tỉ lệ kích hoạt với trần `cap` `[TUNE]`) hoặc mở kỹ năng mới khi kho kỹ năng được bổ sung.

**Trang bị ra trận (`equippedSkillIds`):**
- Chọn tối đa **`6` kỹ năng** vào `equippedSkillIds[0..5]`.
- Thứ tự mảng `0..5` (ô `1..6`) quyết định **độ ưu tiên kích hoạt (`1 < 2 < … < 6`)** trong `03_combat/COMBAT_ENGINE.md`.
- Chỉ được đổi bộ kỹ năng trang bị ngoài chiến đấu.

---

## 3. Đặc Tả Quái Vật, Tinh Anh & Boss (`ENEMIES.md`)

- **3 hạng đối thủ (`enemyRank`):** `normal`, `elite`, `boss`.
- **10 hệ enemy:** `fire`, `water`, `earth`, `lightning`, `wind`, `body`, `tool`, `seal`, `illusion`, `healing`.
- **Hệ kỹ năng riêng (không dùng bảng kỹ năng người chơi):**
  - `trigger`: `'active'` (chủ động theo lượt) hoặc `'reactive'` (phản đòn khi bị đánh).
  - **Mana là tài nguyên thật:** Mọi skill enemy đều trừ `manaCost`. Không đủ MP → buộc đánh thường. Hồi **`+8% maxChakra`** đầu lượt và thêm **`+4%`** khi đánh thường.
  - **Hiệu ứng hỗ trợ:** `burn`, `poison`, `armorBreak`, `stun`, `slow`, `lifesteal`, `heal`, `shield`, `dodgeDown`, `seal`.
- **Hệ bị động (`passive`):** `normal` có `0..1`, `elite` có `1`, `boss` có `1..2` passive trong bộ:
  `dodgeUp`, `critUp`, `atkUp`, `hpUp`, `armorUp`, `lifesteal`, `damageReduction`, `manaRegen`, `thorns`, `antiCritUp`, `speedUp`, `shieldStart`.
- **Công thức scale chỉ số theo `currentGroup` / `level`:** Xem bảng hệ số chuẩn tại `05_balance/TUNEABLES_AND_CURVES.md`.
