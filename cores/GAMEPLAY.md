GAMEPLAY — Cơ chế game, sự kiện theo năm/vực và mạng liên kết lựa chọn
Tài liệu gameplay độc lập cho Vũ Động Càn Khôn — Nghịch Thiên Hành (text-based roguelike, giao thoa ba bộ truyện: Vũ Động Càn Khôn, Đấu Phá Thương Khung, Đại Chúa Tể). Toàn bộ nội dung truyện nằm trong STORY.md; tài liệu này mô tả cách chúng vận hành và cách chúng liên kết với nhau. Số liệu lấy từ gói xuất vu_dong_cot_truyen.json (47 kỳ ngộ, 11 bí cảnh, 8 sự kiện điều kiện, 7 ngoại truyện / 18 bước, 24 lore, 9 vực, 61 kẻ địch, 39 bảo vật, 66 kỹ năng).

1. Tổng quan vòng chơi
Mỗi lượt chơi bắt đầu với 1 hệ tu luyện (10 hệ chiến đấu + Bị động), tự chọn **1 chiêu khởi đầu** (bậc 1 phù hợp hệ), phân bổ **25 điểm tự do** (Công / HP / Giáp / Thần thức / **Tư chất tối đa 10**), và seed ngẫu nhiên (`Math.floor(Math.random()*1_000_000)+1`) → cùng một màn hình nhưng mỗi lần chơi là một thế giới khác nhau. *(Bỏ hệ thống Xuất thân — mọi nhân vật khởi đầu cùng một nền tảng chuẩn.)*
Hành trình đi qua 9 vực theo thứ tự cố định (Viêm Thành ngoại vi → … → Đại Thiên Thế Giới), mỗi vực 5–7 tầng (layers). Hết vực 8 là trận cuối với Tà Thần (e_final).
Trạng thái lượt chơi được lưu tự động trong localStorage khoá vdck_roguelike_run_v1; thống kê nhiều lượt (số lượt, cảnh giới cao nhất, số lần thắng) lưu ở vdck_roguelike_meta_v1. Không có tài khoản, không cần mạng; tải lại trang là chơi tiếp.
Trạng thái kết thúc (status + cause):
victory / slain — hạ Tà Thần ở trận cuối (hoặc kết thúc sau khi hoàn thành mọi vực).
dead / battle — máu về 0 trong chiến đấu.
dead / old_age — tuổi chạm thọ nguyên.
peaceful / peaceful — chọn lựa chọn “sống an phận” (ending: peaceful) trong sự kiện đời thường.
1.1 Thời gian & tuổi
Sự kiện thời gian	Tuổi tăng
Qua 1 tầng (advance)	+1
Sang vực mới	+2 *(KHÔNG còn tự hồi 20% HP — giữ nguyên máu hiện tại)*
Bế quan tu luyện ở hang đá (train)	+2 (đổi lại +35 tu vi)
Dưỡng thương hồi máu (paid heal)	+1 đến +3 tuổi kèm chi phí linh thạch *(xem mục 5.1)*
Tự tĩnh dưỡng chậm (không tốn đá)	+2 tuổi (chỉ hồi 20% HP tối đa)
Lựa chọn sự kiện có age:	± theo giá trị (dương = năm trôi qua, âm = mất thọ)
Lựa chọn ending: peaceful	+36 đến +48 tuổi rồi kết thúc lượt chơi
Thọ nguyên = **80 tuổi gốc** + REALM_LIFESPAN[cảnh giới], với REALM_LIFESPAN = [0, 30, 80, 150, 260, 400, 600, 900, 1400, 2000, 3000]. (Không còn thọ gốc khác nhau theo xuất thân.)
Chỉ số khởi đầu chuẩn (nền 100ms combat): `atkMin 52 / atkMax 65 / maxHp 270 / maxChakra 350 / armor 45`, `50` linh thạch, **25 điểm tự do** (Công, HP, Giáp, Thần thức, **Tư chất** — tối đa 10 điểm, chỉ được cộng 1 lần lúc tạo nhân vật), **1 chiêu khởi đầu tự chọn** (bậc 1, không ép mặc định theo hệ).
Mỗi lần đột phá cảnh giới: thọ nguyên tăng, hồi 35% sinh lực, đầy nguyên lực, mở kỹ năng mới của hệ theo cảnh giới.
Tuổi ≥ thọ nguyên → chết già (old_age), log “Thọ nguyên … đã cạn”.
2. Bản đồ & cách sự kiện xuất hiện
2.1 Cấu trúc một tầng
Mỗi tầng có 3 nút (trừ tầng thủ lĩnh chỉ có 1 nút boss).
Tầng 0 cố định: Trận đánh — Sự kiện — Trận đánh. Nút sự kiện ở tầng 0 lấy từ kho region.events của vực.
Tầng giữa (1 … layers−2): mỗi nút rút theo trọng số:
Nút	Trọng số	Ghi chú
Trận đánh thường (battle)	36	chọn ngẫu nhiên 1 kẻ địch trong region.enemies
Sự kiện (event)	20	chọn ngẫu nhiên từ pool sự kiện của vực (xem 2.3)
Bí cảnh (bicanh)	14	chỉ bí cảnh của vực đang mở / đã hồi xong; nếu không còn thì thay bằng trận đánh
Cửa hàng (shop)	9	2 bảo vật + 2 kỹ năng + đan hồi 45%
Tĩnh tu (rest)	9	dưỡng thương (linh thạch + tuổi) hoặc tự dưỡng chậm (20% HP, +2 tuổi) / luyện +35 EXP +2 tuổi / luyện phù 12–25 linh thạch
Tinh anh (elite)	10	chỉ từ tầng 2; chọn ngẫu nhiên trong region.elites
Tầng thủ lĩnh (tầng cuối vực): 1 nút duy nhất — thủ lĩnh của vực (vực 8: “Tà Thần”).
2.2 Ai quyết định sự kiện xuất hiện?
Vực quyết định kho sự kiện. Mỗi vực đăng ký danh sách events riêng (8–12 mục). Sự kiện chỉ ra ở vực có nó trong danh sách → không bao giờ gặp “Hải tặc đòi tiền” ở Đại Hoang, hay “Thạch Phù” ở Đại Thiên Thế Giới. Các sự kiện dùng chung (ev_tong_mon, ev_thuong_hoi, ev_vien_co_bi_thuoc, ev_cho_ma, ev_ma_dao, ev_ban_dao, ev_cuu_nguoi, ev_tong_mon_chon, ev_dptk_di_hoa, ev_dct_muc_vuc, ev_vdck_dai_thien) xuất hiện ở nhiều vực nhưng vẫn nằm trong danh sách của từng vực.
Trọng số nút quyết định tần suất. Nút sự kiện chiếm 20/98 (~20%) ở tầng giữa, cộng nút tầng 0 luôn có 1 sự kiện. Trong cùng vực, mỗi sự kiện trong pool có xác suất ngang nhau (pick đồng đều trên pool).
Cửa sổ chống lặp quyết định thứ tự. recentEvents ghi 4 sự kiện gần nhất thuộc vực hiện tại; eventPoolFor() loại các id này khỏi pool khi sinh bản đồ mới và khi mở sự kiện. Nếu đã gặp hết (pool rỗng sau khi lọc), hệ thống quay về toàn bộ danh sách vực để không bị kẹt.
Bí cảnh có thời hạn riêng. Mỗi bí cảnh có ttl (2–3 tầng) và cooldown (8–30 tầng). Khi xuất hiện: until = step + ttl. step tăng 1 mỗi tầng đi qua (và +1 khi sang vực). Hết hạn → đóng, nextAt = step + cooldown; chỉ mở lại khi step ≥ nextAt. Bấm vào nút bí cảnh đã hết hạn → bị chặn, log “Cấm địa đã khép lại từ lâu, chỉ còn lại một khoảng đất trống.”, bản đồ làm mới.
Điều kiện lựa chọn quyết định nội dung có mở hay không (xem 3.3): lựa chọn có req* bị khoá sẽ hiển thị lý do thay vì cho chọn.
2.3 Sự kiện ra “ngẫu nhiên nhưng vẫn theo cốt truyện, theo map”
Theo cốt truyện: mỗi vực là một chặng của hành trình (Viêm Thành → Lôi Uyên → Đại Hoang → Loạn Ma Hải → Yêu Vực → Dị Ma → Gia Mã → Bắc Linh → Đại Thiên). Kho sự kiện của vực chỉ gồm các sự kiện hợp bối cảnh chặng đó; ngoại truyện chỉ mở từ đúng sự kiện mở khoá của nó (startStory), và các bước ngoại truyện chỉ xuất hiện theo chuỗi, không chen ngẫu nhiên vào bản đồ.
Theo map: sự kiện chỉ được rút từ region.events — thay đổi vực là thay đổi kho. Bí cảnh cũng thuộc từng vực.
Ngẫu nhiên: (a) pool sự kiện được lọc bởi cửa sổ 4 sự kiện gần nhất; (b) thứ tự các lựa chọn trong mỗi sự kiện bị xáo trộn bằng RNG có seed (Fisher–Yates); © kết quả rủi ro tung xác suất tại thời điểm chọn.
Cùng seed = cùng thế giới: toàn bộ RNG đi qua một bộ sinh số duy nhất lưu trong state.rng, nên tái lập được để test và để “chơi lại cùng số phận” nếu muốn.
2.4 Chống học thuộc lòng & nguyên tắc hiển thị lựa chọn (Fine-tune UI)
Khi mở sự kiện/bí cảnh (chooseNode) hoặc mở bước ngoại truyện (showPendingStory), hàm openEventShuffled() tạo bản sao sự kiện với choices đã xáo bằng shuffle(rng, choices) — không sửa dữ liệu gốc, không làm mất lựa chọn, không nhân đôi.
Hiển thị gọn theo hàng: các lựa chọn xếp thành **từng hàng ngang nhỏ gọn** (list row, không dùng thẻ lớn).
**Ẩn hoàn toàn thông tin thưởng/phạt trước khi chọn**: KHÔNG hiển thị `pros`, `cons`, `hint` tiết lộ thưởng/phạt, `exp`/`stones`/`hp`/`artifact`/`skill`, xác suất `chance`, hay hình phạt `fail*`. Người chơi chỉ thấy **nội dung hành động** (và lý do bị khóa nếu thiếu `req*`). Toàn bộ kết quả/thay đổi chỉ số chỉ được tiết lộ sau khi đã bấm chọn.
Lựa chọn bị khoá vẫn giữ nguyên nhãn và lý do khoá sau khi xáo (chỉ đổi vị trí).
Thứ tự xáo phụ thuộc seed; cùng seed cho cùng thứ tự, seed khác cho thứ tự khác.
*(Ghi chú tham khảo UI — không phải gameplay: có thể tham khảo bố cục tối giản, danh sách lựa chọn gọn theo hàng tại `https://van-kiep-tu-tien.vuhaiquan2k1.workers.dev/`.)*

