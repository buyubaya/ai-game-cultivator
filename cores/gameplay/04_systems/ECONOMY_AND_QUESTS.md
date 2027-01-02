# 04.3 — Kinh Tế Sinh Tồn, Hồi Phục, Cửa Hàng & Nhiệm Vụ Nhỏ (`ECONOMY_AND_QUESTS`)

> Quy định cơ chế **giữ máu sau trận**, `4` cách hồi phục HP, cấu trúc cửa hàng tại `settlement`, bế quan tu luyện (`train`) và hệ thống **nhiệm vụ nhỏ hàng năm (`mini-quests`)**.

---

## 1. Cơ Chế Giữ Máu Sau Trận & 4 Cách Hồi Phục

Sau mỗi trận thắng (và khi chuyển map mới), **lượng HP còn lại được giữ nguyên (sàn `1` HP)**. Có `4` nguồn hồi phục chính:

1. **Dưỡng thương trả phí (`paidHeal(healPct)` tại `settlement`):** Chọn nấc `healPct ∈ { 0.25, 0.50, 1.00 }`:
   ```text
   missingHp  = max(0, maxHp - currentHp)
   healAmount = min(missingHp, round(maxHp * healPct))
   healRatio  = healAmount / maxHp
   stoneCost  = max(5, ceil((18 + realmId * 8) * healRatio / 0.5)) * (1 - healCostDiscountPct / 100)
   ageCost    = min(4, max(1, ceil(healRatio * (1.6 + realmId * 0.18))))
   ```
   *(Cộng `age += ageCost`, `year += ageCost`, kiểm tra `dead_old_age`.)*
2. **Tự tĩnh dưỡng chậm (`slowRest()` — van an toàn khi hết tiền):**
   - Hồi **`20% maxHp`**, tốn **`0` linh thạch** và **`+2` năm tuổi** `[TUNE]`.
3. **Mua Đan hồi máu (`45% maxHp`) tại Cửa hàng:**
   - Tốn linh thạch theo `05_balance/TUNEABLES_AND_CURVES.md`, **không tốn năm tuổi** (ưu tiên khi tuổi cao).
4. **Đột phá `realmId` mới:**
   - Tự hồi **`35% maxHp`** và làm đầy **`100% MP`** `[TUNE]`.

---

## 2. Cửa Hàng & Bế Quan Tại `settlement`

### 2.1. Cửa hàng (`settlement`, làm mới mỗi năm khi `skipYear()`)
- `2` trang bị phù hợp `currentGroup` (không trùng).
- `1–2` sách kỹ năng chưa học (lọc theo hệ đã mở khóa).
- `1` đan hồi `45%` HP (luôn có hàng).
- `1` đan MP / thức ăn linh thú (`pet_food`).
- Mọi giá mua áp dụng `shopDiscountPct` từ Thiên Phú (**sàn `50%` giá gốc**).

### 2.2. Bế quan tu luyện (`train` tại `settlement`)
- Tốn **`+2` năm tuổi** `[TUNE]`.
- Nhận `baseExp = 1.35 * expUnit(currentGroup)` (`05_balance/TUNEABLES_AND_CURVES.md`), đi qua pipeline EXP dương.

---

## 3. Nhiệm Vụ Nhỏ Hàng Năm (`Mini-Quests`)

Mỗi năm tại `settlement`, hệ thống sinh ngẫu nhiên **`3` nhiệm vụ nhỏ** `[TUNE]` (làm mới khi `skipYear()`):

| Loại nhiệm vụ (`questType`) | Mục tiêu | Chi phí năm | Thưởng chuẩn |
| :--- | :--- | :---: | :--- |
| `hunt_npc` | Tiêu diệt `1..2` NPC trên map hiện tại | `0` năm | `EXP` vừa + `linh thạch` khá |
| `collect_material` | Thu thập/nộp vật phẩm rơi hoặc linh thạch nhỏ | `0` năm | `EXP` cao hơn săn thường |
| `patrol_escort` | Thử thách tuần tra (`reqMinBody`/`reqMinSpirit` hoặc đánh `1` trận) | `+1` năm | `EXP` cao + `linh thạch` cao + `karma` |
| `realm_errand` | Hoàn thành `1` sự kiện bất kỳ trong map | `0` năm | `linh thạch` + `pet_food` / đan hồi |

