STORY PLAN — Kế hoạch nội dung & cân bằng cho STORY.md
Tài liệu độc lập với UI và engine. Có thể đem sang bất kỳ agent/khung game nào: chỉ cần giữ đúng hợp đồng dữ liệu (mục 2–3), khung cân bằng (mục 4–6) và bộ kiểm thử (mục 7–9). Nguồn cốt truyện duy nhất là STORY.md. Mọi văn bản truyện nằm ở đó; UI/engine chỉ đọc lại, không chứa nội dung truyện.

1. Mục tiêu
Một nguồn duy nhất: toàn bộ sự kiện, bí cảnh, ngoại truyện, sổ tay thế giới nằm trong STORY.md; sửa file là thay đổi game mà không đụng code UI.
Độ khó trung bình: người chơi tăng cảnh giới vừa đủ để theo kịp vực; chọn sai hoặc chơi ngây thơ vẫn có thể chết.
Thủ lĩnh đa hệ: mỗi thủ lĩnh có hệ khác nhau, phủ đủ 10 hệ chiến đấu, buộc người chơi đổi chiêu/hệ để thắng.
Bảo vật có tầng bậc: phẩm cấp bảo vật mở dần theo vực; không có bảo vật đơn lẻ nào biến người yếu thành bất tử.
Bí cảnh có hạn: mỗi bí cảnh chỉ mở vài tầng rồi biến mất, hồi lâu mới mở lại; có thể vào hụt, thất bại, hoặc bỏ đi tu luyện rồi quay lại (nếu còn kịp).
Kiểm chứng bằng test: bộ test tự động xác nhận các điều trên mỗi lần sửa STORY.
2. Hợp đồng dữ liệu — cú pháp STORY.md
2.1 Cấu trúc file
Tiêu đề: # <tên thế giới> — Cốt truyện & Thế giới (STORY.md).
Chú thích cú pháp: dòng <!-- ... --> bị bỏ qua khi đọc.
Mục: ## NHÓM ... là nhãn người đọc, bộ đọc bỏ qua (không khớp mẫu ## event|bicanh|story|lore).
Đối tượng: một dòng ## <loại> <id> mở một khối, với <loại> ∈ event | bicanh | story | lore. Id chỉ dùng chữ, số, _, - (id không dấu cách; dấu tiếng Việt trong id bí cảnh hiện có được chấp nhận nhưng hạn chế dùng).
Thuộc tính: mỗi dòng khoá: giá trị. Nhiều giá trị cách nhau ;. Giá trị số không có dấu phân cách nghìn.
Lựa chọn: choice: <nhãn> bắt đầu một lựa chọn; fail: <mô tả> bắt đầu kết quả thất bại của lựa chọn hiện tại.
Không dùng dấu # đầu dòng cho nội dung văn xuôi (sẽ bị coi là mục).
2.2 Sự kiện / bí cảnh
## event ev_thach_phu            (hoặc ## bicanh bc_...)
title: Thạch Phù trong hang núi
text: Một đoạn mô tả ngắn (1–2 câu).
group: extra                    (tuỳ chọn: xếp vào sự kiện điều kiện/rẽ nhánh)
chain: story_x                  (tuỳ chọn: thuộc ngoại truyện nào)
chainStep: 2                    (tuỳ chọn: bước thứ mấy trong ngoại truyện)
ttl: 3                          (chỉ bí cảnh: số tầng còn mở kể từ lúc xuất hiện)
cooldown: 16                    (chỉ bí cảnh: số tầng phải chờ trước khi mở lại)
choice: <nhãn lựa chọn>
hint: <gợi ý ngắn>
pros: <ưu điểm 1>; <ưu điểm 2>
cons: <nhược điểm 1>; <nhược điểm 2>
reqFlag/reqKarmaMin/reqKarmaMax/reqRealmMin/reqElement/reqBody/reqSpirit: <điều kiện>
outcome: <mô tả kết quả>
exp/stones/hp/hpPct/nlPct/karma/artifact/skill/fight/fightExp/fightStones/fightArtifact/flags/startStory/lore/age: <giá trị>
chance: 0.7                     (tỉ lệ thành công, (0,1]; nếu <1 BẮT BUỘC có `fail:`)
fail: <mô tả thất bại>
failHp/failStones/failExp: <giá trị phạt khi thất bại>
ending: peaceful                (kết thúc hành trình bình yên — kết thúc ngay)
pros/cons có thể bỏ trống: bộ đọc tự suy ra từ outcome (và từ chance → “% thất bại”).
reqBody → bodyMin (thể chất tối thiểu), reqSpirit → spiritMin (thần thức tối thiểu).
choice đầu tiên là lựa chọn truyền thừa/bảo vật chính của bí cảnh; nên có chance < 0.75 hoặc fight.
Mỗi sự kiện/bí cảnh phải có ≥ 3 lựa chọn (hiện tại 3–4); ít nhất một lựa chọn “an toàn” (không mất gì) hoặc “rời đi”.
2.3 Ngoại truyện (## story <id>)
## story story_thach_phu
title: ...
tagline: <một câu>
intro: <mở đầu>
steps: st_thach_phu_2; st_thach_phu_3
rewardText: <mô tả phần thưởng>
rewardExp: 60
rewardStones: 40
rewardArtifact: art_...
rewardSkill: ...
lore: lore_thach_phu
steps liệt kê id các event có chain: <story_id> và chainStep: 1..n (bước 1 mở từ lựa chọn có startStory: <story_id>).
2.4 Sổ tay thế giới (## lore <id>)
## lore lore_viem_thanh
title: Viêm Thành ngoại vi
category: region | faction | character | item | lore
hint: <dòng gợi ý ngắn trong sổ tay>
text: <đoạn văn mở khoá>
2.5 Tham chiếu chéo (phải luôn tồn tại)
artifact → id trong bảng bảo vật; skill → id kỹ năng; fight/fightArtifact/kẻ địch → id trong bảng kẻ địch; lore → id lore; startStory/chain/steps → id ngoại truyện; vực events/bicanh → id sự kiện/bí cảnh.

2.6 Gói xuất cho agent khác
Xuất được bằng script (hoặc tự viết tương đương) ra JSON + Markdown:

meta (tiêu đề, mô tả, nguồn, ngày xuất, counts),
world (realms, elements, regions, sects, origins, enemies, artifacts, skills),
events, bicanh, extraEvents, stories (kèm steps đã bung đầy đủ), lore, storyEvents.
Mỗi sự kiện giữ nguyên id, title, kind, storyId/storyStep, text, choices[]; mỗi lựa chọn giữ label, hint, requires, pros, cons, outcome (kể cả fail, chance, ttl, cooldown ở cấp sự kiện).
3. Danh mục hiện tại (mốc tham chiếu)
Khối	Số lượng	Ghi chú
Kỳ ngộ (event)	47	3–4 lựa chọn/sự kiện (11 kỳ ngộ gốc + 32 sự kiện mở rộng theo 9 vực)
Bí cảnh (bicanh)	11	3 lựa chọn/bí cảnh, có ttl/cooldown
Sự kiện điều kiện (group: extra)	8	rẽ nhánh theo cờ/nhân quả/hệ
Sự kiện ngoại truyện (chain)	18	7 ngoại truyện (2–3 bước)
Ngoại truyện (story)	7	4 chuỗi 2 bước + 3 chuỗi 3 bước
Lore	24	region/faction/character/item/lore
Tổng sự kiện	84	47 + 11 + 8 + 18 = 84 sự kiện, 248 lựa chọn
Vực	9	5–7 tầng/vực, vực cuối 7 tầng
Cảnh giới	11	Tạo Khí → Thượng Cổ
Hệ tu luyện	11	10 hệ chiến đấu + Bị động
Tông môn	13	kèm cộng hưởng
Xuất thân	15	11 tu sĩ + 4 phàm nhân
Kẻ địch	61	thường / tinh anh / thủ lĩnh / boss cuối
Bảo vật	39	3 phẩm cấp × 10 hệ + 7 trung tính + 2
Kỹ năng	66	5 chủ động/hệ (tầng 1–3) + 1 bị động/hệ + 1 bị động chung
Thứ tự vực và cảnh giới kỳ vọng (chỉ số vực 0…8):

#	Vực	Số tầng	Cảnh giới kỳ vọng	Sự kiện trong kho	Bí cảnh
0	Viêm Thành ngoại vi	5	0	12	Động Thiên Phúc Địa, Hồng Hoang Tháp
1	Lôi Uyên Sơn	5	1	10	Hồng Hoang Tháp, Phù Sư Tháp, Động Thiên Phúc Địa
2	Đại Hoang	5	2	11	Viễn Cổ Bí Tàng, Thú Chiến Vực, Cửu U Động
3	Loạn Ma Hải	6	3	9	Phù Sư Tháp, Viễn Cổ Bí Tàng, Động Thiên, Thú Chiến Vực
4	Yêu Vực	6	4	8	Thú Chiến Vực, Cửu U Động, Hồng Hoang Tháp
5	Dị Ma Vực	7	5	9	Ma Ngục Di Tích, Thái Cổ Chiến Trường, Cửu U Động
6	Gia Mã Đế Quốc	6	6	8	Hồn Điện Tổng Đàn, Động Thiên, Phù Sư Tháp
7	Bắc Linh Viện · Mục Vực	6	7	8	Linh Lộ Đỉnh, Thú Chiến Vực, Động Thiên
8	Đại Thiên Thế Giới · Thương Khung Bảng	7	8	8	Thương Khung Bảng, Hồn Điện Tổng Đàn, Ma Ngục Di Tích, Thái Cổ
—	Trận cuối	—	10	—	Tà Thần (e_final, hệ Phong Ấn)
Ghi chú: mỗi vực có 8–12 mục trong kho events (tổng 83 lượt tham chiếu, 55 id khác nhau — vì một số sự kiện dùng chung như ev_tong_mon, ev_thuong_hoi, ev_vien_co_bi_thuoc, ev_cho_ma, ev_ma_dao, ev_ban_dao, ev_cuu_nguoi, ev_tong_mon_chon, ev_dptk_di_hoa, ev_dct_muc_vuc, ev_vdck_dai_thien). Mỗi vực có ≥ 8 kỳ ngộ khác nhau và ≥ 3 kỳ ngộ riêng của vực.

Ba bí cảnh cao cấp không xuất hiện ở 6 vực đầu: bc_hon_dien (vực 6+), bc_linh_lo_dinh (vực 7+), bc_thuong_co_cong (vực 8).

4. Công thức nền (để hiệu chuẩn số liệu STORY)
Các hằng số dưới đây thuộc engine/khung game; agent khác có thể thay số tương đương nhưng phải giữ tỉ lệ giữa các bảng.

Cảnh giới: mốc tu vi [0, 120, 300, 600, 1050, 1700, 2600, 3800, 5200, 7000, 9200] (11 cảnh giới).
Cộng theo cảnh giới (mỗi bậc): sinh lực +48, công +10, thủ +6, nguyên lực +4.
Thọ nguyên (năm cộng thêm): [0, 30, 80, 150, 260, 400, 600, 900, 1400, 2000, 3000]; phàm nhân khởi đầu 68–76, tu sĩ 90+.
Thể chất = round(maxHp/10 + def×0.5); Thần thức = round(maxNl×1.5 + cảnh giới×2).
Khắc hệ: mạnh ×1.35, yếu ×0.75, bị khắc ×0.8, được yếu ×1.25, còn lại ×1.
Hỏa khắc Phong, yếu trước Thủy; Thủy khắc Hỏa, yếu trước Thổ; Thổ khắc Thủy, yếu trước Phong; Lôi khắc Thủy, yếu trước Thổ; Phong khắc Thổ, yếu trước Hỏa.
Thể thuật, Nhẫn cụ, Phong ấn, Ảo thuật, Y thuật trung tính (không mạnh/yếu hệ nào) → thủ lĩnh các hệ này đòi hỏi chiến thuật (hồi máu, kháng, sát thương thuần) thay vì chọn hệ khắc.
Sức mạnh kỹ năng theo tầng: chiêu đắt nhất cùng hệ phải mạnh hơn chiêu rẻ nhất ít nhất ×1.2 (power × số đòn).
Kẻ địch: chỉ số nhân theo scale khi cần (mặc định 1).
5. Khung cân bằng STORY
5.1 Kinh tế phần thưởng sự kiện
Mỗi sự kiện: 1 lựa chọn an toàn (exp nhỏ, không rủi ro); 1–2 lựa chọn rủi ro (reward cao hơn ~1.5–2×, có chance 0.45–0.8 hoặc fight); có thể có 1 lựa chọn kể chuyện (mở lore/ngoại truyện, không thưởng lớn).
chance thuộc (0,1); nếu < 1 bắt buộc có fail: và ít nhất một trong failHp/failStones/failExp (phạt không được vượt quá thưởng thành công).
hp (chấp nhận) chỉ dùng dạng âm nhỏ ở sự kiện rủi ro (-8 đến -22); trần cho sự kiện trong kho vực (được random.test.ts kiểm chứng): exp ≤ 80, stones ≤ 65, failHp ≤ 40; bí cảnh/ngoại truyện cuối game có thể cao hơn (tới exp 150, stones 150).
Lựa chọn mở ngoại truyện (startStory) nên kèm hint/pros “Mở khóa ngoại truyện” (bộ đọc tự thêm nếu thiếu).
Lựa chọn kết thúc: ending: peaceful chỉ dùng ở sự kiện đời thường (hiện có 2 lựa chọn ở NHÓM 8), phải là lựa chọn rõ ràng chủ đích (đi tu hoặc về sống an yên).
age: dùng ở sự kiện đời thường để “thời gian trôi” (làm già người chơi).
5.2 Bí cảnh & truyền thừa — có hạn, có điều kiện
Bí cảnh	ttl	cooldown	Điều kiện chính	Lựa chọn chính	Chiến đấu
Hồng Hoang Tháp	3	10	không	—	e_loi_thu
Động Thiên Phúc Địa	3	8	không	thưởng an toàn	—
Phù Sư Tháp	3	12	Thần thức ≥ 20	chance 0.7	—
Thú Chiến Vực	3	12	Thể chất ≥ 22	chance 0.55 → art_can_co_chau	e_yeu_loi
Cửu U Động	3	14	không	chance 0.6	e_hoang_ao
Viễn Cổ Bí Tàng	3	16	Thần thức ≥ 18	chance 0.5 → art_thon_phe_to_phu	e_elite_hoang
Ma Ngục Di Tích	2	20	Thể chất ≥ 34	chance 0.5	e_elite_ma
Thái Cổ Chiến Trường	2	22	Thần thức ≥ 30	chance 0.45 → art_vinh_hang_can_co	e_ma_the
Hồn Điện Tổng Đàn	2	24	Thần thức ≥ 32	chance 0.5 → art_hon_dien_an	—
Linh Lộ Đỉnh	2	26	Thể chất ≥ 38 và Thần thức ≥ 38	chance 0.55 → art_linh_lo_an	—
Thương Khung Bảng	2	30	Thể chất ≥ 46 và Thần thức ≥ 46	chance 0.45 → art_dai_thien_an	—
Quy tắc bắt buộc cho mỗi bí cảnh:

ttl ≥ 2, cooldown > ttl và cooldown ≥ 8 (đủ lâu để “vài vực sau mới mở lại”).
Luôn có một lựa chọn rời đi (không thưởng, không phạt) để người chơi không bị kẹt.
Lựa chọn bảo vật chính: chance ≤ 0.75, có fail:; lựa chọn mạnh nhất thường đi kèm chiến đấu hoặc điều kiện reqBody/reqSpirit.
Yêu cầu thể chất/thần thức phải vượt khả năng người chơi mới (xem mục 6) nhưng đạt được bởi người chơi cảnh giới cao hơn 1–2 bậc hoặc có bảo vật/đột phá tương ứng; thông báo khi thiếu: Cần thể chất ≥ X (hiện Y) / Cần thần thức ≥ X (hiện Y).
Bản đồ chỉ được hiển thị bí cảnh đang mở hoặc đã hồi xong. Nếu không còn bí cảnh khả dụng thì thay bằng nút trận đánh.
Khi bí cảnh xuất hiện, ghi until = step + ttl. Hết hạn thì node bị chặn khi bấm: ghi log “Cấm địa đã khép lại từ lâu, chỉ còn lại một khoảng đất trống.”, làm mới bản đồ, ở lại màn hình bản đồ. Các bí cảnh khác vẫn tiếp tục hồi riêng.
Mỗi lần rời cửa hàng / qua tầng / qua vực, step tăng 1 (vực mới +1) và bí cảnh hết hạn bị đóng (chuyển sang hồi nextAt = step + cooldown).
Mật độ bản đồ: 3 nút/tầng (tầng 0 cố định 3 nút không có bí cảnh; tầng thủ lĩnh chỉ 1 nút). Trọng số: trận 36, sự kiện 20, bí cảnh 14, cửa hàng 9, tĩnh tu 9, tinh anh 10 (tầng ≥ 2). Tỉ lệ nút bí cảnh thực nghiệm trên 1500 bản đồ tầng 1 phải nằm trong 0.11–0.21.

5.3 Bảo vật — tầng bậc theo vực
Ba phẩm cấp: linh < huyen < than. Sức mạnh trung bình và tối đa phải tăng nghiêm ngặt theo thứ tự này (điểm sức mạnh = tổng các mods quy đổi).
Giới hạn theo vực: vực 0–2 chỉ linh; vực 3–4 mở huyen; vực 5+ mở than.
Bảo vật trung tính có vực tối thiểu: art_to_thach (1), art_can_co_chau (1), art_hon_dien_an (5), art_di_hoa_hoan (5), art_vien_co_bi_thuoc (6), art_linh_lo_an (6), art_dai_thien_an (7). Ở vực 0 không được rơi bảo vật trung tính mạnh; vực 7 có đủ 7.
Cửa hàng và phần thưởng chiến đấu phải lọc theo artifactAllowedAtRegion(id, regionIndex); không bán/drop bảo vật vượt hạn vực.
Không có bảo vật nào (hay 3 bảo vật cùng lúc) giúp người chơi cảnh giới 3 thắng Tà Thần > 20% sau 30 lần mô phỏng.
5.4 Kẻ địch & thủ lĩnh
Quy tắc dữ liệu:

Mỗi vực ≥ 4 kẻ địch thường; 1+ tinh anh; 1 thủ lĩnh riêng (không trùng id giữa các vực). Tinh anh và thủ lĩnh đều đánh dấu isBoss.
Chỉ số phải tăng nghiêm ngặt theo vực: hp(boss) > hp(elite) > hp(normal); boss vực sau mạnh hơn boss vực trước cả hp/atk/def; bước tăng hp giữa hai boss liên tiếp < 2.2 lần; boss cuối mạnh hơn boss vực 8.
Khung hợp lý cho boss: hp > 100, atk > 10, atk/hp < 0.4, def/hp < 0.12; ≥ 2 kỹ năng (boss cuối ≥ 5).
Phủ hệ: 10 thủ lĩnh/boss (9 vực + cuối) phủ đủ 10 hệ chiến đấu; boss cuối hệ Phong Ấn.
Tinh anh và thường dùng đúng hệ của vực; kỹ năng phải tồn tại trong bảng kỹ năng.
Bảng hiệu chuẩn thực tế (tỉ lệ thắng trung bình trên 10 hệ, 40 mô phỏng/hệ, seed cố định; “khéo” = biết đổi chiêu, “ngây thơ” = chỉ đánh thường; bảo vật = 1–3 món cùng hệ):

#	Thủ lĩnh (id)	Hệ	HP/ATK/DEF	CG kỳ vọng	Khéo	Thấp hơn 1 CG	Ngây thơ	Tinh anh (HP/ATK/DEF, hệ)
0	Viêm Thành Thành Vệ (e_boss_viem)	Hỏa	130/15/6	0	0.60	—	0.13	110/18/6 Nhẫn cụ
1	Lôi Yêu Soái (e_boss_loi)	Lôi	205/23/9	1	0.77	0.04	0.23	185/28/11 Lôi
2	Hoàng Phủ Thạch (e_boss_hoang)	Thổ	280/31/10	2	0.76	0.04	0.21	260/35/15 Thổ
3	Loạn Ma Hải Chủ (e_boss_hai)	Thủy	450/54/22	3	0.59	0.15	0.01	380/48/20 Thủy
4	Thiên Long Yêu Soái (e_boss_yeu)	Phong	560/66/26	4	0.58	0.24	0.04	480/62/24 Phong
5	Dị Ma Vương (e_boss_ma)	Ảo thuật	850/92/36	5	0.62	0.13	0.00	700/82/34 Lôi
6	Hồn Điện Đan Tôn (e_boss_van_lam)	Y thuật	1150/115/45	6	0.76	0.56	0.00	800/93/36 Hỏa
7	Hắc Long Chí Tôn (e_boss_hac_long)	Thể thuật	1280/128/48	7	0.69	0.51	0.00	890/103/40 Lôi
8	Khí Linh Thương Khung (e_boss_thuong_co)	Nhẫn cụ	1500/140/55	8	0.62	0.47	0.01	1000/118/46 Lôi
—	Tà Thần (e_final)	Phong Ấn	1850/150/58	10	0.61	0.37 (thiếu 2 CG)	0.00	—
Ngưỡng chấp nhận (dùng cho test, mục 7): thủ lĩnh ở cảnh giới kỳ vọng 0.55–0.97; thấp hơn 1 cảnh giới 0.01–0.85; chỉ đánh thường < 0.35; boss cuối ở cảnh giới 10 0.55–0.95, ngây thơ < 0.25, thiếu 2 cảnh giới thấp hơn rõ rệt. Khi sửa STORY (thêm bí cảnh/bảo vật/sự kiện), nếu bảng hiệu chuẩn lệch khỏi ngưỡng, điều chỉnh số liệu STORY/kẻ địch, không nới ngưỡng test (trừ khi cập nhật đồng thời cả bảng này lẫn test).

5.5 Ngẫu nhiên hóa sự kiện & lựa chọn — chống học thuộc lòng
Mục tiêu: mỗi lượt chơi đi qua cùng cốt truyện và cùng bản đồ vực, nhưng sự kiện xuất hiện và thứ tự lựa chọn không bao giờ giống hệt lần trước, nên người chơi không thể “học thuộc thứ tự đáp án”.

Quy tắc bắt buộc:

Xáo thứ tự lựa chọn tại thời điểm mở (openEventShuffled → shuffle(rng, choices), Fisher–Yates có seed). Áp dụng cho cả sự kiện thường, bí cảnh và từng bước ngoại truyện (showPendingStory). Phải tạo bản sao, không sửa dữ liệu gốc; không làm mất, nhân đôi hay thay đổi nội dung/requires/outcome của lựa chọn.
Pool sự kiện theo vực + cửa sổ chống lặp: recentEvents lưu tối đa 4 id sự kiện gần nhất thuộc vực hiện tại; eventPoolFor(state) loại các id này khỏi region.events khi sinh bản đồ; nếu pool rỗng (đã gặp gần hết) thì quay về toàn bộ danh sách vực. Sự kiện ngoại truyện/bí cảnh không nằm trong region.events nên không chiếm chỗ trong cửa sổ.
Sự kiện chỉ thuộc đúng vực: generateMap nhận opts.eventPool (mặc định region.events); không sinh sự kiện ngoài danh sách vực. Tầng 0 vẫn cố định 1 nút sự kiện lấy từ kho vực.
Tất định theo seed: toàn bộ RNG đi qua state.rng; cùng seed → cùng thứ tự xáo và cùng ánh xạ bản đồ; seed khác → phân bố đều (mỗi hoán vị của 3 phần tử xuất hiện, phân bố không lệch hẳn về một phía).
Không đổi luật cân bằng: mọi sự kiện vực vẫn ≥ 3 lựa chọn, có ≥ 1 lối an toàn, chance < 1 phải có fail, failHp không giết ngay (HP ≥ 1); trần thưởng theo mục 5.1.
Kiểm chứng: bộ tests/random.test.ts (mục 7.3-E) — 15 ca, gồm phân bố hoán vị, không mất/nhân đôi lựa chọn, khóa lựa chọn giữ nguyên sau xáo, 1200 bản đồ/vực phủ đều toàn bộ kho, 160 lượt liên tiếp không lặp trong 4 lượt gần nhất, kho cạn vẫn quay vòng, và các trần an toàn/cân bằng.

6. Quy trình chỉnh STORY an toàn
Sửa STORY.md (hoặc bảng kẻ địch/bảo vật/vực nếu có tách riêng). Không chèn văn bản truyện vào UI/engine.
Kiểm tra nhanh: mọi id tham chiếu tồn tại; chance < 1 có fail:; bí cảnh có ttl/cooldown/lựa chọn rời đi; yêu cầu reqBody/reqSpirit cao hơn người chơi vực đó nhưng đạt được ở vực kế tiếp.
Chạy bộ test (mục 7). Nếu cân bằng lệch → tính lại theo bảng ở 5.4/5.2.
Xuất lại gói JSON/Markdown cho agent khác sau khi test xanh.
Chạy kiểm tra cuối của dự án (ví dụ lint + build) nếu có.
Nguyên tắc người chơi không bị kẹt:

Người yếu gặp bí cảnh không đủ điều kiện → thấy lý do “Cần thể chất/thần thức ≥ X (hiện Y)”; có thể quay lại sau (nếu còn hạn) hoặc bỏ qua và đi vực khác tu luyện.
Bí cảnh biến mất → chỉ còn đất trống, không có trạng thái treo; bí cảnh mở lại sau cooldown tầng.
Chơi ngây thơ trước thủ lĩnh → thua (không phải bất khả thi tuyệt đối ở vực đầu); chơi đúng chiêu + đúng cảnh giới → thắng.
7. Chiến lược kiểm thử (testing strategy)
7.1 Mô hình kiểm thử
Kiểm thử ở tầng dữ liệu + mô phỏng, không phụ thuộc UI: đọc STORY.md qua bộ đọc chuẩn (hoặc dùng JSON xuất) và chạy lại chiến đấu bằng chính các công thức của mục 4.
Tất cả test dùng seed cố định (seed_i = 1000 + i × 7919), số lần mô phỏng cố định (15–60), nên kết quả lặp lại giữa các lần chạy, không bị flaky.
Không so sánh chuỗi văn bản truyện (trừ vài chuỗi thông báo của engine như “Cấm địa đã khép lại”, “Cần thể chất ≥”, “Thọ nguyên”), nên sửa văn xuôi STORY không làm vỡ test.
Mỗi test báo lỗi kèm id đối tượng (expect(giáTrị, 'e_boss_yeu ở cảnh giới 4')) để định vị nhanh khi fail.
7.2 Hợp đồng bộ mô phỏng (adapter cho agent khác)
Để tái dùng bộ test trên engine khác, cài đặt các hàm sau (hiện nằm trong tests/helpers/sim.ts):

EXPECTED_REALM = [0,1,2,3,4,5,6,7,8]; FINAL_REALM = 10; BENCH_ORIGIN = 'orig_lam_dong';
makeBenchPlayer({ element, realm, artifacts?, originId? }): Player
  // tạo người chơi mẫu: mở toàn bộ kỹ năng tới cảnh giới đó, trang bị `artifacts` bảo vật cùng hệ, đầy máu/nguyên lực
chooseAction(player, combat, mode: 'smart' | 'naive')
  // smart: hồi máu khi HP < 45%; lá chắn khi HP < 70% và chưa có; còn lại chọn chiêu sát thương
  //        điểm cao nhất = power × số đòn × hệ số khắc × (1 + ignoreDef×0.6) + DOT + ưu tiên khống chế
  // naive: chỉ đánh thường
simulateCombat(player, enemyId, mode, seed): { won, turns, hpPctLeft, opponentHpPctLeft }
winRate(player, enemyId, mode, trials): { rate, avgTurns, avgHpLeft }
Người chơi bench luôn bắt đầu trận với đầy máu/nguyên lực; mỗi lần mô phỏng sao chép người chơi để không nhiễm trạng thái.

7.3 Các bộ test bắt buộc
Bộ test gồm 5 file, 65 ca (chạy pnpm test / npx vitest run, ~8–13 giây):

File	Số ca	Bao phủ
tests/story.test.ts	21	Toàn vẹn STORY + quy tắc dữ liệu
tests/bicanh.test.ts	11	Vòng đời bí cảnh có hạn
tests/balance.test.ts	14	Cân bằng chiến đấu, bảo vật, hệ
tests/lifespan.test.ts	4	Thọ nguyên, kết thúc bình yên
tests/random.test.ts	15	Xáo lựa chọn, pool sự kiện theo vực, chống lặp, trần an toàn
tests/helpers/sim.ts	—	Adapter mô phỏng (7.2)
A. Toàn vẹn STORY (story.test.ts)
Số lượng tối thiểu: sự kiện ≥ 40 (hiện 47), bí cảnh ≥ 11, ngoại truyện ≥ 7, sự kiện ngoại truyện ≥ 14 (hiện 18), lore ≥ 24.
Mọi sự kiện/bí cảnh: có title, text, ≥ 1 lựa chọn, mỗi lựa chọn có outcome.text, pros, cons.
Mọi tham chiếu id tồn tại: bảo vật, kỹ năng, kẻ địch (fight, fightArtifact), lore, ngoại truyện (startStory, chain), bước ngoại truyện (steps).
chance thuộc (0,1]; nếu < 1 phải có fail; fail có ít nhất một hình phạt.
Chuỗi ngoại truyện: các bước khớp chain/chainStep và đủ số bước.
Vực: mọi id sự kiện/bí cảnh trong events/bicanh tồn tại.
Có ≥ 2 lựa chọn kết thúc bình yên (ending: peaceful).
Bí cảnh: ttl > 0, cooldown > ttl, cooldown ≥ 8; giá trị khớp hằng số mặc định; có lựa chọn rời đi; ≥ 3 lựa chọn; ít nhất một lựa chọn có chance ≤ 0.75 kèm fail; lựa chọn bảo vật có chance < 0.75.
Yêu cầu bí cảnh: ≥ 3 bí cảnh có bodyMin, ≥ 3 có spiritMin, ≥ 2 có cả hai; checkRequirement chặn người yếu với lý do đúng mẫu “Cần thể chất ≥ 46 (hiện …)” / “Cần thần thức ≥ 46 (hiện …)” và cho người cảnh giới 9 qua; 3 bí cảnh cao cấp vắng mặt ở 6 vực đầu, bc_thuong_co_cong có ở vực cuối.
Kẻ địch: kỹ năng tồn tại, hệ hợp lệ, hp/atk/exp > 0; mỗi vực ≥ 4 kẻ địch thường; tinh anh/thủ lĩnh có isBoss; thủ lĩnh không trùng; 10 hệ chiến đấu đều có thủ lĩnh; boss ≥ 2 kỹ năng, boss cuối ≥ 5; hp/atk/def tăng nghiêm ngặt theo vực, bước hp < 2.2 lần; boss cuối mạnh hơn boss vực 8.
Bảo vật: điểm sức mạnh trung bình/tối đa tăng theo linh < huyen < than; maxArtifactRarityForRegion (0→linh, 3→huyen, 6→than); artifactAllowedAtRegion (Dị Hỏa: không ở 0, có ở 5; Đại Thiên Ấn: không ở 2, có ở 7); neutralArtifactsForRegion đúng vực tối thiểu.
Xuất thân: ≥ 4 phàm nhân thọ 60–80; kỹ năng/bảo vật khởi đầu hợp lệ.
Kỹ năng: cả 66 chiêu có mô tả + hệ; chiêu không bị động có power > 0 hoặc hồi máu > 0 hoặc có hiệu ứng.
Bản đồ: tỉ lệ nút bí cảnh trong 0.11–0.21 trên 1500 bản đồ tầng 1; tầng 0 và tầng thủ lĩnh không có bí cảnh.
B. Vòng đời bí cảnh (bicanh.test.ts)
Mở → đang mở; đóng sau ttl; hồi xong → isBicanhReady; mở lại sau cooldown.
Id lạ không mở được; bí cảnh chưa tới hạn mở không được mở lại.
Khi mọi bí cảnh của vực đều đang hồi, generateMap không sinh nút bí cảnh (thay bằng trận đánh).
Nút bí cảnh sinh ra có untilStep = step + ttl và ghi timer.
chooseNode trên nút đã hết hạn (untilStep 8, step 10): bị chặn, log “Cấm địa đã khép lại”, bản đồ làm mới, vẫn ở màn hình bản đồ.
chooseNode trên nút còn hạn (untilStep 12): mở sự kiện.
advance tăng step mỗi tầng; đến step 4 thì bí cảnh until=4 đóng, nextAt = 4 + cooldown, bản đồ mới không còn nút hết hạn.
leaveShopAdvance tăng step và đóng bí cảnh hết hạn.
Bí cảnh đang hồi không làm ẩn bí cảnh khác đang mở.
C. Cân bằng (balance.test.ts)
#	Tiêu chí	Ngưỡng
1	Thắng kẻ địch thường cùng vực (3 hệ mẫu)	trung bình > 0.75
2	Chơi ngây thơ trước tinh anh	< 0.95
3	Thủ lĩnh ở cảnh giới kỳ vọng (10 hệ, bảo vật 1→3 theo vực)	trung bình 0.55–0.97
4	Thủ lĩnh khi thấp hơn 1 cảnh giới	trung bình 0.01–0.85
5	Chơi ngây thơ trước thủ lĩnh	trung bình < 0.35
6	Đổi hệ tạo khác biệt: mỗi người chơi (cảnh giới 4) có tỉ lệ khác nhau giữa các thủ lĩnh	≥ 7/10 hệ có ≥ 2 mức khác nhau
7	Boss cuối ở cảnh giới 10	0.55–0.95
8	Boss cuối khi chơi ngây thơ	< 0.25
9	Boss cuối khi thiếu 2 cảnh giới	thấp hơn ca 7
10	Chết trong chiến đấu: phàm nhân đánh e_boss_thuong_co	over = true, won = false, HP ≤ 0
11	Kỹ năng tầng cao cùng hệ mạnh hơn chiêu rẻ nhất	> 1.2× (power × hits)
12	Có đủ kỹ năng cao cấp không thua người chỉ có kỹ năng gốc	chênh ≤ 0.05 hoặc tốt hơn
13	Khắc hệ rõ rệt: Hỏa đánh thủ lĩnh Phong dễ hơn thủ lĩnh Thủy	winPhong > winThuy
14	Bảo vật: 0 → 3 bảo vật cùng hệ	HP tăng, tỉ lệ thắng không giảm, chênh < 0.75
15	Người cảnh giới 3 + 3 bảo vật trước boss cuối	< 0.2
16	Khung chỉ số thủ lĩnh: hp > 100, atk > 10, atk/hp < 0.4, def/hp < 0.12	tất cả
17	Thứ bậc chỉ số trong vực	hp(boss) > hp(elite) > hp(normal)
D. Thọ nguyên & kết thúc (lifespan.test.ts)
Phàm nhân thọ thấp hơn tu sĩ; orig_tieu_nhi 68, orig_thu_sinh 76.
computeLifespan tăng theo cảnh giới, (70,0)=70, (70,10)=3070.
Chết già: tuổi ≥ thọ nguyên → nguyên nhân old_age, log chứa “Thọ nguyên”.
Kết thúc bình yên qua ev_doi_thuong: lựa chọn đặt pendingEnding, advance → trạng thái peaceful, nguyên nhân peaceful, log “người bình thường”.
E. Ngẫu nhiên hóa & chống học thuộc (random.test.ts)
Xáo thứ tự: 300 lần xáo 3 phần tử phủ đủ 6 hoán vị (lệch ≤ 25% so với N/6); 4 phần tử phủ ≥ 20/24 hoán vị; không mất/nhân đôi lựa chọn, không sửa mảng gốc; cùng seed cùng thứ tự, 40 seed khác cho ≥ 8 thứ tự; ev_doi_thuong qua 120 seed phủ ≥ 18/24 hoán vị và nội dung không đổi; lựa chọn bị khoá giữ requires/outcome sau xáo.
Pool theo vực: mỗi vực ≥ 8 kỳ ngộ khác nhau và ≥ 3 kỳ ngộ riêng; 1200 bản đồ tầng 1 mỗi vực chỉ sinh trong pool và phủ đều (expected×0.45 … expected×1.7); 160 lượt liên tiếp vực 0 không lặp trong 4 lượt gần nhất và mọi sự kiện xuất hiện ≥ 3 lần; kho cạn → quay vòng toàn vực.
Cân bằng & an toàn sự kiện: mọi sự kiện vực có lối an toàn, ≥ 3 lựa chọn, exp ≤ 80, stones ≤ 65, failHp ≤ 40; lối rủi ro có kỳ vọng chance × (exp + 0.5×stones) ≥ lối an toàn; thất bại không giết (HP ≥ 1) và có cả thành/thất bại trong 80 lần; 25 lượt × 12 sự kiện an toàn không chết/âm tài nguyên/kẹt; chọn ngẫu nhiên mọi lựa chọn (cả rủi ro) giữ trạng thái hợp lệ; mọi sự kiện (bí cảnh/điều kiện/ngoại truyện) có lối an toàn hoặc lối rời đi.
F. Mở rộng khuyến nghị (chưa có, thêm khi cần)
Hợp đồng gói xuất: JSON xuất ra có đủ counts khớp file, mọi id world.* tham chiếu bởi sự kiện đều tồn tại, số lựa chọn khớp.
Chạy dài (full-run): mô phỏng 30–40 lượt chơi tự động qua toàn bộ 9 vực, thống kê tỉ lệ chết theo vực (kỳ vọng: phần lớn tới được vực 2+, một tỉ lệ nhỏ tới vực cuối) — để bắt bất thường về nhịp cảnh giới/tu vi.
Không kẹt nội dung: với mỗi vực, có ít nhất một sự kiện/bí cảnh mà người chơi không đủ điều kiện vẫn có lựa chọn hợp lệ (rời đi/an toàn).
7.4 Quy trình chạy & xử lý fail
Chạy pnpm test sau mỗi lần sửa STORY/bảng số liệu. Chạy pnpm run lint && pnpm run build sau khi sửa mã.
Test fail → xác định đối tượng theo message (id) → sửa số liệu nguồn (STORY/ bảng kẻ địch/bảo vật/vực), không sửa test để né.
Nếu cố ý đổi thiết kế (ví dụ thêm phẩm cấp bảo vật mới), cập nhật đồng thời bảng ở mục 5–6 và ngưỡng tương ứng trong test, rồi ghi lại lý do.
Test phải xanh trước khi xuất gói dữ liệu và bàn giao.
8. Tiêu chí bàn giao
[ ] STORY.md parse thành công, mọi id tham chiếu tồn tại.
[ ] pnpm test xanh toàn bộ 5 bộ (65 ca) trong < 30 giây, chạy lại cho cùng kết quả.
[ ] Bảng hiệu chuẩn 5.4 khớp với test (nếu đổi số, cập nhật cả hai).
[ ] Gói JSON/Markdown xuất lại đồng bộ với STORY (vu_dong_cot_truyen.json / .md: events 47, bicanh 11, extraEvents 8, stories 7, storyEvents 18, lore 24).
[ ] lint + build (nếu dự án có) sạch.
9. Phụ lục — danh sách id nhanh
Sự kiện kỳ ngộ (47): 11 kỳ ngộ gốc (ev_thach_phu, ev_lam_gia, ev_vien_co_bi_thuoc, ev_thuong_hoi, ev_yeu_vuc, ev_ma_nguc, ev_hoang_dien, ev_hai_linh, ev_thien_long, ev_niet_ban, ev_tong_mon) + 4 sự kiện đời thường (ev_doi_thuong, ev_cho_doi, ev_song_an, ev_doi_tho) + 32 sự kiện mở rộng theo vực:
Viêm Thành (4): ev_viem_cho_dem, ev_viem_luyen_vo, ev_viem_thuong_nhan, ev_viem_mieu_co
Lôi Uyên (4): ev_loi_thu_luyen, ev_loi_dien_tich, ev_loi_mon_do, ev_loi_thach
Đại Hoang (4): ev_hoang_mo_co, ev_hoang_sa_mac, ev_hoang_thuong_doan, ev_hoang_bia_da
Loạn Ma Hải (4): ev_hai_ao_tich, ev_hai_ngu_dan, ev_hai_hai_tac, ev_hai_da_ngam
Yêu Vực (3): ev_yeu_hang, ev_yeu_hien_linh, ev_yeu_tieu_dong
Dị Ma (4): ev_di_ma_am, ev_di_ma_thach, ev_di_ma_tan_tich, ev_di_ma_hoi_sinh
Gia Mã (3): ev_gia_ma_dau_dai, ev_gia_ma_thuoc_duoc, ev_gia_ma_hon_dien
Bắc Linh (3): ev_bac_linh_thu_vien, ev_bac_linh_luyen_tran, ev_bac_linh_muc_vuc
Đại Thiên (3): ev_thuong_co_bang_dai, ev_thuong_co_cuong_gia, ev_thuong_co_tan_du
Sự kiện điều kiện / rẽ nhánh (8): ev_cho_ma, ev_ma_dao, ev_cuu_nguoi, ev_ban_dao, ev_tong_mon_chon, ev_dptk_di_hoa, ev_dct_muc_vuc, ev_vdck_dai_thien.
Sự kiện ngoại truyện (18): st_thach_phu_2, st_thach_phu_3, st_thach_phu_4, st_lam_gia_2, st_lam_gia_3, st_am_khoi_2, st_am_khoi_3, st_hoa_tong_2, st_hoa_tong_3, st_di_hoa_2, st_di_hoa_3, st_di_hoa_4, st_linh_lo_2, st_linh_lo_3, st_linh_lo_4, st_hop_nhat_2, st_hop_nhat_3, st_hop_nhat_4.
Bí cảnh (11): bc_vien_co_bí_tang, bc_hong_hoang_thap, bc_phu_su_thap, bc_thu_chien_vu, bc_cuu_u, bc_dong_thien, bc_ma_nguc_di_tich, bc_thai_co, bc_hon_dien, bc_linh_lo_dinh, bc_thuong_co_cong.
Ngoại truyện (7): story_thach_phu (3 bước), story_lam_gia (2), story_am_khoi (2), story_hoa_tong (2), story_di_hoa (3), story_linh_lo (3), story_hop_nhat (3).
Kẻ địch: 9 thủ lĩnh vực (e_boss_viem, e_boss_loi, e_boss_hoang, e_boss_hai, e_boss_yeu, e_boss_ma, e_boss_van_lam, e_boss_hac_long, e_boss_thuong_co) + boss cuối e_final; tinh anh, quái thường theo bảng trong regions.ts/enemies.ts (hoặc tệp tương đương của dự án đích).
Bảo vật trung tính (7): art_to_thach, art_can_co_chau, art_di_hoa_hoan, art_hon_dien_an, art_vien_co_bi_thuoc, art_linh_lo_an, art_dai_thien_an.