🆕 2.5 Bản đồ thế giới (dựa theo cốt truyện — cố định + biến thiên, di chuyển kiểu Heroes III, vùng quan sát 10 ô) — [MỚI CẬP NHẬT 2026-12-30]
Ngoài luồng tầng hiện có, mỗi lượt chơi sở hữu một bản đồ thế giới chung lưới 13×13 = 169 ô (`WorldMapState` trong `state.worldMap`), hiển thị bằng canvas hoặc lưới ô. Bố cục không phải lưới 10×10 cố định mà dựng theo hành trình cốt truyện qua 9 vực (`REGION_ANCHORS`, `src/data/worldMap.ts`): 9 thủ phủ nối nhau theo lộ trình uốn lượn từ Viêm Thành ngoại vi (góc dưới–trái) → Lôi Uyên Sơn → Đại Hoang → Loạn Ma Hải → Yêu Vực → Dị Ma Vực → Gia Mã Đế Quốc → Bắc Linh Viện → Đại Thiên Thế Giới · Thương Khung Bảng (giữa bản đồ). Mỗi ô thuộc vực gần thủ phủ nhất (khoảng cách Manhattan, hoà thì chọn vực số nhỏ hơn). Bản đồ gồm hai lớp tách biệt:

- **Lớp cố định (luôn giống nhau mọi lượt, mọi seed) — `src/data/worldMap.ts`:**
  - 9 vực theo cốt truyện, mỗi vực có đúng 1 thủ phủ (`capital`, chính là ô neo `REGION_ANCHORS`), 1 thị trấn (`town`) và 1 tông môn (`sect`, gắn `SECTS`: Đạo Tông, Lôi Uyên Sơn, Âm Khôi Tông, Vạn Kim Thương Hội, Yêu Thú Vương Đình, Hồn Điện, Vân Lam Tông, Bắc Linh Viện, Đại Thiên Cung) trên các ô riêng.
  - Địa hình cố định theo chất vực trong truyện: Viêm Thành (đồng bằng/rừng), Lôi Uyên (núi dày), Đại Hoang (hoang mạc/tàn tích), Loạn Ma Hải (đầm lầy), Yêu Vực (rừng/núi), Dị Ma Vực (tàn tích/đầm lầy), Gia Mã (đồng bằng/rừng), Bắc Linh (rừng/núi), Đại Thiên (tàn tích/núi). Chi phí di chuyển: đồng bằng/thành thị/tông môn 1, rừng/hoang mạc/tàn tích 2, núi/đầm lầy 3.
  - 9 cấm địa (`forbidden`, không thể tới) và các đoạn sông (`river`, không thể đi) ngắn không làm đứt đường giữa các vực; tìm đường luôn vòng tránh các ô này.
  - 9 tông môn cố định gắn với `SECTS`; ghé vào ô tông môn khi đủ cảnh giới `realmReq` sẽ bái nhập và nhận `bonusStats` + `lore`.
  - Mỗi vực có một ô xuất phát hợp lệ (`REGION_START_TILES` — thủ phủ của vực đó).

- **Lớp biến thiên (thay đổi theo thời gian, làm mới theo seed + step) — `src/engine/worldMap.ts`:**
  - 13 loại thực thể sinh ngẫu nhiên có trọng số theo địa hình (`TERRAIN_ENTITY_WEIGHTS`) và theo vực: `bicanh` (trỏ vào `region.bicanh`), `inheritance` (truyền thừa kèm bảo vật/kỹ năng), `event` (trỏ `region.events`), `quest`, `monster` (`region.enemies`), `elite` (`region.elites`), `spirit_stone` (linh thạch), `herb` (linh thảo), `spirit_beast` (linh thú từ `PET_SPECIES`), `technique` (công pháp/võ học), `artifact` (bảo vật hợp vực), `trap` (cạm bẫy), `bandit` (cướp đường).
  - Mỗi thực thể có hạn sống riêng (`WORLD_ENTITY_TTL`, 5–12 step) và bị dọn khi hết hạn; `refreshWorldMap()` xóa sạch thực thể cũ, tăng `refreshCount`, rồi sinh lại bố cục mới (cùng seed → cùng bố cục; khác seed → khác bố cục).
  - Giới hạn mật độ theo loại (`WORLD_ENTITY_QUOTA`, `WORLD_ENTITY_CAPS`) để bản đồ không quá dày hay kẹt.
  - Trên hoang mạc, một số thực thể ẩn (bí cảnh/truyền thừa/quest/bảo vật/cạm bẫy hoặc quái/cướp) chỉ lộ ra khi người chơi bước vào ô đó với tỉ lệ `HIDDEN_TRIGGER_CHANCE = 0.55`.

- **Vùng quan sát 10 ô (fog of war — có thể fine-tune sau) — `WORLD_VISION_TILES = 10`:**
  - Không hiển thị toàn bộ 169 ô lên màn hình. `getVisibleTiles(state, playerTileId, vision)` chỉ trả về ô người chơi + `vision` ô gần nhất theo khoảng cách Manhattan (mặc định 10; sắp xếp theo khoảng cách, hoà thì theo `y` tăng dần rồi `x` tăng dần) cộng các ô đã từng lộ diện.
  - `getVisibleEntities()` lọc thực thể chỉ còn nằm trên ô đang nhìn thấy; `getHiddenTileIds()` trả về phần còn chìm trong sương.
  - Khi người chơi đi qua từng ô (dù chỉ 1 click), mỗi ô trên đường đi đều mở rộng vùng đã khám phá và cộng dồn vào `discoveredTileIds` (sương không bao giờ phủ lại ô cũ). Ô xuất phát khi tạo bản đồ đã mở sẵn 10 ô kế cận.
  - Vì mỗi lần đi mở thêm 10 ô quanh từng bước, các ô khác dần được “fill” khi vào vùng quan sát của nhân vật; tham số `vision` truyền được vào `getVisibleTiles`/`updateDiscovery` để tinh chỉnh sau.

- **Xuất phát & di chuyển:**
  - `createNewRun({ startRegionIndex?, startTileId? })` cho phép chọn hoặc random bất kỳ vực nào (0–8) hoặc một ô hợp lệ cụ thể; mặc định giữ tương thích với UI cũ.
  - `travelToTile(state, tileId, storyData)` hiện thực kiểu Heroes III: người chơi chỉ cần click một lần vào ô đích, hệ thống tính đường đi ngắn nhất theo chi phí địa hình (`findPath` — Dijkstra 4 hướng), đi hết đường và dừng lại ngay khi gặp thực thể/gặp gỡ đầu tiên.
  - Mỗi 5 chi phí di chuyển trừ 1 tuổi (`WORLD_MOVE_COST_PER_AGE = 5`); tới vùng mới tự mở lore vực đó; không thể di chuyển khi đang có sự kiện/trận đấu/cửa hàng/tĩnh tu chưa xử lý.
  - Kết quả gặp gỡ được nối thẳng vào state sẵn có: battle → `activeBattle` (`nodeId` `wm:*`), event/bicanh → `activeEvent`, thành thị → `activeShop`, thị trấn → `activeRest`; tài nguyên/cạm bẫy/truyền thừa/linh thú/công pháp/bảo vật/quest/tông môn áp dụng ngay và hiển thị qua `activeEventResult`. Sau khi xử lý xong, `advanceLayer` chỉ tăng step/tuổi trên bản đồ thế giới chứ không đẩy chuỗi vực.

🆕 **Ghi chú tích hợp cho agent UI (bản cập nhật 2026-12-30) — không sửa gameplay, chỉ nối vào màn hình:**
- Trường state mới (đều optional, giữ tương thích state cũ): `RoguelikeRunState.worldMap?: WorldMapState`, `playerTileId?: string`, `startRegionIndex?: number`; `WorldMapState` có `tiles: WorldTile[]`, `entities: WorldEntity[]`, `discoveredTileIds: string[]`, `step: number`, `refreshCount: number`, `width: 13`, `height: 13`.
- API bản đồ cố định (`src/data/worldMap.ts`): `WORLD_MAP_WIDTH/HEIGHT` (13), `FIXED_WORLD_TILES` (169 ô), `TILE_BY_ID`, `tileIdOf(x, y)`, `parseTileId(id)`, `REGION_ANCHORS`, `REGION_START_TILES` (ô xuất phát từng vực = thủ phủ), `SECT_TILE_PLACEMENT`, `regionIndexAt(x, y)`, `anchorForRegion(r)`.
- API engine (`src/engine/worldMap.ts`): `WORLD_VISION_TILES = 10`; `getVisibleTiles(state, playerTileId, vision?)` → danh sách ô được vẽ; `getVisibleEntities(state, playerTileId, vision?)` → chỉ thực thể trên ô đang thấy; `getHiddenTileIds(state, playerTileId, vision?)` → các ô còn sương (UI phủ tối/ẩn); `updateDiscovery(state, playerTileId, vision?)` → cập nhật `discoveredTileIds`; `revealTilesAround(state, centerTileId, vision?)`; `findPath` + `travelToTile(state, tileId, storyData)` cho click 1 lần; `refreshWorldMap()` làm mới lớp biến thiên.
- Luồng UI gợi ý: vẽ ô theo `getVisibleTiles` (ô chưa khám phá dùng `getHiddenTileIds` để phủ mờ), vẽ thực thể theo `getVisibleEntities`, click ô đích → gọi `travelToTile`; state trả về đã tự mở `activeBattle`/`activeEvent`/`activeShop`/`activeRest` như cũ nên không cần thêm màn hình mới.
- Tham số tinh chỉnh: `vision` (mặc định 10 ô gần nhất) truyền được vào `getVisibleTiles`/`getVisibleEntities`/`getHiddenTileIds`/`updateDiscovery`/`revealTilesAround` để fine-tune sau mà không sửa dữ liệu bản đồ.
3. Sự kiện: dữ liệu, điều kiện, ảnh hưởng
3.1 Cấu trúc một sự kiện
## event ev_thach_phu        (hoặc ## bicanh bc_...)
title: Thạch Phù trong hang núi
text: Một đoạn mô tả ngắn (1–2 câu).
chain: story_x              (tuỳ chọn — thuộc ngoại truyện nào)
chainStep: 2                (tuỳ chọn — bước thứ mấy)
ttl: 3 / cooldown: 16       (chỉ bí cảnh)
choice: <nhãn lựa chọn>
hint: <gợi ý ngắn>
pros: <ưu điểm 1>; <ưu điểm 2>
cons: <nhược điểm 1>
reqFlag / reqKarmaMin / reqKarmaMax / reqRealmMin / reqElement / reqBody / reqSpirit: <điều kiện>
outcome: <mô tả kết quả>
exp / stones / hp / hpPct / nlPct / karma / artifact / skill / fight / fightExp / fightStones / fightArtifact / flags / startStory / lore / age / ending: <giá trị>
chance: 0.7                (nếu <1 BẮT BUỘC có fail:)
fail: <mô tả thất bại>
failHp / failStones / failExp: <phạt khi thất bại>
3.2 Từng lựa chọn ảnh hưởng nhân vật ra sao
Khi người chơi chọn một lựa chọn (resolveEvent):