- Mỗi nhiệm vụ hoàn thành tối đa **1 lần/năm** (`completedQuestIdsThisYear`).
- Thưởng EXP & linh thạch dương đi qua pipeline thưởng chuẩn (`05_balance/TUNEABLES_AND_CURVES.md`).
- Giới hạn tối đa **`2` nhiệm vụ đang nhận đồng thời** (`activeQuests.length <= 2` `[TUNE]`).

---

## 4. Hệ Thống Tông Môn 2 Cấp & Khảo Hạch Nhập Môn

### 4.1. Phân Cấp Tông Môn (`5` Cấp Thấp + `5` Cấp Cao)
- **Trước `Lv 10` (`level < 10`):** Mọi tông môn đều bị khóa; người chơi là tán tu tự do.
- **Tông môn Cấp Thấp (`5` tông môn, yêu cầu tối thiểu `Lv 10`):**
  - Danh sách chuẩn: `sect_thuong_hoi` (Vạn Kim Thương Hội), `sect_van_lam` (Vân Lam Tông), `sect_loi_uyen` (Lôi Uyên Sơn), `sect_phu_su` (Phù Sư Công Hội), `sect_hoa_tong` (Hoa Tông).
  - Người chơi đạt `Lv 10..49` chỉ được phép tham gia khảo hạch và gia nhập nhóm **5 tông môn cấp thấp**.
- **Tông môn Cấp Cao (`5` tông môn, yêu cầu tối thiểu `Lv 50`):**
  - Danh sách chuẩn: `sect_dao_tong` (Đạo Tông), `sect_bac_linh` (Bắc Linh Viện), `sect_hon_dien` (Hồn Điện), `sect_viem_minh` (Viêm Minh), `sect_dai_thien` (Đại Thiên Cung).
  - Chỉ mở khóa khảo hạch khi nhân vật đạt **`level >= 50`**.

### 4.2. Cơ Chế Khảo Hạch Nhập Môn (Đấu Thắng Hoặc Đạt Chỉ Số)
Không thể gia nhập tông môn trực tiếp; người chơi bắt buộc vượt qua **Khảo hạch** của tông môn đó theo **1 trong 2 lối**:
1. **Kiểm tra chỉ số đạt (`attemptSectTrialByStats`):**
   - Kiểm tra đồng thời `Body >= sect.trialReq.minBody` và `Spirit >= sect.trialReq.minSpirit`.
   - Nếu đạt đủ cả hai chỉ số → vượt khảo hạch ngay lập tức và chính thức nhập môn (không cần giao chiến).
   - Nếu chưa đủ → từ chối với `REQ_BODY_TOO_LOW` / `REQ_SPIRIT_TOO_LOW`.
2. **Đấu khảo hạch (`startSectTrialCombat`):**
   - Giao chiến với **Khảo Hạch Sứ** của tông môn (hệ & sức mạnh theo tier tông môn: `Lv 10` cho cấp thấp, `Lv 50` cho cấp cao).
   - **Thắng trận:** Vượt khảo hạch và gia nhập tông môn ngay lập tức.
   - **Thua trận:** Rời khảo hạch với **`currentHp = 1`**, **giữ nguyên tông môn cũ** (nếu đang có), và ghi khóa `sectTrialCooldowns[sectId] = currentYear/age` — **chỉ được phép thử lại khảo hạch tông môn đó vào năm sau** (`TRIAL_COOLDOWN_NEXT_YEAR`).

### 4.3. Quy Tắc Rời Tông Cấp Thấp Sang Tông Cấp Cao (hoặc Đổi Tông)
- Khi vượt khảo hạch của tông môn mới trong lúc đang theo một tông môn cũ (bao gồm nâng từ tông cấp thấp `Lv 10` lên tông cấp cao `Lv 50`):
  - **Rời tông môn cũ và xóa toàn bộ điểm cống hiến (`sectContribution = 0`).**
  - **Gỡ bỏ toàn bộ buff chỉ số (`bonusStats`) của tông môn cũ** và thay bằng buff của tông môn mới.
  - Kỹ năng trấn phái đã mở khóa vĩnh viễn từ Boss tông môn cũ vẫn được giữ lại.