Kiểm tra điều kiện (checkRequirement). Thiếu → hiện “Không thể chọn: <lý do>”, không áp dụng gì.
Tung xác suất nếu chance < 1: `finalChance = min(0.95, chance + spiritEventBonus(Thần thức))`. Nếu `rand(rng) > finalChance` → thất bại, dùng khối fail (thường chỉ trừ HP/linh thạch/EXP); ngược lại dùng outcome chính. *(Xem công thức Thần thức ở 3.3.)*
Áp dụng hiệu ứng (theo thứ tự trong resolveEvent):
Trường	Ý nghĩa với nhân vật
exp	cộng tu vi dương đã nhân hệ số **Tư chất** (`round(baseExp × aptitudeExpMult)`, xem 3.3.1); đủ mốc → đột phá cảnh giới, hồi 35% HP, đầy NL, mở kỹ năng mới *(không nhân hệ số khi bị trừ EXP)*
stones	cộng/trừ linh thạch (không cho âm; tối thiểu 0)
hp	cộng/trừ sinh lực trực tiếp; luôn giữ tối thiểu 1 HP (không sự kiện nào giết ngay)
hpPct	hồi theo % sinh lực tối đa
nlPct	hồi theo % nguyên lực tối đa
karma	cộng/trừ nhân quả (−5…+3). Karma ảnh hưởng lựa chọn reqKarmaMin/Max, hiển thị trong Sổ tay, và là “bộ nhớ đạo đức” của lượt chơi
flags	ghi cờ (vd ma_seed, wolf_deal, hoa_saved…). Cờ là khoá mở lựa chọn reqFlag hoặc điều kiện tương lai; được hiển thị ở Sổ tay
lore	mở một mục Sổ tay thế giới
artifact	nhận bảo vật (nếu chưa có)
skill	học kỹ năng
startStory	mở ngoại truyện: sau khi đóng kết quả sự kiện, bước 1 của chuỗi được mở ngay (showPendingStory)
age	thời gian trôi (dương) hoặc mất thọ (âm)
ending: peaceful	đặt pendingEnding; sau khi đóng kết quả, lượt chơi kết thúc bình yên
fight	vào chiến đấu với kẻ địch chỉ định (fromEvent: true — không thể bỏ chạy); thắng nhận fightReward hoặc thưởng mặc định của kẻ địch
chance + fail	rủi ro: thất bại chỉ chịu phạt fail*, không nhận thưởng chính
Liên kết chuỗi: nếu sự kiện thuộc ngoại truyện (chain/chainStep) và không thất bại → tự động gọi advanceStory() mở bước kế tiếp hoặc trao thưởng hoàn thành.
Chiến đấu từ sự kiện: thắng → nhận thưởng trận và quay lại tiến trình; thua → chết (dead/battle); rút lui bị chặn (fromEvent) nên chỉ có thắng hoặc chết.
3.3 Điều kiện khoá lựa chọn
Cú pháp	Kiểm tra gì	Lý do hiện khi thiếu
reqFlag: <cờ>	flags[flag] === true	“Chưa hội đủ duyên cớ”
reqKarmaMin: n	karma ≥ n	“Cần nhân quả ≥ n”
reqKarmaMax: n	karma ≤ n	“Chỉ kẻ tâm đã vấy đục mới mở được (nhân quả ≤ n)”
reqRealmMin: n	realm ≥ n	“Cần cảnh giới <tên cảnh giới>”
reqElement: <hệ>	đúng hệ tu luyện	“Chỉ tu sĩ hệ này mới làm được”
reqBody: n	Thể chất ≥ n	“Cần thể chất ≥ n (hiện X)”
reqSpirit: n	Thần thức ≥ n	“Cần thần thức ≥ n (hiện X)”

3.3.1 Công thức fine-tune Thể chất & Thần thức (V2 — nền 100ms combat: ATK 52–65, HP 270, Giáp 45, NL 350; tăng mỗi cảnh giới +19/+23 Công, +75 HP, +14 Giáp, +35 NL)

**Thể chất (Body)** — **không còn là điểm cộng tay riêng**, được tính hoàn toàn từ **Sức mạnh (Công TB), Máu (HP tối đa), Giáp (Thủ)** và Cảnh giới (đã cân lại sau mô phỏng V2):
- `atkAvg = (atkMin + atkMax) / 2`
- `Thể chất = round(atkAvg × 0.10 + maxHp / 210 + armor / 16 + realmIndex × 0.8)`
- Đối chiếu ngưỡng thực tế (build cân bằng `6C/6M/5G/4TT/4TC`):
  - Cảnh giới 0: **11–13** (gốc `58.5/270/45` chưa cộng điểm ≈ **10**)
  - Cảnh giới 2: **21** (gần ngưỡng *Thú Chiến Vực* `22`)
  - Cảnh giới 5: **32** (gần ngưỡng *Ma Ngục* `34` khi có thêm bảo vật)
  - Cảnh giới 7: **39** (qua ngưỡng *Linh Lộ Đỉnh* `38`)
  - Cảnh giới 8: **43** (chạm *Thương Khung Bảng* `46` khi có thêm bảo vật/tông môn)

**Thần thức (Spirit)** — **đã nerf nhẹ** để giữ thế đánh đổi rõ rệt (*Công/Máu/Giáp cao = mất ít máu, tu vi & tỉ lệ bí cảnh thấp; Thần thức/Tư chất cao = tu vi & tỉ lệ bí cảnh cao, nhưng đánh quái mất máu nhiều hơn nhiều*):
- `Thần thức = round(10 + spiritPoints + realmIndex × 3 + artifactSpiritBonus)`
- **Không cộng Công, HP hay Giáp** — dồn từ **10 điểm trở lên** vào Thần thức (hoặc Tư chất) sẽ làm giảm rõ khả năng chịu đòn và sát thương, dẫn tới đánh quái lâu hơn và mất máu nhiều hơn sau mỗi trận.
- **3 tác dụng thực tế (sau khi nerf):**
  1. **Tăng Mana (NL / Chakra) tối đa (giảm 50% so với bản trước):** `maxChakra = 350 + spiritPoints × 6 + realmIndex × 35 + bonusKhác` (mỗi +1 điểm Thần thức chỉ tăng **+6 NL tối đa**, thay vì +12).
  2. **Tăng tỉ lệ thành công / kích hoạt hiệu ứng kỹ năng trong chiến đấu (giảm từ +18% xuống +12%):**
     - `spiritSkillBonusPct = min(12, floor(max(0, Thần thức - 10) × 0.35))` (%) — khoảng **+3 Thần thức** vượt mốc 10 mới tăng **+1%**, tối đa **+12%** (trần tổng sau cộng: **95%**).
  3. **Tăng tỉ lệ thành công của sự kiện / bí cảnh / truyền thừa (`chance < 1`, giảm từ +20% xuống +15%):**
     - `spiritEventBonus = min(0.15, max(0, Thần thức - 10) × 0.005)` — mỗi **+10 Thần thức** vượt mốc 10 tăng **+5%**, tối đa **+15%**.
     - Xác suất cuối cùng: `finalChance = min(0.95, baseChance + spiritEventBonus)` (luôn giữ tối thiểu **5% rủi ro**).
- Đối chiếu thực tế:
  - Cảnh giới 0 gốc: **10** (`350 NL`, `+0%` skill, `+0%` sự kiện)
  - Cảnh giới 0 +10 điểm Thần thức: **20** (`410 NL`, `+3%` skill, `+5%` sự kiện — mở sớm *Viễn Cổ Bí Tàng* 18 & *Phù Sư Tháp* 20, nhưng hụt ~10 điểm Công/Máu/Giáp nên mất máu nhiều hơn hẳn khi đánh quái)
  - Cảnh giới 0 +25 điểm Thần thức: **35** (`500 NL`, `+8%` skill, `+12.5%` sự kiện — đánh Boss đầu game gần như phải dựa vào hồi phục/tránh trận)
  - Cảnh giới 5 (+6 điểm): **31** (`+7%` skill, `+10.5%` sự kiện — đạt *Thái Cổ Chiến Trường* 30)
  - Cảnh giới 8 (+12 điểm): **46** (`+12%` skill, `+15%` sự kiện — đạt *Thương Khung Bảng* 46)

**Tư chất (Aptitude)** — tốc độ hấp thu tu vi (EXP), **khóa trần hiệu quả ở 10 điểm**:
- **Quy tắc cộng điểm:** chỉ được phân bổ **1 lần duy nhất lúc vào game** (từ quỹ 25 điểm tự do, tối đa 10 điểm). **Không thể tăng khi lên cấp / đột phá cảnh giới.**
- **Cách cải thiện về sau:** chỉ có thể tăng thông qua **sự kiện hiếm, bí cảnh, truyền thừa, hoặc bí pháp** (vd. rửa tủy, dị bảo cải tạo căn cốt).
- **Trần hiệu quả cứng:** `effectiveAptitude = clamp(aptitude, 0, 10)` — dù sở hữu **11 điểm trở lên**, tác dụng vẫn chỉ tính bằng **10 điểm** (UI hiển thị trạng thái đã đạt trần `10/10`).
- **Công thức tu vi nhận vào (chỉ áp dụng khi `baseExp > 0`):**
  - `aptitudeExpMult = 1 + effectiveAptitude × 0.06` (mỗi +1 Tư chất tăng **+6% tu vi**)
  - `finalExp = round(baseExp × aptitudeExpMult)`
  - Áp dụng cho mọi nguồn **nhận EXP dương**: chiến đấu (thường/tinh anh/boss), sự kiện, bí cảnh, truyền thừa/ngoại truyện và tĩnh tu (`train: +35 EXP`). **Không** áp dụng cho phạt mất tu vi (`failExp < 0`).
- Đối chiếu nhanh:
  - `0 điểm`: `×1.00` (100% — đánh đổi không tốn điểm, dồn trọn 25 điểm vào chiến đấu/Thần thức)
  - `5 điểm`: `×1.30` (+30% — tĩnh tu `+35 → +46 EXP`)
  - `10 điểm`: `×1.60` (+60% — tĩnh tu `+35 → +56 EXP`, đột phá sớm hơn để lấy HP/Công/Giáp/Thọ nguyên)
  - `11+ điểm`: `×1.60` (tác dụng giữ nguyên như `10 điểm`)

Điều kiện thực tế trong STORY hiện có: reqSpirit (18, 20, 30, 32, 38, 46), reqBody (22, 34, 38, 46), reqKarmaMax: 2 (Cánh cửa Ma đạo), reqElement: phongan (lựa chọn phong bế Cánh cửa Ma đạo). Các lựa chọn reqFlag/reqKarmaMin/reqRealmMin đã được engine hỗ trợ và sẵn sàng cho nội dung mở rộng.
3.4 Bí cảnh và ngoại truyện
Bí cảnh: sự kiện có ttl/cooldown; hiển thị “Còn N tầng nữa sẽ khép lại”; lựa chọn mạnh nhất thường có reqBody/reqSpirit, chance ≤ 0.75 và bảo vật; luôn có lựa chọn “rời đi / rút lui / tĩnh tâm” an toàn. 3 bí cảnh cao cấp chỉ mở từ cuối game: bc_hon_dien (vực 6+), bc_linh_lo_dinh (vực 7+), bc_thuong_co_cong (vực 8).
Ngoại truyện: 7 chuỗi — story_thach_phu (3 bước), story_lam_gia (2), story_am_khoi (2), story_hoa_tong (2), story_di_hoa (3), story_linh_lo (3), story_hop_nhat (3). Mở từ một lựa chọn startStory; các bước diễn ra liên tiếp (không chen vào bản đồ); hoàn thành nhận EXP + linh thạch + bảo vật/kỹ năng + lore; các lựa chọn trong bước ngoại truyện cũng đặt cờ/cộng karma riêng.
3.5 Sổ tay thế giới
Mở đầu có sẵn lore_viem_thanh; sang vực mới tự thêm lore vực; gia nhập tông môn thêm lore tông môn; sự kiện/ngoại truyện có thể mở lore riêng.
Sổ tay hiển thị cả: các cờ đang có, mức nhân quả (từ “Chính đạo hiển danh” đến “Nghiệp chướng nặng”), tiến độ từng ngoại truyện.
4. Chiến đấu
Bắt đầu trận: startCombat dựng bản sao người chơi (theo computeMaxStats) và kẻ địch (makeEnemy, scale mặc định 1). Mỗi lượt người chơi chọn: kỹ năng, đánh thường (hồi +1 NL), hoặc bỏ chạy (40% thành công; không dùng được với boss hoặc trận từ sự kiện).
Công thức sát thương (calcDamage):
Né: rand < min(0.4, dodge × statMult) → 0 sát thương.
atk = atk × statMult, def = def × statMult, effDef = def × (1 − ignoreDef) (ignoreDef tối đa 80%).
raw = max(atk × power × 0.3, atk × power − effDef × 0.5) × elementMult, rồi × 1.65 nếu bạo kích, rồi × 0.92…1.08.
Sát thương tối thiểu 1. Bạo kích: chance = min(0.7, crit × statMult).
Khắc hệ (elementMultiplier): mạnh ×1.35, yếu ×0.75, bị đối phương khắc ×0.8, đối phương yếu với mình ×1.25, còn lại ×1.
Hỏa khắc Phong; Thủy khắc Hỏa; Thổ khắc Thủy; Lôi khắc Thủy; Phong khắc Thổ. Thể thuật, Nhẫn cụ, Phong ấn, Ảo thuật, Y thuật trung tính.
Kỹ năng: tốn nguyên lực (cost), có power, hits (nhiều đòn), ignoreDef, healPct, và hiệu ứng buff/debuff/stun/seal/shield/dot/heal. Bị phong ấn (seal) không dùng được kỹ năng; bị choáng (stun) mất lượt. Bảo vật/tông môn cộng thêm dmgPct, elemDmgPct, ignoreDefPct, lifestealPct, shieldPct, expPct, stonesPct, revive (hồi sinh 35% HP một lần).
Lượt địch: 70% dùng kỹ năng nếu đủ NL, còn lại đánh thường; hiệu ứng khống chế lên người chơi có xác suất giảm (stun 0.28, seal 0.3).
Thắng: **giữ nguyên HP hiện tại** (tối thiểu 1 HP) mang sang các bước/tầng tiếp theo — **KHÔNG tự hồi 10% HP nữa**. Cộng +1 kill, nhận EXP (đã nhân hệ số Tư chất) + linh thạch, có thể rơi bảo vật (16% thường; 100% boss/elite — lọc theo hệ và vực), mở kỹ năng cảnh giới mới. Muốn hồi máu phải **đột phá cảnh giới**, **dưỡng thương (linh thạch + tuổi)**, dùng **đan dược** hoặc **sự kiện hồi phục**.
Thua: HP ≤ 0 → thua trận; nếu có bảo vật revive chưa dùng → hồi sinh một lần. Không còn → dead/battle.
5. Phần thưởng, cửa hàng, hồi phục, tông môn
Cửa hàng: 2 bảo vật (cùng hệ + trung tính hợp vực), 2 kỹ năng mới, đan hồi 45% (35 linh thạch — **không tốn tuổi**). Giá bảo vật: linh 60 / huyền 110 / thần 180; kỹ năng 45 + tier×25.
Tĩnh tu: **Dưỡng thương (linh thạch + tuổi, xem 5.1)** / tự tĩnh dưỡng chậm (`20% HP`, `+2 tuổi`, không tốn đá) / khổ luyện (`+35 EXP` gốc, `+2 tuổi`) / luyện phù (`12–25` linh thạch, `+1 tuổi`).
Cảnh giới: mốc EXP [0, 120, 300, 600, 1050, 1700, 2600, 3800, 5200, 7000, 9200]; nền `100ms` mỗi bậc `+75 HP, +19/+23 công, +14 thủ, +35 nguyên lực` *(lúc đột phá hồi 35% HP tối đa + đầy NL)*.
Tông môn (mở rộng — mục 5.2): gia nhập theo realmReq; nhận cộng **% chuyên môn theo nhóm kỹ năng** và học **công pháp đặc trưng của tông môn**.
Chiến lợi phẩm: bảo vật chỉ rơi/bán trong hạn vực (artifactAllowedAtRegion, neutralArtifactsForRegion) — vực 0 không có Dị Hỏa/Hồn Điện Ấn, vực 7 mới đủ 7 bảo vật trung tính.

5.1 Cơ chế giữ máu & công thức hồi máu (Linh thạch + Thời gian)
Sau mỗi trận chiến thắng (và khi sang vực mới), **lượng HP còn lại được giữ nguyên** — tạo áp lực tài nguyên thực sự giữa đánh mạnh (mất ít máu) và nâng Tư chất/Thần thức (đánh tốn máu hơn, phải tốn linh thạch + tuổi để dưỡng thương).
- **Lượng máu cần hồi theo nấc (`healPct` = `25%` / `50%` / `100%` HP tối đa):**
  - `missingHp = max(0, maxHp - currentHp)`
  - `healAmount = min(missingHp, round(maxHp × healPct))`
  - `healRatio = healAmount / maxHp`
- **Chi phí Linh thạch (`stoneCost`):**
  - `stoneCost = max(5, ceil((18 + realmIndex × 8) × healRatio / 0.5))`
- **Chi phí Thời gian (`ageCost`, tính bằng năm tuổi):**
  - `ageCost = min(4, max(1, ceil(healRatio × (1.6 + realmIndex × 0.18))))`
- **Bảng đối chiếu nhanh (theo `healPct` khi đang mất đủ máu):**
  - **Cảnh giới 0** (thu nhập ~20–35 đá/trận): `25%` = **9 đá + 1 tuổi** | `50%` = **18 đá + 1 tuổi** | `100%` = **36 đá + 2 tuổi**
  - **Cảnh giới 2** (~35–50 đá/trận): `25%` = **17 đá + 1 tuổi** | `50%` = **34 đá + 1 tuổi** | `100%` = **68 đá + 2 tuổi**
  - **Cảnh giới 5** (~60–90 đá/trận): `25%` = **29 đá + 1 tuổi** | `50%` = **58 đá + 2 tuổi** | `100%` = **116 đá + 3 tuổi**
  - **Cảnh giới 8** (~100–150 đá/trận): `25%` = **41 đá + 1 tuổi** | `50%` = **82 đá + 2 tuổi** | `100%` = **164 đá + 3 tuổi**
- **Van an toàn (chống kẹt game khi hết tiền):** nếu không đủ linh thạch, vẫn có thể chọn **Tự tĩnh dưỡng chậm** (hồi `20% HP tối đa`, tốn **`+2 tuổi`**, `0 linh thạch`). Nếu `age + ageCost ≥ maxLifespan` thì kích hoạt kết thúc `old_age` đúng quy tắc thọ nguyên.
- **Lợi thế Cửa hàng:** mua **đan hồi 45%** tốn linh thạch cố định nhưng **không mất tuổi** (ưu tiên khi tuổi cao).

5.2 Hệ thống Tông môn (Fine-tune)
Hiện tại `GAMEPLAY.md` trước đây chỉ đề cập ngắn tới tông môn (ở mục 3.5 Sổ tay và mục 5 cộng chỉ số cơ bản), chưa quy định chi tiết % chuyên môn và công pháp riêng. Bản fine-tune này bổ sung chuẩn vận hành:
- **Điều kiện gia nhập & thăng bậc:** gia nhập qua sự kiện tông môn (`ev_tong_mon`, `ev_tong_mon_chon`, `ev_loi_mon_do`…) khi đủ `realmReq`. Thăng bậc theo cảnh giới / cống hiến (Ngoại môn → Nội môn → Thân truyền → Trưởng lão), mỗi bậc tăng hệ số bonus ×1.0 / ×1.5 / ×2.0 / ×2.5 (có trần cân bằng).
- **Cộng % hiệu quả kỹ năng theo nhóm chuyên môn (tùy tông môn):**
  - **Nhẫn cụ (`tool`)**: vd. *Vạn Kim Thương Hội*, *Khí Tông / Cơ Quan* → `+6% ~ +15%` uy lực & tỉ lệ kích hoạt Nhẫn cụ.
  - **Phong ấn (`seal`)**: vd. *Phù Sư Công Hội*, *Đạo Tông* → `+6% ~ +15%` uy lực & tỉ lệ kích hoạt Phong ấn.
  - **Ảo thuật (`illusion`)**: vd. *Âm Khôi Tông*, *Hồn Điện* → `+6% ~ +15%` uy lực & tỉ lệ kích hoạt Ảo thuật.
  - **Y thuật (`healing`)**: vd. *Hoa Tông*, *Dược Cốc* → `+6% ~ +15%` hiệu quả hồi phục / buff Y thuật.
  - **Quyển trục (`scroll`)**: vd. *Bắc Linh Viện* (linh trận), *Phù Sư Công Hội* → `+6% ~ +15%` uy lực & tỉ lệ kích hoạt kỹ năng dạng quyển trục/phù trận *(ghi chú triển khai: hiện tại hệ thống chiến đấu có 10 hệ gốc, nên `Quyển trục` có thể gắn nhãn `isScroll` cho các kỹ năng phù/trận/triệu hồi hoặc mở thành nhánh phụ riêng).*
- **Học công pháp phù hợp:** mỗi tông môn cung cấp **1 công pháp nhập môn** (tự mở khi gia nhập) và **1–2 công pháp trấn phái** (mở khi đạt bậc Nội môn/Thân truyền hoặc đổi bằng linh thạch/cống hiến tại tông môn), thuộc đúng nhánh chuyên môn của tông đó để tạo bản sắc build rõ rệt.
- **Sổ tay:** ghi tên tông môn, cấp bậc, cống hiến, % chuyên môn đang hưởng và lore tông môn.
6. Cân bằng & hiệu chuẩn
6.1 Hệ số sự kiện (đo từ dữ liệu)
Kho mỗi vực: 8–12 sự kiện (tổng 83 lượt tham chiếu, 55 id khác nhau); toàn game 47 kỳ ngộ + 11 bí cảnh + 8 sự kiện điều kiện + 18 bước ngoại truyện = 84 sự kiện, 248 lựa chọn.
Lựa chọn rủi ro: 42 lựa chọn chance < 1, 27 lựa chọn fight.
Trần thưởng mỗi lựa chọn trong kho vực: exp ≤ 80, stones ≤ 65, phạt máu khi thất bại ≤ 40. Bí cảnh/ngoại truyện cuối game cao hơn (tới exp 150, stones 150).
Mỗi sự kiện trong kho vực có ít nhất 1 lối an toàn (không xác suất, không giao chiến, không mất máu/linh thạch, không kết thúc) và ≥ 3 lựa chọn.
Mỗi sự kiện (kể cả bí cảnh/điều kiện/ngoại truyện) có ít nhất một lối an toàn hoặc lối rời đi (regex “rời đi|bỏ đi|quay lại|quay lưng|từ chối|đứng nhìn|bỏ qua|đi tiếp”).
Lựa chọn rủi ro có kỳ vọng chance × (exp + 0.5×stones) ≥ lối an toàn; thất bại không bao giờ giết ngay (HP giữ ≥ 1).
6.2 Bảng hiệu chuẩn thủ lĩnh (mô phỏng 10 hệ, seed cố định)
#	Thủ lĩnh	Hệ	HP/ATK/DEF	Khéo (đúng cảnh giới)	Thấp hơn 1 CG	Ngây thơ (chỉ đánh thường)
0	Viêm Thành Thành Vệ (e_boss_viem)	Hỏa	130/15/6	0.60	—	0.13
1	Lôi Yêu Soái (e_boss_loi)	Lôi	205/23/9	0.77	0.04	0.23
2	Hoàng Phủ Thạch (e_boss_hoang)	Thổ	280/31/10	0.76	0.04	0.21
3	Loạn Ma Hải Chủ (e_boss_hai)	Thủy	450/54/22	0.59	0.15	0.01
4	Thiên Long Yêu Soái (e_boss_yeu)	Phong	560/66/26	0.58	0.24	0.04
5	Dị Ma Vương (e_boss_ma)	Ảo thuật	850/92/36	0.62	0.13	0.00
6	Hồn Điện Đan Tôn (e_boss_van_lam)	Y thuật	1150/115/45	0.76	0.56	0.00
7	Hắc Long Chí Tôn (e_boss_hac_long)	Thể thuật	1280/128/48	0.69	0.51	0.00
8	Khí Linh Thương Khung (e_boss_thuong_co)	Nhẫn cụ	1500/140/55	0.62	0.47	0.01
—	Tà Thần (e_final)	Phong Ấn	1850/150/58	0.61	0.37 (thiếu 2 CG)	0.00
Nguyên tắc: thắng được nhưng không dễ; phải đổi chiêu/đúng hệ; chỉ đánh thường → gần như thua; thiếu cảnh giới → rủi ro cao. Mỗi vực có đủ quái thường, 1 tinh anh, 1 thủ lĩnh riêng; 10 hệ chiến đấu đều có thủ lĩnh; chỉ số tăng nghiêm ngặt theo vực.

🆕 7. Kiểm thử tự động — [MỚI CẬP NHẬT 2026-12-30]
Bộ test chạy bằng pnpm test (Vitest, node, không cần trình duyệt), gồm 3 file bản đồ thế giới (47 ca) bên cạnh các bộ kiểm thử khác trong repo:

File	Số ca	Bao phủ
tests/worldMap.data.test.ts	10	Toàn vẹn bản đồ cố định 13×13 theo cốt truyện: 169 ô duy nhất, 9 vực quanh thủ phủ, thủ phủ đúng ô neo, mỗi vực 1 thủ phủ + 1 thị trấn + 1 tông môn, cấm địa/sông không thể đi, ô sinh thực thể hợp lệ, xuất phát mỗi vực, chi phí địa hình
tests/worldMap.engine.test.ts	26	Sinh thực thể biến thiên: đủ 13 loại trong hạn mức, không chồng ô, tất định theo seed, đổi khác khi refresh/expire, trọng số theo địa hình, ẩn/thức tỉnh ở hoang mạc, tham chiếu id tồn tại, chọn xuất phát ngẫu nhiên; tìm đường Dijkstra và di chuyển kiểu Heroes III (1 click) dừng ở gặp gỡ đầu tiên, chặn cấm địa, dịch vụ thành thị/tông môn; vùng quan sát 10 ô: đúng 10 ô gần nhất + ô người chơi, phần còn lại ẩn, thực thể chỉ hiện trên ô thấy, mở rộng dần khi di chuyển và không phủ lại ô đã khám phá, tinh chỉnh vision
tests/worldMap.integration.test.ts	11	Nối bản đồ với hành trình: xuất phát bất kỳ vực nào hoặc ô cụ thể (đã mở sẵn vùng quan sát 10 ô), du hành 1 click nhận trận/sự kiện/bí cảnh/tài nguyên/cạm bẫy/truyền thừa/linh thú/công pháp/bảo vật/quest/tông môn, tuổi theo chi phí, cập nhật vực/lore, đóng gặp gỡ về bản đồ, không cắt qua cấm địa
tests/story.test.ts	21	Toàn vẹn STORY: id tham chiếu, chuỗi ngoại truyện, ttl/cooldown, điều kiện thể chất/thần thức, bảo vật theo vực, thủ lĩnh theo vực, kỹ năng, tần suất bí cảnh trên bản đồ
tests/balance.test.ts	14	Cân bằng chiến đấu: quái thường, thủ lĩnh ở cảnh giới kỳ vọng (0.55–0.97), thấp hơn 1 CG, ngây thơ (<0.35), khắc hệ, boss cuối (0.55–0.95)
tests/bicanh.test.ts	11	Vòng đời bí cảnh: mở → hết hạn → hồi → mở lại; chặn node hết hạn; step tăng khi qua tầng/cửa hàng
tests/lifespan.test.ts	4	Thọ nguyên theo cảnh giới, chết già old_age, kết thúc peaceful
tests/random.test.ts	15	Ngẫu nhiên nhưng cân bằng (xem dưới)
tests/random.test.ts kiểm chứng trực tiếp yêu cầu “ngẫu nhiên nhưng vẫn theo cốt truyện, theo map”:

Xáo lựa chọn: 300 lần xáo 3 phần tử phủ đủ 6 hoán vị (mỗi hoán vị lệch ≤ 25% so với 50); 4 phần tử phủ ≥ 20/24 hoán vị; không mất/nhân đôi lựa chọn, không sửa mảng gốc; cùng seed cùng thứ tự, 40 seed khác cho ≥ 8 thứ tự; mở sự kiện thật trong game (ev_doi_thuong) qua 120 seed phủ ≥ 18/24 hoán vị và nội dung không đổi; lựa chọn bị khoá giữ nguyên điều kiện sau xáo (ev_viem_mieu_co).
Ngẫu nhiên theo vực: mỗi vực có ≥ 8 kỳ ngộ khác nhau và ≥ 3 kỳ ngộ riêng của vực; 1200 bản đồ tầng 1 mỗi vực chỉ sinh sự kiện trong pool và phủ đều (mỗi sự kiện > expected×0.45 và < expected×1.7); 160 lượt liên tiếp ở vực 0 không lặp trong 4 lượt gần nhất, mọi sự kiện vực 0 xuất hiện ≥ 3 lần; khi kho cạn vẫn quay vòng được (recentEvents 4 đầu → pool = unique−4).
Cân bằng/an toàn: mỗi sự kiện vực có lối an toàn, ≥ 3 lựa chọn, exp ≤ 80, stones ≤ 65, phạt máu ≤ 40; lối rủi ro có kỳ vọng ≥ lối an toàn và lối an toàn không mất gì; thất bại không giết ngay (HP ≥ 1) và có cả thành/thất bại trong 80 lần; 25 lượt × 12 sự kiện an toàn vực 0 không chết/âm tài nguyên/kẹt; 20 lượt chọn ngẫu nhiên mọi lựa chọn vực 2 cho trạng thái hợp lệ; mọi sự kiện (kể cả bí cảnh/ngoại truyện) có lối an toàn hoặc lối rời đi.
Quy ước khi test fail: sửa số liệu nguồn trong STORY.md / regions.ts / enemies.ts / worldMap.ts, không nới ngưỡng test trừ khi cập nhật đồng thời tài liệu này và STORY_PLAN.md. Tất cả mô phỏng dùng seed cố định nên kết quả lặp lại được, không flaky.

8. Sơ đồ liên kết lựa chọn → ảnh hưởng
8.1 Mạng nhân quả tổng quát
[chọn lựa chọn]
   ├─ req* thiếu → hiện lý do, không áp dụng
   ├─ chance < 1 → thành công: outcome | thất bại: fail* (chỉ phạt)
   ├─ exp → tăng cảnh giới → mở kỹ năng + tăng thọ nguyên
   ├─ stones ↔ cửa hàng / mua đan / mua skill
   ├─ karma → mở/khoá lựa chọn reqKarmaMin/Max + hiển thị Sổ tay
   ├─ flags → khoá/mở lựa chọn reqFlag tương lai + ghi Sổ tay
   ├─ lore → Sổ tay thế giới
   ├─ artifact/skill → chỉ số vĩnh viễn cho các trận sau
   ├─ startStory → chuỗi ngoại truyện (2–3 bước) → thưởng cuối
   ├─ fight → chiến đấu (không rút lui) → thắng: fightReward | thua: dead
   ├─ age → tuổi tăng → chạm thọ nguyên: old_age
   └─ ending: peaceful → kết thúc lượt chơi ngay (sau khi đóng kết quả)
8.2 Ví dụ liên kết cụ thể
ev_thach_phu → lựa chọn 1 (chance 0.75) → mở story_thach_phu → 3 bước (bước 3 nhận art_to_thach) → hoàn thành nhận thêm EXP+70, Đá+40, bảo vật. Bước 2 có lựa chọn thôn phệ Tổ Phù → đặt cờ ma_seed, karma −2; lựa chọn phong ấn → cờ sealed_relic, karma +2.
ev_ma_dao → chỉ mở lựa chọn “Đẩy cửa bước vào” nếu karma ≤ 2; lựa chọn “Dùng phù ấn phong bế” chỉ mở với hệ Phong Ấn; cả hai nhánh ghi cờ/karma khác nhau.
ev_lam_gia → lựa chọn “Lên võ đài” → chiến đấu e_lam_gia_ho (không rút lui) → thắng mở story_lam_gia → bước 2 cho chọn nhận tiền (cờ wolf_deal), thách đấu tinh anh, hoặc báo tin (cờ lam_gia_tip).
ev_dptk_di_hoa → nhận Dị Hỏa → cờ di_hoa_seed + mở story_di_hoa (3 bước) → cuối nhận art_di_hoa_hoan hoặc đổi lấy linh thạch/nghiệp chướng.
ev_dct_muc_vuc → cột mốc Bắc Linh → mở story_linh_lo (3 bước) → art_linh_lo_an hoặc kỹ năng loi_tinh_anh.
ev_vdck_dai_thien → cột mốc Đại Thiên → mở story_hop_nhat (3 bước) → art_dai_thien_an hoặc các kết cục đạo đức khác nhau.
ev_doi_thuong / ev_song_an → lựa chọn “sống an phận” → ending: peaceful, kết thúc lượt chơi (phàm nhân → “người bình thường”).
ev_doi_tho → lựa chọn cấm thuật: EXP+75 nhưng +8 tuổi (thời gian trôi, dễ chết già nếu thọ thấp).
Bí cảnh: bc_thuong_co_cong cần Thể chất ≥ 46 và Thần thức ≥ 46 → chỉ người cuối game mới mở; chance 0.45 → art_dai_thien_an.
8.3 Nguyên tắc thiết kế để tránh học thuộc
Không có vị trí cố định: thứ tự lựa chọn đổi theo seed mỗi lần mở.
Không có sự kiện cố định theo tầng: pool theo vực + cửa sổ 4 sự kiện gần nhất.
Không có lối “đúng” duy nhất: mỗi sự kiện có ≥ 1 lối an toàn, 1 lối rủi ro kỳ vọng cao hơn, và 1 lối nhân quả/kể chuyện; chọn lối nào cũng dẫn tới trạng thái hợp lệ.
Phần thưởng rủi ro phải đáng: chance × thưởng ≥ lối an toàn; thất bại chỉ phạt, không giết.
Theo bối cảnh map: nội dung sự kiện, quái, bí cảnh, thủ lĩnh đổi theo vực, nên “bài học” của vực cũ không áp dụng nguyên xi cho vực mới.
9. Phụ lục — Bảng tra cứu sự kiện theo vực
Ký hiệu: EXP+n tu vi, Đá±n linh thạch, HP±n sinh lực, HP%+n hồi theo %, NL%+n nguyên lực theo %, Karma±n nhân quả, Age+n tuổi, Bảo <id> bảo vật, Skill <id> kỹ năng, Cờ <tên> cờ, NT <id> mở ngoại truyện, Lore <id> sổ tay, Đánh <id> chiến đấu với kẻ địch, chance x; fail: xác suất và phạt. Cột lựa chọn liệt kê theo thứ tự gốc trong STORY (khi chơi, thứ tự được xáo ngẫu nhiên).

Viêm Thành ngoại vi (reg_viem_thanh) — 12 sự kiện trong kho
Sự kiện	Lựa chọn → ảnh hưởng
ev_thach_phu — Thạch Phù trong hang núi	1. Nuốt trọn nguyên lực, thử thôn phệ nó → EXP+25, NL%+20, NT story_thach_phu (chance 0.75; fail: HP-18)
2. Mang về luyện hóa từ từ → EXP+18, Đá+8
3. Bán cho thương hội → Đá+45
ev_lam_gia — Lâm gia tộc hội	1. Lên võ đài khiêu chiến → NT story_lam_gia, Đánh e_lam_gia_ho (30 EXP/25 Đá)
2. Lặng lẽ quan sát học hỏi → EXP+20
3. Tìm hiểu chuyện Thạch Phù → EXP+14, Đá+10
ev_tong_mon — Tông môn chiêu mộ	1. Bái kiến trưởng lão → EXP+22, Đá+30
2. Xin chỉ điểm tu luyện → EXP+25, Skill passive_the_chat (chance 0.7; fail: EXP+10)
3. Lặng lẽ quan sát → EXP+12
ev_thuong_hoi — Vạn Kim Thương Hội	1. Mua túi khí cụ (40 linh thạch) → Đá-40, Skill nhan_phi_dao
2. Bán phù văn tự vẽ → EXP+12, Đá+30
3. Nghe ngóng tin tức → EXP+16
ev_cuu_nguoi — Người bị thương bên đường	1. Chia đan dược cho hắn → EXP+18, Đá-15, Karma+2
2. Hỏi hắn về bí cảnh trước đã → EXP+22
3. Lục túi hắn rồi rời đi → Đá+35, Karma-3
ev_tong_mon_chon — Ba tông môn tranh người	1. Chọn tông môn chính đạo → EXP+20, Đá+35, Karma+2
2. Chọn tông môn ma đạo → EXP+25, NL%+15, Karma-2
3. Từ chối cả ba, tự tu → EXP+30
ev_doi_thuong — Một ngày ở Viêm Thành	1. Sống an phận, làm một người bình thường đến cuối đời → Karma+2, Age+48, Kết thúc peaceful
2. Tìm một cuốn công pháp nhập môn, thử bước vào tu luyện → EXP+18, Cờ co_cong_phap
3. Vào rừng săn thú kiếm linh thạch → Đá+18 (chance 0.75; fail: HP-14)
4. Nghe ngóng chuyện thiên hạ ở quán trà → EXP+8
ev_cho_doi — Chợ đời Viêm Thành	1. Đặt cược vào bàn xúc xắc → Đá+32 (chance 0.4; fail: Đá-12)
2. Xin làm thuê khuân hàng cho thương hội → Đá+14, Age+1
3. Bỏ đi, không dây dưa với chợ đời → EXP+6
ev_viem_cho_dem — Chợ đêm Viêm Thành	1. Bán tin tức mình nghe được cho thương hội → EXP+6, Đá+18
2. Lẻn vào kho Huyết Lang sau chợ → EXP+25, Đá+30 (chance 0.6; fail: HP-14)
3. Đứng nhìn dòng người qua lại → EXP+10
ev_viem_luyen_vo — Võ quán ven thành	1. Đấu thử với giáo đầu → Đánh e_lam_gia_ho (30 EXP/12 Đá)
2. Ngồi học quyền cước cơ bản → EXP+14
3. Phụ dọn võ quán đổi bữa ăn → EXP+10, HP%+10
ev_viem_thuong_nhan — Lái buôn kỳ vật	1. Mua đan rồi bán lại cho người đi đường → Đá+25 (chance 0.65; fail: Đá-20)
2. Nghe lái buôn kể chuyện kỳ vật → EXP+12
3. Đi tiếp, không mua bán gì → EXP+8
ev_viem_mieu_co — Miếu hoang ven thành	1. Thắp hương cầu an → EXP+12, Karma+1
2. Lục khám gian thờ phía sau → EXP+10, Đá+35 (chance 0.6; fail: HP-12)
3. Sửa lại mái miếu → EXP+15, Karma+2, Age+1
Lôi Uyên Sơn (reg_loi_uyen) — 10 sự kiện trong kho
Sự kiện	Lựa chọn → ảnh hưởng
ev_vien_co_bi_thuoc — Viễn Cổ Bí Thược	1. Dùng bí thược mở cửa → Đánh e_hoang_thu (40 EXP/40 Đá)
2. Phá giải phù văn trên bí thược → EXP+35, Đá+20 (chance 0.65; fail: HP-22)
3. Rời đi, không mạo hiểm → không thưởng
ev_tong_mon — Tông môn chiêu mộ (trùng — đã liệt kê ở trên)	—
ev_thuong_hoi — Vạn Kim Thương Hội (trùng — đã liệt kê ở trên)	—
ev_cho_ma — Gánh hàng trong sương	1. Mua mảnh phù văn (30 linh thạch) → Đá-30, Skill phongan_an
2. Đổi một ít máu lấy bí kíp → EXP+40, HP-18
3. Bỏ đi, không dây dưa → EXP+8
ev_ban_dao — Tửu quán ven đường	1. Đặt cược vào một bên → Đá+45 (chance 0.5; fail: Đá-30)
2. Ngồi nghe chuyện thiên hạ → EXP+16
3. Gây chuyện để thử thân thủ → EXP+20, HP-8
ev_song_an — Ngôi nhà bên sườn núi	1. Ở lại đây, sống nốt quãng đời còn lại → Karma+2, Age+36, Kết thúc peaceful
2. Ở lại vài hôm rồi tiếp tục lên đường → EXP+16, HP%+25, Age+1
3. Bế quan tu luyện trong nhà cũ → EXP+55, Age+5
ev_loi_thu_luyen — Lôi đài thử luyện	1. Bước lên lôi đài → Đánh e_loi_ngoai (40 EXP/20 Đá)
2. Quan sát các đệ tử thi đấu → EXP+18
3. Xuống núi, tìm hang đá nghỉ chân → EXP+12
ev_loi_dien_tich — Sét giữa trời quang	1. Ngồi xuống gần nơi sét đánh, dẫn lôi khí vào người → EXP+45 (chance 0.55; fail: HP-18)
2. Ghi chép hình dáng hố sét → EXP+16
3. Nhặt đá lôi tinh còn sót lại → EXP+10, Đá+25
ev_loi_mon_do — Lôi Uyên thu nạp đệ tử	1. Nộp lễ nhập môn → EXP+30, Đá-25
2. Khiêu chiến để chứng thực lực → Đánh e_loi_noi (45 EXP/22 Đá)
3. Từ chối, rời cổng núi → EXP+12
ev_loi_thach — Tảng đá dẫn lôi	1. Ngồi lên thạch tu luyện → EXP+38 (chance 0.6; fail: HP-16)
2. Thu thập lôi tinh quanh tảng đá → Đá+25
3. Vòng ra xa, tránh lôi khí → EXP+12
Đại Hoang (reg_dai_hoang) — 11 sự kiện trong kho
Sự kiện	Lựa chọn → ảnh hưởng
ev_hoang_dien — Hoang Điện tàn tích	1. Ngồi lên đài đá ngộ đạo → EXP+45, Skill phongan_an (chance 0.6; fail: HP-20)
2. Lục soát điện đường → Đá+50
3. Cẩn thận rời đi → EXP+12
ev_vien_co_bi_thuoc — Viễn Cổ Bí Thược (trùng — đã liệt kê ở trên)	—
ev_tong_mon — Tông môn chiêu mộ (trùng — đã liệt kê ở trên)	—
ev_ma_dao — Cánh cửa Ma đạo	1. Đẩy cửa bước vào [Karma≤2] → EXP+35, Karma-2, Cờ ma_seed
2. Dùng phù ấn phong bế cánh cửa [hệ phongan] → EXP+25, HP-10, Karma+2
3. Niệm kinh trấn an rồi rời đi → EXP+12, Karma+1
ev_cho_ma — Gánh hàng trong sương (trùng — đã liệt kê ở trên)	—
ev_song_an — Ngôi nhà bên sườn núi (trùng — đã liệt kê ở trên)	—
ev_doi_tho — Cấm thuật đổi thọ	1. Niệm chú, lấy 8 năm thọ đổi sức mạnh → EXP+75, Age+8
2. Không đổi, dừng tay trước mặt bia → EXP+18
3. Ghi lại chú văn rồi khắc cảnh báo → EXP+14, Karma+2
ev_hoang_mo_co — Mộ cổ Đại Hoang	1. Mở nắp quan tài → EXP+40, Đá+30 (chance 0.55; fail: HP-20)
2. Đối đầu thủ mộ → Đánh e_hoang_tho (45 EXP/25 Đá)
3. Cúi đầu rồi rời đi → EXP+12, Karma+1
ev_hoang_sa_mac — Bão cát Đại Hoang	1. Tìm hốc đá trú ẩn → EXP+14
2. Đi xuyên qua bão cát → EXP+35, Đá+20 (chance 0.65; fail: HP-18)
3. Cứu một lữ khách ngã giữa đường → EXP+18, Karma+2
ev_hoang_thuong_doan — Thương đoàn lạc đường	1. Dẫn đường cho thương đoàn → EXP+22, Đá+18
2. Nhận bảo vệ thương đoàn qua đoạn đường yêu thú → Đánh e_hoang_thu (40 EXP/20 Đá)
3. Xin ít lương khô rồi tiếp tục hành trình → EXP+10, HP%+10
ev_hoang_bia_da — Bia đá khắc chữ	1. Ngồi đối diện bia đá mà cảm ngộ → EXP+34 (chance 0.6; fail: HP-12)
2. Chép lại những dòng còn đọc được → EXP+16
3. Khắc tên mình bên dưới bia → EXP+12, Karma+1
Loạn Ma Hải (reg_loan_ma_hai) — 9 sự kiện trong kho
Sự kiện	Lựa chọn → ảnh hưởng
ev_hai_linh — Hải Linh tinh thú	1. Cứu nó → EXP+25, Đá+40, NT story_hoa_tong (chance 0.75; fail: HP-20)
2. Kết liễu nó → EXP+20, Đá+60
3. Đứng nhìn rồi đi → EXP+8
ev_vien_co_bi_thuoc — Viễn Cổ Bí Thược (trùng — đã liệt kê ở trên)	—
ev_thuong_hoi — Vạn Kim Thương Hội (trùng — đã liệt kê ở trên)	—
ev_ban_dao — Tửu quán ven đường (trùng — đã liệt kê ở trên)	—
ev_ma_dao — Cánh cửa Ma đạo (trùng — đã liệt kê ở trên)	—
ev_hai_ao_tich — Xác thuyền bên bãi đá	1. Lục khoang thuyền → EXP+25, Đá+30 (chance 0.6; fail: HP-16)
2. Đánh thức thủy quái ẩn trong xác thuyền → Đánh e_hai_thuy (45 EXP/25 Đá)
3. Đứng trên bãi đá ngắm biển rồi đi → EXP+12
ev_hai_ngu_dan — Ngư dân tị nạn	1. Giúp ông sửa lại thuyền → EXP+18, Đá-10, Karma+2
2. Nghe ông kể chuyện biển → EXP+12
3. Đi tiếp, mặc ông ngồi đó → EXP+8, Karma-1
ev_hai_hai_tac — Hải tặc đòi tiền	1. Nộp lộ phí → EXP+10, Đá-20
2. Đánh trả → Đánh e_hai_nhan (50 EXP/30 Đá)
3. Bỏ chạy vào rừng → EXP+12
ev_hai_da_ngam — Hang đá ngầm	1. Vào hang tìm bảo vật → Đánh e_hai_phongan (50 EXP/28 Đá)
2. Ngồi ngoài cửa hang nghe tiếng gió → EXP+14
3. Chờ thủy triều lên rồi đi → EXP+10
Yêu Vực (reg_yeu_vuc) — 8 sự kiện trong kho
Sự kiện	Lựa chọn → ảnh hưởng
ev_yeu_vuc — Động Yêu Thú	1. Xông vào chém yêu → Đánh e_yeu_the (50 EXP/45 Đá)
2. Rình rập đánh lén → EXP+22, Đá+55 (chance 0.7; fail: HP-30)
3. Bỏ đi tìm chỗ nghỉ → HP%+15
ev_thien_long — Thiên Long Yêu Soái	1. Khiêu chiến Yêu Soái → Đánh e_elite_yeu (120 EXP/100 Đá)
2. Ẩn mình chờ đợi → EXP+40
3. Tìm đường vòng → Đá+15
ev_tong_mon — Tông môn chiêu mộ (trùng — đã liệt kê ở trên)	—
ev_cuu_nguoi — Người bị thương bên đường (trùng — đã liệt kê ở trên)	—
ev_ma_dao — Cánh cửa Ma đạo (trùng — đã liệt kê ở trên)	—
ev_yeu_hang — Hang thú đầy xương	1. Rình đánh con thú canh hang → EXP+22, Đá+55 (chance 0.7; fail: HP-16)
2. Xông vào hang → Đánh e_yeu_hoa (55 EXP/30 Đá)
3. Lấy xương thú về làm thuốc rồi đi → Đá+22
ev_yeu_hien_linh — Hồn thú hiện linh	1. Đi theo hồn thú → EXP+40 (chance 0.6; fail: HP-16)
2. Đứng lại nhìn theo → EXP+15
3. Cúi đầu cảm tạ rồi quay về hang nghỉ → EXP+12, HP%+10
ev_yeu_tieu_dong — Tiểu yêu chặn đường	1. Cho nó chút thức ăn → EXP+16, Karma+2
2. Đuổi nó đi bằng uy áp → EXP+12, Karma-1
3. Đánh với nó một trận → Đánh e_yeu_loi (40 EXP/20 Đá)
Dị Ma Vực (reg_di_ma) — 9 sự kiện trong kho
Sự kiện	Lựa chọn → ảnh hưởng
ev_ma_nguc — Ma Ngục kêu gọi	1. Bước vào Ma Ngục → Đánh e_ma_ao (90 EXP/70 Đá)
2. Dùng phù ấn trấn áp → EXP+30, Skill phongan_choang, NT story_am_khoi (chance 0.6; fail: HP-35)
3. Bịt tai bỏ chạy → EXP+10
ev_niet_ban — Niết Bàn Hỏa	1. Nhảy vào Niết Bàn Hỏa → EXP+60, HP%+10, Bảo art_niet_ban_kim_than (chance 0.55; fail: HP-35)
2. Lấy một tia lửa luyện vào đan điền → EXP+20, NL%+12
3. Rời xa ngọn lửa → EXP+10
ev_vien_co_bi_thuoc — Viễn Cổ Bí Thược (trùng — đã liệt kê ở trên)	—
ev_tong_mon_chon — Ba tông môn tranh người (trùng — đã liệt kê ở trên)	—
ev_ma_dao — Cánh cửa Ma đạo (trùng — đã liệt kê ở trên)	—
ev_di_ma_am — Ma âm trong đêm	1. Bịt tai niệm chú chống ma âm → EXP+22
2. Đáp lại tiếng gọi → EXP+45 (chance 0.55; fail: HP-20)
3. Xua tay rồi đi tiếp → EXP+12
ev_di_ma_thach — Mảnh ma thạch rơi rụng	1. Thu thập ma thạch mang đi bán → Đá+35 (chance 0.65; fail: HP-14)
2. Dùng ma thạch rèn luyện thể phách → EXP+30 (chance 0.6; fail: HP-18)
3. Phủ đá lên mảnh ma thạch rồi rời đi → EXP+12
ev_di_ma_tan_tich — Tàn tích chiến trường	1. Tìm vũ khí còn dùng được → EXP+25, Đá+40 (chance 0.6; fail: HP-18)
2. Đối mặt với kẻ gác chiến trường → Đánh e_ma_the (60 EXP/35 Đá)
3. Cúi đầu tưởng niệm rồi đi → EXP+14, Karma+1
ev_di_ma_hoi_sinh — Người sống sót cuối cùng	1. Đưa nước và băng bó cho ông → EXP+20, Đá-8, Karma+2
2. Hỏi ông về con đường phía trước → EXP+15
3. Lấy thanh kiếm gãy rồi đi → Đá+20, Karma-2
Gia Mã Đế Quốc (reg_gia_ma) — 8 sự kiện trong kho
Sự kiện	Lựa chọn → ảnh hưởng
ev_dptk_di_hoa — Dị hỏa đầu tiên	1. Giơ tay vào ngọn lửa, nhận Dị Hỏa → EXP+40, HP-15, Karma-1, Cờ di_hoa_seed, NT story_di_hoa
2. Lùi lại, niệm quyết trấn lửa rồi đi → EXP+18, Karma+1
3. Vẽ địa đồ sơn môn Vân Lam rồi bán cho lái buôn → Đá+40, Karma-2, Cờ van_lam_truy
ev_vien_co_bi_thuoc — Viễn Cổ Bí Thược (trùng — đã liệt kê ở trên)	—
ev_tong_mon — Tông môn chiêu mộ (trùng — đã liệt kê ở trên)	—
ev_thuong_hoi — Vạn Kim Thương Hội (trùng — đã liệt kê ở trên)	—
ev_ban_dao — Tửu quán ven đường (trùng — đã liệt kê ở trên)	—
ev_gia_ma_dau_dai — Đấu khí đấu đài	1. Bước lên đấu đài → Đánh e_dptk_dau_gia (55 EXP/30 Đá)
2. Quan sát trận đấu từ khán đài → EXP+20
3. Đi vòng qua quảng trường → EXP+12
ev_gia_ma_thuoc_duoc — Hiệu thuốc bên đường	1. Mua một viên đan hồi sức → EXP+15, Đá-28, HP%+25
2. Giúp ông lão sao thuốc → EXP+22, Đá+15
3. Hỏi ông về con đường tới Vân Lam Tông → EXP+12
ev_gia_ma_hon_dien — Bóng áo choàng đen	1. Nghe tin → EXP+18
2. Giao dịch với Hồn Điện → Đá+40, Karma-2
3. Từ chối, bước đi → EXP+12, Karma+1
Bắc Linh Viện · Mục Vực (reg_bac_linh) — 8 sự kiện trong kho
Sự kiện	Lựa chọn → ảnh hưởng
ev_dct_muc_vuc — Linh lộ Mục vực	1. Bước lên Linh lộ → EXP+45, HP-10, Cờ linh_lo, NT story_linh_lo
2. Nhặt đá dưới chân Linh lộ → Đá+35 (chance 0.8; fail: HP-18)
3. Ghi tên mình lên Linh lộ → EXP+30, Karma+1, Cờ linh_lo_ten
ev_dptk_di_hoa — Dị hỏa đầu tiên (trùng — đã liệt kê ở trên)	—
ev_tong_mon — Tông môn chiêu mộ (trùng — đã liệt kê ở trên)	—
ev_cho_ma — Gánh hàng trong sương (trùng — đã liệt kê ở trên)	—
ev_ban_dao — Tửu quán ven đường (trùng — đã liệt kê ở trên)	—
ev_bac_linh_thu_vien — Thư viện Bắc Linh Viện	1. Đọc trộm một cuốn trúc giản → EXP+34 (chance 0.6; fail: HP-16)
2. Xin phép được xem tầng một → EXP+18
3. Rời đi, không muốn gây chú ý → EXP+12
ev_bac_linh_luyen_tran — Linh trận chiến	1. Thử đi qua linh trận → EXP+38 (chance 0.6; fail: HP-18)
2. Xin linh trận sư chỉ dạy → EXP+20
3. Đứng ngoài quan sát → EXP+12
ev_bac_linh_muc_vuc — Chợ Mục vực	1. Mua một viên đá trận nhỏ → EXP+22, Đá-20
2. Bán mảnh vụ khí cũ của mình → Đá+28
3. Đi tiếp, không mua bán → EXP+10
Đại Thiên Thế Giới · Thương Khung Bảng (reg_thuong_co) — 8 sự kiện trong kho
Sự kiện	Lựa chọn → ảnh hưởng
ev_vdck_dai_thien — Đại Thiên Thế Giới — Thương Khung Bảng	1. Bước tới Thương Khung Bảng, thử khắc tên mình → EXP+60, Cờ dai_thien_cua, NT story_hop_nhat
2. Quay lại, tu tiếp con đường cũ → EXP+20, Karma+1
3. Đứng dưới bảng, đọc tên người đi trước → EXP+35, Lore lore_dai_thien
ev_dptk_di_hoa — Dị hỏa đầu tiên (trùng — đã liệt kê ở trên)	—
ev_dct_muc_vuc — Linh lộ Mục vực (trùng — đã liệt kê ở trên)	—
ev_tong_mon_chon — Ba tông môn tranh người (trùng — đã liệt kê ở trên)	—
ev_ma_dao — Cánh cửa Ma đạo (trùng — đã liệt kê ở trên)	—
ev_thuong_co_bang_dai — Bảng đá giữa trời	1. Chạm tay vào bảng → EXP+45 (chance 0.55; fail: HP-20)
2. Đọc tên những người đi trước → EXP+22
3. Cúi đầu rồi rời đi → EXP+12, Karma+1
ev_thuong_co_cuong_gia — Cường giả gác bảng	1. Thử sức với ông → Đánh e_tc_cong_ve (60 EXP/35 Đá)
2. Hỏi ông về Thương Khung Bảng → EXP+24
3. Cảm ơn rồi đi tiếp → EXP+12
ev_thuong_co_tan_du — Tàn dư ba thế giới	1. Nhặt mảnh sáng → EXP+28, Đá+45 (chance 0.6; fail: HP-18)
2. Đối đầu với hư ảnh còn sót → Đánh e_tc_ao_chi_ton (65 EXP/38 Đá)
3. Cúi đầu trước bãi chiến trường rồi đi → EXP+14, Karma+1
Bí cảnh — 11 địa điểm có thời hạn
Bí cảnh	Lựa chọn → ảnh hưởng
bc_vien_co_bí_tang — Viễn Cổ Bí Tàng	1. Phá giải bức tường phù văn [Thần thức≥18] → EXP+45, Bảo art_thon_phe_to_phu (chance 0.5; fail: HP-25)
2. Mở quan tài đá → Đánh e_elite_hoang (60 EXP/0 Đá)
3. Uống nước hồ → EXP+15, HP%+30
bc_hong_hoang_thap — Hồng Hoang Tháp	1. Leo tháp, tầng đầu tiên → Đánh e_loi_thu (35 EXP/40 Đá)
2. Cảm ngộ phù văn ngoài tháp → EXP+30
3. Thu thập linh thạch rơi vãi → Đá+35
bc_phu_su_thap — Phù Sư Tháp	1. Thử thách tầng phù ấn [Thần thức≥20] → EXP+35, Skill phongan_phong_an (chance 0.7; fail: HP-22)
2. Sao chép phù văn để bán → Đá+50
3. Tĩnh tâm tu luyện → EXP+25, HP%+10
bc_thu_chien_vu — Thú Chiến Vực	1. Bước vào đấu trường [Thể chất≥22] → Đánh e_yeu_loi (60 EXP/55 Đá)
2. Lĩnh ngộ chiến ý → EXP+40, Đá+20
3. Tìm di vật cũ → Bảo art_can_co_chau (chance 0.55; fail: EXP+10)
bc_cuu_u — Cửu U Động	1. Đi sâu vào động → Đánh e_hoang_ao (55 EXP/0 Đá)
2. Thắp phù trấn u → EXP+30, Skill phongan_choang (chance 0.6; fail: HP-25)
3. Rút lui → EXP+10
bc_dong_thien — Động Thiên Phúc Địa	1. Bế quan ba ngày → EXP+60, HP%+15
2. Luyện hóa linh khí thành đan → EXP+20, HP%+25
3. Thu thập linh dược → Đá+60
bc_ma_nguc_di_tich — Ma Ngục Di Tích	1. Xông vào Ma Ngục Di Tích [Thể chất≥34] → Đánh e_elite_ma (120 EXP/90 Đá)
2. Hấp thu ma khí → EXP+55, NL%+15 (chance 0.5; fail: HP-40)
3. Phong ấn di tích lại → EXP+25
bc_thai_co — Thái Cổ Chiến Trường	1. Nhặt di vật chiến trường [Thần thức≥30] → Bảo art_vinh_hang_can_co (chance 0.45; fail: HP-30)
2. Tế bái oán linh → EXP+45, HP%+10
3. Chiến đấu với oán linh → Đánh e_ma_the (70 EXP/65 Đá)
bc_hon_dien — Hồn Điện Tổng Đàn	1. Lẻn vào thư khố Hồn Điện [Thần thức≥32] → EXP+90, Bảo art_hon_dien_an (chance 0.5; fail: HP-45)
2. Trả lại một mảnh Dị Hỏa cho Hồn Điện → EXP+60, Karma+2
3. Niệm chú phong tỏa điện đường rồi rời đi → EXP+40, Karma+1
bc_linh_lo_dinh — Linh Lộ Đỉnh	1. Bước vào cột sáng [Thể chất≥38, Thần thức≥38] → EXP+100, Bảo art_linh_lo_an (chance 0.55; fail: HP-40)
2. Khắc thêm một cái tên lạ lên vách đá → EXP+70, Karma+2
3. Ngồi tĩnh tâm bên cột sáng → EXP+50, HP%+25
bc_thuong_co_cong — Thương Khung Bảng	1. Thử khắc tên mình lên bảng [Thể chất≥46, Thần thức≥46] → EXP+150, Bảo art_dai_thien_an (chance 0.45; fail: HP-55)
2. Để lại một lời nhắn cho kẻ đi sau → EXP+80, Karma+2
3. Quan sát ba đạo từ xa rồi rút lui → EXP+45
Sự kiện ngoại truyện — 18 bước
Bước	Lựa chọn → ảnh hưởng
st_thach_phu_2 — Đêm Thạch Phù gọi (bước 1 của story_thach_phu)	1. Bước vào cánh cửa, đối diện tiếng gọi → EXP+35, HP-12
2. Đặt Thạch Phù xuống đất, niệm chú trấn áp → EXP+15, Đá+20
3. Ném Thạch Phù ra xa, cắt đứt liên hệ → Đá+45, Karma-1
st_thach_phu_3 — Tàn hồn Viễn Cổ (bước 2 của story_thach_phu)	1. Thôn phệ Tổ Phù → EXP+30, NL%+25, Karma-2, Cờ ma_seed
2. Phong ấn Tổ Phù, khép lại cửa Viễn Cổ → EXP+35, Đá+30, Karma+2, Cờ sealed_relic
st_lam_gia_2 — Kẻ đứng sau võ đài (bước 1 của story_lam_gia)	1. Nhận túi linh thạch, giữ im lặng → Đá+60, Karma-2, Cờ wolf_deal
2. Từ chối, thách đấu kẻ đứng sau → Karma+1, Đánh e_elite_wolf (45 EXP/50 Đá)
3. Nhận tiền rồi báo cho Lâm gia → EXP+18, Đá+30, Karma+1, Cờ lam_gia_tip
st_lam_gia_3 — Đêm huyết thù (bước 2 của story_lam_gia)	1. Sát cánh cùng Lâm gia → EXP+35, Karma+2
2. Chỉ đứng nhìn, thu lợi từ cả hai → Đá+70, Karma-2, Cờ profiteer
st_am_khoi_2 — Kẻ mặc áo đen (bước 1 của story_am_khoi)	1. Đi theo hắn một đoạn, nghe điều kiện → EXP+30, Karma-1, Cờ am_khoi_debt
2. Từ chối, cắt đuôi hắn → EXP+20, Karma+2
st_am_khoi_3 — Âm Khôi đàm phán (bước 2 của story_am_khoi)	1. Trả ân tình bằng linh thạch → Đá-45, Karma+1
2. Ghi danh làm mật đệ tử Âm Khôi Tông → EXP+40, Karma-3, Cờ am_khoi_member
3. Lật mặt, đánh một trận → Karma+2, Đánh e_elite_hoang (70 EXP/60 Đá)
st_hoa_tong_2 — Người áo xanh (bước 1 của story_hoa_tong)	1. Dùng hết đan dược mang theo để cứu → Đá-20, Karma+2, Cờ hoa_saved
2. Cắt thuốc cầm máu rồi bỏ đi → EXP+15, Karma+1
3. Lục túi nàng rồi bỏ đi → Đá+40, Karma-3, Cờ hoa_robbed
st_hoa_tong_3 — Hoa Tông báo đáp (bước 2 của story_hoa_tong)	1. Nhận lời hướng dẫn y thuật → EXP+25, Karma+1
2. Chỉ xin một viên đan hồi phục → EXP+10, HP%+35
st_di_hoa_2 — Hỏa bốn phương (bước 1 của story_di_hoa)	1. Thu cả bốn luồng vào đan điền → EXP+60 (chance 0.6; fail: HP-35)
2. Chọn một luồng, học cách nói chuyện với lửa → EXP+40, Karma+1
3. Đập vỡ tất cả, nhốt lửa dưới đáy hang → EXP+30, Karma+2
st_di_hoa_3 — Dược Lão dặn dò (bước 2 của story_di_hoa)	1. Nhận lời Dược Lão, giữ Dị Hỏa cho riêng mình → EXP+80, Karma+1, Bảo art_di_hoa_hoan, Lore lore_di_hoa
2. Chia Dị Hỏa cho dân làng quanh núi → EXP+45, Karma+3
3. Đem Dị Hỏa bán cho Hồn Điện → Đá+120, Karma-4
st_linh_lo_2 — Người canh Linh lộ (bước 1 của story_linh_lo)	1. Dùng sức mạnh đưa hắn quay lại Linh lộ → EXP+35, Đá-30, Karma+2, Cờ muc_tren_lo
2. Bước qua hắn, đi tiếp → EXP+20, Karma-2
3. Đổi tên hắn lấy một lời hứa → EXP+25, Cờ muc_no
st_linh_lo_3 — Đại Thiên Thế Giới — Thương Khung Bảng (bước 2 của story_linh_lo)	1. Ghi danh Đại Thiên, chọn đường của mình → EXP+70, Skill loi_tinh_anh, Lore lore_linh_lo
2. Rút lui, giữ con đường nhỏ của riêng mình → EXP+30, Karma+1
st_hop_nhat_2 — Ba đạo giao thoa (bước 1 của story_hop_nhat)	1. Ngồi xuống, nghe ba người kể → EXP+80, Karma+1, Lore lore_hop_nhat
2. Đưa tay chạm vào Thương Khung Bảng, tự mình tìm đáp án → EXP+55 (chance 0.6; fail: HP-35)
3. Rút lui, báo tin cho cả ba thế lực → Đá+80, Cờ ba_the_luc
st_hop_nhat_3 — Chân tướng Đại Thiên Thế Giới (bước 2 của story_hop_nhat)	1. Nhận Ấn Đại Thiên, nối lại ba đạo → EXP+100, Karma+1, Bảo art_dai_thien_an, Lore lore_hop_nhat
2. Để ba đạo tự do, không ai đứng trên ai → EXP+60, Karma+3
3. Đứng giữa, lấy cả ba làm của mình → EXP+70, Đá+150, Karma-5, Cờ ba_dao_doan
st_thach_phu_4 — Thạch Phù khai mở (bước 3 của story_thach_phu)	1. Cầm lấy hạt sáng, hoàn toàn dung hợp Thạch Phù → EXP+70, HP-20, Bảo art_to_thach
2. Trả Thạch Phù về đất → EXP+35, Karma+2
3. Niêm phong Thạch Phù trong hộp gỗ rồi mang đi → EXP+45, Cờ thach_phu_sealed
st_di_hoa_4 — Lửa về bốn phương (bước 3 của story_di_hoa)	1. Dùng Dị Hỏa luyện lại căn cơ → EXP+95, HP-22, Bảo art_thon_phe_hoa
2. Thả Dị Hỏa về trời → EXP+50, Karma+2
3. Giữ một mảnh, trao ba mảnh cho Hồn Điện → Đá+90, Karma-2
st_linh_lo_4 — Đỉnh Linh lộ (bước 3 của story_linh_lo)	1. Khắc nốt nét cuối → EXP+110, Bảo art_linh_lo_an
2. Bỏ dở, quay lưng xuống núi → EXP+55
3. Khắc thêm tên một người đã khuất bên cạnh → EXP+70, Karma+2
st_hop_nhat_4 — Ba đạo một gốc (bước 3 của story_hop_nhat)	1. Đứng vào điểm hội tụ, giữ ba đạo cùng sáng → EXP+150, Bảo art_dai_thien_an
2. Chỉ giữ con đường của mình → EXP+80
3. Ghi tên cả ba nhân vật chính lên bảng → EXP+100, HP-16, Karma+2
Ngoại truyện — 7 chuỗi, phần thưởng hoàn thành
Ngoại truyện	Số bước	Mở từ sự kiện	Thưởng khi hoàn thành	Lore
story_thach_phu — Thạch Phù chi mê	3	ev_thach_phu	EXP+70, Đá+40, Bảo art_to_thach	lore_thach_phu
story_lam_gia — Lâm gia huyết thù	2	ev_lam_gia	EXP+80, Đá+50, Bảo art_thanh_thien_long	lore_lam_gia
story_am_khoi — Bóng tối Âm Khôi Tông	2	ev_ma_nguc	EXP+70, Đá+40, Bảo art_vinh_hang_ao_ma	lore_am_khoi
story_hoa_tong — Hoa Tông y duyên	2	ev_hai_linh	EXP+60, Đá+45, Bảo art_bach_thao	lore_hoa_tong
story_di_hoa — Dị Hỏa bốn phương	3	ev_dptk_di_hoa	EXP+120, Đá+60, Bảo art_di_hoa_hoan	lore_di_hoa
story_linh_lo — Linh lộ Mục vực	3	ev_dct_muc_vuc	EXP+130, Đá+70, Skill loi_tinh_anh	lore_linh_lo
story_hop_nhat — Hội Tụ Ba Đạo	3	ev_vdck_dai_thien	EXP+180, Đá+100, Bảo art_dai_thien_an	lore_hop_nhat
