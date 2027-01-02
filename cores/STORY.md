# Vũ Động Càn Khôn — Cốt truyện & Thế giới (STORY.md)
<!-- Nguồn cốt truyện duy nhất của game. Sửa trực tiếp file này; UI và engine tự đọc lại. -->
<!-- Cú pháp: `## event|bicanh|story|lore <id>`, mỗi dòng `khoá: giá trị`; nhiều giá trị cách nhau `;`. -->
<!-- Sự kiện: title, text, group: extra, chain, chainStep. -->
<!-- Lựa chọn: choice, hint, pros, cons, reqFlag/reqKarmaMin/reqKarmaMax/reqRealmMin/reqElement, -->
<!-- outcome, exp, stones, hp, hpPct, nlPct, karma, artifact, skill, fight, fightExp/fightStones/fightArtifact, -->
<!-- chance, fail/failHp/failStones, flags, startStory, lore. -->

---

## NHÓM 1: KỲ NGỘ

## event ev_thach_phu
title: Thạch Phù trong hang núi
text: Sau núi Lâm gia, trong hang đá ẩm lạnh, một viên đá kỳ lạ tỏa ánh sáng mờ. Chạm vào, ngươi cảm nhận được một luồng hấp lực thôn phệ nguyên lực.
choice: Nuốt trọn nguyên lực, thử thôn phệ nó
hint: Tăng Nguyên Lực tối đa, có thể bị phản phệ
pros: Tu vi +25; Nguyên Lực +20%; Mở khóa ngoại truyện
cons: Có 25% thất bại
outcome: Một dòng nguyên lực tinh thuần chảy vào đan điền. Thạch Phù khẽ rung lên rồi lặng xuống.
exp: 25
nlPct: 0.2
chance: 0.75
startStory: story_thach_phu
fail: Nguyên lực phản phệ, ngũ tạng như bị xé.
failHp: -18

choice: Mang về luyện hóa từ từ
hint: An toàn, nhận ít tu vi hơn
pros: Tu vi +18; Linh thạch +8
outcome: Ngươi ngồi thiền ba ngày, chậm rãi hấp thu một phần linh khí.
exp: 18
stones: 8

choice: Bán cho thương hội
hint: Đổi lấy linh thạch
pros: Linh thạch +45
outcome: Thương hội trả một túi linh thạch, ánh mắt bọn họ có chút tiếc nuối.
stones: 45

## event ev_lam_gia
title: Lâm gia tộc hội
text: Tộc hội Lâm gia đang tổ chức, đám con cháu thi đấu võ đài. Ngươi có thể ra tay hay lặng lẽ quan sát.
choice: Lên võ đài khiêu chiến
hint: Thắng được nhiều tu vi và linh thạch
pros: Chiến đấu nhận thêm tu vi; Mở khóa ngoại truyện
cons: Nguy hiểm, có thể mất máu
outcome: Ngươi bước lên đài, dư luận xôn xao.
fight: e_lam_gia_ho
fightExp: 30
fightStones: 25
startStory: story_lam_gia

choice: Lặng lẽ quan sát học hỏi
hint: An toàn, nhận chút ngộ đạo
pros: Tu vi +20
outcome: Ngươi ghi nhớ từng chiêu thức, trong lòng có thêm vài phần ngộ đạo.
exp: 20

choice: Tìm hiểu chuyện Thạch Phù
hint: Có thể nhận manh mối về Tổ Phù
pros: Tu vi +14; Linh thạch +10
outcome: Một lão nhân trong tộc kể về truyền thuyết Tổ Phù, ngươi nghe mà lòng rung động.
exp: 14
stones: 10

## event ev_vien_co_bi_thuoc
title: Viễn Cổ Bí Thược
text: Một tấm bí thược cổ xưa khắc phù văn, mở ra cánh cửa tới Viễn Cổ Bí Tàng.
choice: Dùng bí thược mở cửa
hint: Có thể gặp cơ duyên, cũng có thể gặp thủ hộ
pros: Chiến đấu nhận thêm tu vi
cons: Nguy hiểm, có thể mất máu
outcome: Cửa đá ầm ầm mở ra, bên trong là một bóng người đang canh giữ.
fight: e_hoang_thu
fightExp: 40
fightStones: 40
fightArtifact: art_to_thach

choice: Phá giải phù văn trên bí thược
hint: Cần một chút may mắn
pros: Tu vi +35; Linh thạch +20
cons: Có 35% thất bại
outcome: Phù văn tan ra, ngươi thu được một tia ấn ký Viễn Cổ.
exp: 35
stones: 20
chance: 0.65
fail: Phù văn bùng cháy, phản phệ vào tay ngươi.
failHp: -22

choice: Rời đi, không mạo hiểm
hint: Không được gì, không mất gì
pros: An toàn tuyệt đối; Không tốn sinh lực hay linh thạch
cons: Không nhận tu vi, linh thạch hay bảo vật
outcome: Ngươi xoay người rời đi, gió núi thổi qua sau lưng.

## event ev_thuong_hoi
title: Vạn Kim Thương Hội
text: Thương hội mở phiên đấu giá nhỏ, vài món đồ kỳ lạ được bày ra.
choice: Mua túi khí cụ (40 linh thạch)
hint: Nhận khí cụ hoặc kỹ năng Nhẫn cụ
pros: Có thể học kỹ năng mới
cons: Tốn 40 linh thạch
outcome: Ngươi mở túi, bên trong là một món khí cụ tinh xảo.
stones: -40
skill: nhan_phi_dao

choice: Bán phù văn tự vẽ
hint: Kiếm linh thạch
pros: Tu vi +12; Linh thạch +30
outcome: Thương hội thu mua phù văn của ngươi với giá khá tốt.
exp: 12
stones: 30

choice: Nghe ngóng tin tức
hint: Có thể biết thêm về bí cảnh
pros: Tu vi +16
outcome: Nghe nói Loạn Ma Hải sắp mở, lòng ngươi khẽ động.
exp: 16

## event ev_yeu_vuc
title: Động Yêu Thú
text: Trong Yêu Vực, một hang động tỏa mùi máu tanh. Tiếng gầm trầm đục vọng ra.
choice: Xông vào chém yêu
hint: Chiến đấu, nhận nhiều tu vi
pros: Chiến đấu nhận thêm tu vi
cons: Nguy hiểm, có thể mất máu
outcome: Ngươi rút vũ khí, lao vào trong tiếng gầm.
fight: e_yeu_the
fightExp: 50
fightStones: 45

choice: Rình rập đánh lén
hint: Có cơ hội nhận thêm linh thạch
pros: Tu vi +22; Linh thạch +55
cons: Có 30% thất bại
outcome: Ngươi lặng lẽ áp sát, một đòn trúng yếu huyệt.
exp: 22
stones: 55
chance: 0.7
fail: Yêu thú phát hiện, vung móng cào trúng vai ngươi.
failHp: -30

choice: Bỏ đi tìm chỗ nghỉ
hint: Hồi phục một chút
pros: Hồi 15% sinh lực
outcome: Ngươi tìm được một hang đá khô ráo, nghỉ ngơi lấy sức.
hpPct: 0.15

## event ev_ma_nguc
title: Ma Ngục kêu gọi
text: Từ sâu trong Ma Ngục, một giọng nói thì thầm mời gọi: "Đến đây, ngươi sẽ có sức mạnh vô tận..."
choice: Bước vào Ma Ngục
hint: Chiến đấu với Dị Ma, phần thưởng lớn
pros: Chiến đấu nhận thêm tu vi
cons: Nguy hiểm, có thể mất máu
outcome: Bóng tối nuốt chửng ngươi, rồi một bóng hình Dị Ma hiện ra.
fight: e_ma_ao
fightExp: 90
fightStones: 70

choice: Dùng phù ấn trấn áp
hint: Có thể nhận kỹ năng phong ấn
pros: Tu vi +30; Có thể học kỹ năng mới; Mở khóa ngoại truyện
cons: Có 40% thất bại
outcome: Phù ấn của ngươi cháy sáng, tiếng thì thầm tắt dần, để lại một luồng ấn ký.
exp: 30
skill: phongan_choang
chance: 0.6
startStory: story_am_khoi
fail: Tiếng thì thầm cười nhạo, tâm thần ngươi chấn động.
failHp: -35

choice: Bịt tai bỏ chạy
hint: An toàn
pros: Tu vi +10
outcome: Ngươi chạy thật nhanh, tiếng thì thầm dần xa.
exp: 10

## event ev_hoang_dien
title: Hoang Điện tàn tích
text: Một tòa Hoang Điện đổ nát hiện ra giữa màn sương. Giữa điện có một đài đá khắc hình Tổ Phù.
choice: Ngồi lên đài đá ngộ đạo
hint: Tăng tu vi, có thể ngộ kỹ năng
pros: Tu vi +45; Có thể học kỹ năng mới
cons: Có 40% thất bại
outcome: Ngươi ngồi xuống, vô số phù văn hiện lên trong tâm trí.
exp: 45
skill: phongan_an
chance: 0.6
fail: Tâm trí choáng váng vì quá nhiều phù văn.
failHp: -20

choice: Lục soát điện đường
hint: Tìm linh thạch
pros: Linh thạch +50
outcome: Ngươi tìm được vài viên linh thạch còn sót lại.
stones: 50

choice: Cẩn thận rời đi
hint: An toàn
pros: Tu vi +12
outcome: Ngươi cúi chào tòa điện rồi rời đi.
exp: 12

## event ev_hai_linh
title: Hải Linh tinh thú
text: Giữa Loạn Ma Hải, một con tinh thú thủy hệ đang bị thương, nó nhìn ngươi đầy cảnh giác.
choice: Cứu nó
hint: Có thể nhận được trợ giúp
pros: Tu vi +25; Linh thạch +40; Mở khóa ngoại truyện
cons: Có 25% thất bại
outcome: Ngươi bôi thuốc lên vết thương, tinh thú liếm tay ngươi rồi bơi đi, để lại một viên ngọc.
exp: 25
stones: 40
chance: 0.75
startStory: story_hoa_tong
fail: Tinh thú giật mình cắn trúng tay ngươi.
failHp: -20

choice: Kết liễu nó
hint: Nhận linh thạch, giảm uy tín
pros: Tu vi +20; Linh thạch +60
outcome: Ngươi ra tay dứt khoát, lấy được linh hạch.
exp: 20
stones: 60

choice: Đứng nhìn rồi đi
hint: Không được gì
pros: Tu vi +8
outcome: Ngươi đứng một lúc rồi quay đi, tiếng sóng vỗ phía sau.
exp: 8

## event ev_thien_long
title: Thiên Long Yêu Soái
text: Một bóng rồng khổng lồ lướt qua mây, uy áp khiến cả Yêu Vực im bặt.
choice: Khiêu chiến Yêu Soái
hint: Trận chiến sinh tử, phần thưởng cực lớn
pros: Chiến đấu nhận thêm tu vi
cons: Nguy hiểm, có thể mất máu
outcome: Ngươi hét lớn, thân ảnh bay lên đối đầu với Yêu Soái.
fight: e_elite_yeu
fightExp: 120
fightStones: 100
fightArtifact: art_thanh_thien_long

choice: Ẩn mình chờ đợi
hint: Tránh chiến, có thể ngộ đạo
pros: Tu vi +40
outcome: Ngươi nín thở ẩn mình, quan sát uy thế của Yêu Soái mà lòng rung động.
exp: 40

choice: Tìm đường vòng
hint: An toàn
pros: Linh thạch +15
outcome: Ngươi chọn con đường vòng xa hơn nhưng an toàn.
stones: 15

## event ev_niet_ban
title: Niết Bàn Hỏa
text: Một ngọn lửa Niết Bàn bất diệt cháy giữa hư không, hơi nóng thiêu đốt cả linh hồn.
choice: Nhảy vào Niết Bàn Hỏa
hint: Rèn luyện thân thể, rủi ro cao
pros: Tu vi +60; Hồi 10% sinh lực; Có thể nhận bảo vật
cons: Có 45% thất bại
outcome: Lửa nuốt chửng ngươi, rồi ngươi bước ra với thân thể rắn như kim thạch.
exp: 60
hpPct: 0.1
artifact: art_niet_ban_kim_than
chance: 0.55
fail: Lửa quá mạnh, ngươi phải lăn ra ngoài, thân thể bỏng rát.
failHp: -35

choice: Lấy một tia lửa luyện vào đan điền
hint: Tăng Nguyên Lực
pros: Tu vi +20; Nguyên Lực +12%
outcome: Một tia lửa nhỏ chui vào đan điền, ngươi cảm thấy nguyên lực dồi dào hơn.
exp: 20
nlPct: 0.12

choice: Rời xa ngọn lửa
hint: An toàn
pros: Tu vi +10
outcome: Ngươi lùi lại, ngọn lửa vẫn cháy mãi trong hư không.
exp: 10

## event ev_tong_mon
title: Tông môn chiêu mộ
text: Một vị trưởng lão đứng trước cổng tông môn, ánh mắt dò xét từng người đi qua.
choice: Bái kiến trưởng lão
hint: Nhận tu vi và linh thạch
pros: Tu vi +22; Linh thạch +30
outcome: Trưởng lão gật đầu: "Căn cốt không tồi." Ngài ban cho ngươi vài viên linh thạch.
exp: 22
stones: 30

choice: Xin chỉ điểm tu luyện
hint: Có thể nhận kỹ năng
pros: Tu vi +25; Có thể học kỹ năng mới
cons: Có 30% thất bại
outcome: Trưởng lão chỉ điểm vài câu, ngươi như được khai thông.
exp: 25
skill: passive_the_chat
chance: 0.7
fail: Trưởng lão lắc đầu: "Ngộ tính chưa đủ."
failExp: 10

choice: Lặng lẽ quan sát
hint: An toàn
pros: Tu vi +12
outcome: Ngươi đứng ngoài cổng, ghi nhớ từng chiêu thức của đệ tử trong môn.
exp: 12

## NHÓM 2: BÍ CẢNH

## bicanh bc_vien_co_bí_tang
title: Viễn Cổ Bí Tàng
ttl: 3
cooldown: 16
text: Bí tàng cổ mở ra, bên trong có ba con đường: một bức tường phù văn, một cỗ quan tài đá, và một hồ nước trong.
choice: Phá giải bức tường phù văn
hint: Cơ duyên phù đạo, có thể nhận Thôn Phệ Tổ Phù
pros: Tu vi +45; Có thể nhận bảo vật
cons: Có 50% thất bại; Cần thần thức ≥ 18
reqSpirit: 18
outcome: Phù văn hiện lên rồi tan vào người ngươi. Một mảnh Tổ Phù lóe sáng trong đan điền.
exp: 45
artifact: art_thon_phe_to_phu
chance: 0.5
fail: Phù văn phản chấn, ngươi bị đẩy lùi.
failHp: -25

choice: Mở quan tài đá
hint: Có thể nhận thần vật, có thể gặp thủ hộ
pros: Chiến đấu nhận thêm tu vi
cons: Nguy hiểm, có thể mất máu
outcome: Nắp quan tài vừa mở, một cỗ chiến giáp cổ bay ra — và một thủ hộ thức tỉnh.
fight: e_elite_hoang
fightExp: 60
fightArtifact: art_dai_hoang_bia

choice: Uống nước hồ
hint: Hồi phục sinh lực
pros: Tu vi +15; Hồi 30% sinh lực
outcome: Nước hồ mát lạnh, vết thương ngươi lành lại nhanh chóng.
exp: 15
hpPct: 0.3

## bicanh bc_hong_hoang_thap
title: Hồng Hoang Tháp
ttl: 3
cooldown: 10
text: Hồng Hoang Tháp sừng sững giữa trời, mỗi tầng là một thử luyện.
choice: Leo tháp, tầng đầu tiên
hint: Chiến đấu với thủ tháp
pros: Chiến đấu nhận thêm tu vi
cons: Nguy hiểm, có thể mất máu
outcome: Cửa tháp mở ra, một thủ tháp bước ra chặn đường.
fight: e_loi_thu
fightExp: 35
fightStones: 40

choice: Cảm ngộ phù văn ngoài tháp
hint: Nhận tu vi an toàn
pros: Tu vi +30
outcome: Ngươi ngồi trước cổng tháp, lắng nghe tiếng gió trong từng tầng.
exp: 30

choice: Thu thập linh thạch rơi vãi
hint: Nhận linh thạch
pros: Linh thạch +35
outcome: Quanh chân tháp có vài viên linh thạch của kẻ thất bại để lại.
stones: 35

## bicanh bc_phu_su_thap
title: Phù Sư Tháp
ttl: 3
cooldown: 12
text: Phù Sư Tháp là nơi các phù sư để lại tuyệt học. Mỗi tầng tháp lưu giữ một phù ấn.
choice: Thử thách tầng phù ấn
hint: Có thể học phong ấn mới
pros: Tu vi +35; Có thể học kỹ năng mới
cons: Có 30% thất bại; Cần thần thức ≥ 20
reqSpirit: 20
outcome: Phù ấn bay vào trán ngươi, ngươi chợt hiểu cách phong tỏa đối thủ.
exp: 35
skill: phongan_phong_an
chance: 0.7
fail: Phù ấn nổ tung, tinh thần ngươi chấn động.
failHp: -22

choice: Sao chép phù văn để bán
hint: Nhận linh thạch
pros: Linh thạch +50
outcome: Ngươi chép lại vài phù văn, đem bán được khá nhiều linh thạch.
stones: 50

choice: Tĩnh tâm tu luyện
hint: Tăng tu vi, hồi nhẹ
pros: Tu vi +25; Hồi 10% sinh lực
outcome: Ngồi trong tháp, ngươi cảm thấy tinh thần sáng tỏ.
exp: 25
hpPct: 0.1

## bicanh bc_thu_chien_vu
title: Thú Chiến Vực
ttl: 3
cooldown: 12
text: Thú Chiến Vực là đấu trường cổ, nơi vạn thú từng giao đấu. Uy áp chiến đấu còn sót lại.
choice: Bước vào đấu trường
hint: Chiến đấu với thú chiến
pros: Chiến đấu nhận thêm tu vi
cons: Nguy hiểm, có thể mất máu; Cần thể chất ≥ 22
reqBody: 22
outcome: Mặt đất rung chuyển, một con thú chiến lao tới.
fight: e_yeu_loi
fightExp: 60
fightStones: 55

choice: Lĩnh ngộ chiến ý
hint: Tăng thuộc tính chiến đấu
pros: Tu vi +40; Linh thạch +20
outcome: Ngươi cảm nhận chiến ý vương lại qua năm tháng, trong lòng thêm vài phần sắc bén.
exp: 40
stones: 20

choice: Tìm di vật cũ
hint: Có thể nhận bảo vật
pros: Có thể nhận bảo vật
cons: Có 45% thất bại
outcome: Dưới lớp đất đá, ngươi đào được một món bảo vật còn ánh sáng.
artifact: art_can_co_chau
chance: 0.55
fail: Chỉ là mảnh vỡ vô dụng.
failExp: 10

## bicanh bc_cuu_u
title: Cửu U Động
ttl: 3
cooldown: 14
text: Cửu U Động sâu hun hút, không khí lạnh thấu xương, thỉnh thoảng có tiếng quỷ khóc.
choice: Đi sâu vào động
hint: Nguy hiểm, phần thưởng lớn
pros: Chiến đấu nhận thêm tu vi
cons: Nguy hiểm, có thể mất máu
outcome: Một luồng âm khí hóa thành khôi lỗi tấn công ngươi.
fight: e_hoang_ao
fightExp: 55
fightArtifact: art_ao_anh_ngoc

choice: Thắp phù trấn u
hint: Có thể nhận phù ấn
pros: Tu vi +30; Có thể học kỹ năng mới
cons: Có 40% thất bại
outcome: Phù trấn u tỏa sáng, âm khí tản ra, để lại một ấn phù tinh thuần.
exp: 30
skill: phongan_choang
chance: 0.6
fail: Phù cháy mất, âm khí ùa vào người ngươi.
failHp: -25

choice: Rút lui
hint: An toàn
pros: Tu vi +10
outcome: Ngươi rời khỏi động, gió lạnh vẫn còn vương trên áo.
exp: 10

## bicanh bc_dong_thien
title: Động Thiên Phúc Địa
ttl: 3
cooldown: 8
text: Một vùng Động Thiên linh khí dồi dào, thích hợp bế quan tu luyện.
choice: Bế quan ba ngày
hint: Tăng tu vi lớn
pros: Tu vi +60; Hồi 15% sinh lực
outcome: Linh khí cuồn cuộn nhập thể, tu vi ngươi tăng mạnh.
exp: 60
hpPct: 0.15

choice: Luyện hóa linh khí thành đan
hint: Có thể nhận đan dược
pros: Tu vi +20; Hồi 25% sinh lực
outcome: Ngươi luyện được một viên đan dược, uống vào sinh lực dâng trào.
exp: 20
hpPct: 0.25

choice: Thu thập linh dược
hint: Nhận linh thạch
pros: Linh thạch +60
outcome: Ngươi hái được vài cây linh dược quý, đem bán được kha khá.
stones: 60

## bicanh bc_ma_nguc_di_tich
title: Ma Ngục Di Tích
ttl: 2
cooldown: 20
text: Di tích Ma Ngục mở ra giữa hư không, ma khí đen đặc phun trào.
choice: Xông vào Ma Ngục Di Tích
hint: Trận chiến khó, phần thưởng lớn
pros: Chiến đấu nhận thêm tu vi
cons: Nguy hiểm, có thể mất máu; Cần thể chất ≥ 34
reqBody: 34
outcome: Ma khí tụ lại thành một Dị Ma tướng.
fight: e_elite_ma
fightExp: 120
fightStones: 90
fightArtifact: art_dai_thien_ao

choice: Hấp thu ma khí
hint: Rủi ro cao, tăng công kích
pros: Tu vi +55; Nguyên Lực +15%
cons: Có 50% thất bại
outcome: Ma khí chảy vào kinh mạch, ngươi cảm thấy sức mạnh tăng vọt nhưng tâm trí nặng nề.
exp: 55
nlPct: 0.15
chance: 0.5
fail: Ma khí ăn mòn kinh mạch, ngươi phun ra một ngụm máu đen.
failHp: -40

choice: Phong ấn di tích lại
hint: An toàn
pros: Tu vi +25
outcome: Ngươi bày phù trận phong ấn, ma khí tạm thời lắng xuống.
exp: 25

## bicanh bc_thai_co
title: Thái Cổ Chiến Trường
ttl: 2
cooldown: 22
text: Thái Cổ Chiến Trường hoang tàn, xương cốt khắp nơi, oán khí chưa tan.
choice: Nhặt di vật chiến trường
hint: Có thể nhận bảo vật mạnh
pros: Có thể nhận bảo vật
cons: Có 55% thất bại; Cần thần thức ≥ 30
reqSpirit: 30
outcome: Giữa đống xương, một món bảo vật cổ vẫn tỏa sáng.
artifact: art_vinh_hang_can_co
chance: 0.45
fail: Di vật hóa thành oán linh tấn công ngươi.
failHp: -30

choice: Tế bái oán linh
hint: An toàn, tăng tu vi
pros: Tu vi +45; Hồi 10% sinh lực
outcome: Ngươi thắp hương tế bái, oán khí tan bớt, tâm cảnh khai sáng.
exp: 45
hpPct: 0.1

choice: Chiến đấu với oán linh
hint: Khó, nhận nhiều tu vi
pros: Chiến đấu nhận thêm tu vi
cons: Nguy hiểm, có thể mất máu
outcome: Oán linh hiện hình, lao về phía ngươi.
fight: e_ma_the
fightExp: 70
fightStones: 65

## NHÓM 3: SỰ KIỆN RẼ NHÁNH THEO ĐIỀU KIỆN

## event ev_cho_ma
title: Gánh hàng trong sương
group: extra
text: Giữa màn sương, một người gánh hàng ngồi bên vệ đường. Trên gánh có ba món đồ kỳ lạ, và ông ta nhìn ngươi như đã biết trước ngươi sẽ tới.
choice: Mua mảnh phù văn (30 linh thạch)
pros: Nhận kỹ năng phong ấn; Không rủi ro
cons: Tốn linh thạch
outcome: Người gánh hàng đưa ngươi một mảnh phù văn còn ấm.
stones: -30
skill: phongan_an

choice: Đổi một ít máu lấy bí kíp
pros: Nhận tu vi lớn
cons: Mất sinh lực vĩnh viễn một chút
outcome: Ông ta chích một giọt máu ngươi vào bát ngọc, rồi đưa cuốn bí kíp.
exp: 40
hp: -18

choice: Bỏ đi, không dây dưa
pros: Không mất gì
cons: Không được gì
outcome: Ngươi đi qua. Sau lưng, người gánh hàng cười nhẹ, tiếng cười tan vào sương.
exp: 8

## event ev_ma_dao
title: Cánh cửa Ma đạo
group: extra
text: Một cánh cửa đá đen hiện ra, khắc chữ: "Kẻ nào dám bước vào, ta cho sức mạnh — và lấy đi một phần lương tri." Cánh cửa chỉ mở với kẻ đã vấy máu hoặc đã chạm ma khí.
choice: Đẩy cửa bước vào
pros: Nhận kỹ năng ma đạo mạnh; Tăng công kích
cons: Nhân quả âm nặng, bị chính đạo truy
reqKarmaMax: 2
outcome: Cửa mở. Một luồng ma khí cuộn vào kinh mạch ngươi, lạnh như băng.
exp: 35
karma: -2
flags: ma_seed

choice: Dùng phù ấn phong bế cánh cửa
pros: Nhân quả chính đạo; Phong ấn cánh cửa vĩnh viễn
cons: Tốn sinh lực vì phản chấn
reqElement: phongan
outcome: Phù ấn của ngươi phủ kín cánh cửa, ma khí bị nhốt lại phía sau.
exp: 25
hp: -10
karma: 2

choice: Niệm kinh trấn an rồi rời đi
pros: An toàn; Tâm cảnh vững
cons: Không nhận gì
outcome: Ngươi niệm vài câu kinh, cánh cửa tối dần rồi biến mất.
exp: 12
karma: 1

## event ev_cuu_nguoi
title: Người bị thương bên đường
group: extra
text: Một tu sĩ trẻ nằm bên đường, y phục rách nát, cố bò về phía ngươi: "Xin... cho ta một viên đan..."
choice: Chia đan dược cho hắn
pros: Nhân quả tốt; Có thể nhận tin tức có ích
cons: Mất linh thạch mua đan
outcome: Hắn uống đan, thở lại được. Trước khi đi, hắn thì thầm chỉ cho ngươi một chỗ trú ẩn an toàn.
exp: 18
stones: -15
karma: 2

choice: Hỏi hắn về bí cảnh trước đã
pros: Nhận thông tin bí cảnh, không tốn gì
cons: Nhân quả trung tính, có thể hắn không qua khỏi
outcome: Hắn kể về một bí cảnh gần đây rồi thiếp đi. Ngươi ghi nhớ lời hắn.
exp: 22

choice: Lục túi hắn rồi rời đi
pros: Nhận linh thạch
cons: Nhân quả xấu
outcome: Ngươi lấy túi tiền của hắn. Không ai nhìn thấy — trừ chính ngươi.
stones: 35
karma: -3

## event ev_ban_dao
title: Tửu quán ven đường
group: extra
text: Tửu quán nhỏ đông kín tu sĩ. Một bàn đang cãi nhau về chuyện ai sẽ là người đầu tiên bước vào Viễn Cổ Bí Tàng.
choice: Đặt cược vào một bên
pros: Có thể thắng nhiều linh thạch
cons: Có thể mất tiền cược
outcome: Ngươi đặt cược. Trận đấu kết thúc sau ba hiệp.
stones: 45
chance: 0.5
fail: Ngươi thua cược, tiếng cười trong quán vang lên.
failStones: -30

choice: Ngồi nghe chuyện thiên hạ
pros: Biết thêm về thế giới; An toàn
cons: Không có lợi ích vật chất
outcome: Ngươi nghe được nhiều chuyện về Tổ Phù và Viễn Cổ Bí Tàng.
exp: 16

choice: Gây chuyện để thử thân thủ
pros: Nhận tu vi chiến đấu
cons: Bị đuổi khỏi quán, mất chút sinh lực
outcome: Ngươi hất đổ bàn, và ngay lập tức bị vây quanh.
exp: 20
hp: -8

## event ev_tong_mon_chon
title: Ba tông môn tranh người
group: extra
text: Ba sứ giả từ ba tông môn cùng đứng trước mặt ngươi. Ai cũng hứa hẹn, ai cũng có điều kiện.
choice: Chọn tông môn chính đạo
pros: Nhân quả tốt; Nhận linh thạch và ngộ đạo
cons: Không nhận bí pháp đặc biệt
outcome: Sứ giả chính đạo trao cho ngươi một túi linh thạch và lời khuyên chân thành.
exp: 20
stones: 35
karma: 2

choice: Chọn tông môn ma đạo
pros: Nhận bí pháp mạnh; Tăng Nguyên Lực
cons: Nhân quả âm
outcome: Sứ giả ma đạo cười: "Tốt. Kẻ biết chọn mới sống lâu."
exp: 25
nlPct: 0.15
karma: -2

choice: Từ chối cả ba, tự tu
pros: Tự do tuyệt đối; Tu vi nền tảng vững
cons: Không nhận cộng hưởng tông môn nào
outcome: Ngươi cúi chào cả ba rồi bước đi. Con đường của ngươi, ngươi tự chọn.
exp: 30

## NHÓM 4: NGOẠI TRUYỆN

## story story_thach_phu
title: Thạch Phù chi mê
tagline: Viên đá kỳ lạ không chịu yên phận
intro: Thạch Phù trong tay ngươi rung lên từng hồi, như muốn dẫn ngươi tới một nơi rất xa.
steps: st_thach_phu_2; st_thach_phu_3; st_thach_phu_4
rewardText: Hoàn thành ngoại truyện: Thạch Phù chi mê
rewardExp: 70
rewardStones: 40
rewardArtifact: art_to_thach
lore: lore_thach_phu

## story story_lam_gia
title: Lâm gia huyết thù
tagline: Một mối thù, một lời hẹn
intro: Trên võ đài, ngươi thắng trận nhưng cũng chọc giận kẻ đứng sau Lâm gia.
steps: st_lam_gia_2; st_lam_gia_3
rewardText: Hoàn thành ngoại truyện: Lâm gia huyết thù
rewardExp: 80
rewardStones: 50
rewardArtifact: art_thanh_thien_long
lore: lore_lam_gia

## story story_am_khoi
title: Bóng tối Âm Khôi Tông
tagline: Càng gần ánh sáng, bóng tối càng dài
intro: Phù ấn ngươi dùng để trấn áp Ma Ngục đã để lại dấu vết — và có người đang lần theo dấu vết đó.
steps: st_am_khoi_2; st_am_khoi_3
rewardText: Hoàn thành ngoại truyện: Bóng tối Âm Khôi Tông
rewardExp: 70
rewardStones: 40
rewardArtifact: art_vinh_hang_ao_ma
lore: lore_am_khoi

## story story_hoa_tong
title: Hoa Tông y duyên
tagline: Một mạng sống đổi một lời thề
intro: Người ngươi cứu mặc áo xanh Hoa Tông, trên tay cầm nửa viên đan còn ấm.
steps: st_hoa_tong_2; st_hoa_tong_3
rewardText: Hoàn thành ngoại truyện: Hoa Tông y duyên
rewardExp: 60
rewardStones: 45
rewardArtifact: art_bach_thao
lore: lore_hoa_tong

## event st_thach_phu_2
title: Đêm Thạch Phù gọi
chain: story_thach_phu
chainStep: 1
text: Nửa đêm, Thạch Phù bỗng nóng ran. Những phù văn xanh lạnh chạy dọc mặt đá, hợp thành một cánh cửa ảo ảnh — phía sau là tiếng gọi trầm đục của kẻ đã chết từ thời Viễn Cổ.
choice: Bước vào cánh cửa, đối diện tiếng gọi
pros: Có thể lĩnh ngộ Thôn Phệ Tổ Phù; Tăng mạnh tu vi
cons: Tốn sinh lực vì phải chịu uy áp Viễn Cổ
outcome: Cánh cửa khép lại sau lưng. Một bóng hình cổ xưa hiện ra, mắt nó sáng như hai vì sao tắt.
exp: 35
hp: -12

choice: Đặt Thạch Phù xuống đất, niệm chú trấn áp
pros: An toàn, nhận phù văn Viễn Cổ
cons: Bỏ lỡ cơ duyên lớn, tiếng gọi quay lại sau này
outcome: Ngươi niệm chú, phù văn xanh tan thành bụi. Tiếng gọi lặng xuống nhưng vẫn còn vọng đâu đó.
exp: 15
stones: 20

choice: Ném Thạch Phù ra xa, cắt đứt liên hệ
pros: Dứt khoát, không còn bị quấy nhiễu; Nhận linh thạch từ kẻ thu mua kỳ vật
cons: Mất vĩnh viễn manh mối Thạch Phù; Tâm cảnh có vết nứt nhỏ
outcome: Viên đá lăn vào bóng tối. Ngay khoảnh khắc đó, ngươi thấy mình vừa từ bỏ một thứ gì đó rất lớn.
stones: 45
karma: -1

## event st_thach_phu_3
title: Tàn hồn Viễn Cổ
chain: story_thach_phu
chainStep: 2
text: Bóng hình cổ xưa mở miệng: "Ta là kẻ giữ Tổ Phù cuối cùng. Ngươi có muốn thôn phệ nó — hay phong ấn nó lại?"
choice: Thôn phệ Tổ Phù
pros: Nhận Thôn Phệ Tổ Phù; Nguyên Lực vĩnh viễn tăng mạnh
cons: Ma khí xâm nhập, nhân quả nghiêng về Ma đạo
outcome: Tổ Phù vỡ thành dòng nguyên lực cuộn vào đan điền. Ngươi mạnh lên — và trong tim có tiếng cười lạnh vọng lại.
exp: 30
nlPct: 0.25
karma: -2
flags: ma_seed

choice: Phong ấn Tổ Phù, khép lại cửa Viễn Cổ
pros: Nhân quả chính đạo; Học được phong ấn cấp cao
cons: Không nhận Tổ Phù
outcome: Phù văn trói buộc Tổ Phù lại. Bóng hình cổ xưa gật đầu, tan thành ánh sáng.
exp: 35
stones: 30
karma: 2
flags: sealed_relic

## event st_lam_gia_2
title: Kẻ đứng sau võ đài
chain: story_lam_gia
chainStep: 1
text: Sau trận thắng, một bóng người chặn đường ngươi trong hẻm tối: "Ngươi thắng Lâm gia hộ vệ, nhưng Huyết Lang Bang đã nhắm vào ngươi." Hắn đưa ra một túi linh thạch — đổi lấy sự im lặng.
choice: Nhận túi linh thạch, giữ im lặng
pros: Nhận nhiều linh thạch; Tránh được một kẻ thù nguy hiểm
cons: Mất uy tín Lâm gia; Nhân quả xấu
outcome: Ngươi nhận túi linh thạch. Bóng người cười khẽ rồi biến mất trong hẻm.
stones: 60
karma: -2
flags: wolf_deal

choice: Từ chối, thách đấu kẻ đứng sau
pros: Uy tín tăng; Chiến đấu nhận nhiều tu vi
cons: Nguy hiểm, có thể gặp đối thủ mạnh hơn
outcome: Ngươi hất túi linh thạch xuống đất. Bóng người rút đao: "Vậy thì chết đi."
karma: 1
fight: e_elite_wolf
fightExp: 45
fightStones: 50

choice: Nhận tiền rồi báo cho Lâm gia
pros: Có lợi cả hai phía; Mở khóa manh mối huyết thù
cons: Bị cả hai bên nghi ngờ
outcome: Ngươi nhận tiền, rồi lặng lẽ báo tin cho Lâm gia. Cả hai bên đều nhìn ngươi bằng ánh mắt khó đoán.
exp: 18
stones: 30
karma: 1
flags: lam_gia_tip

## event st_lam_gia_3
title: Đêm huyết thù
chain: story_lam_gia
chainStep: 2
text: Huyết Lang Bang tập hợp lực lượng. Lâm gia cũng cử người tới. Giữa hai thế lực, ngươi phải chọn một lời thề.
choice: Sát cánh cùng Lâm gia
pros: Nhận Thanh Thiên Hóa Long Ấn; Nhân quả chính đạo
cons: Phải chiến đấu với bang chủ đang mạnh hơn
outcome: Ngươi đứng về phía Lâm gia. Trong ánh lửa, một lời thề được lập nên.
exp: 35
karma: 2

choice: Chỉ đứng nhìn, thu lợi từ cả hai
pros: Nhận nhiều linh thạch, tránh thương tích
cons: Bị cả hai bên khinh thường, nhân quả xấu
outcome: Ngươi đứng trong bóng tối, nhặt những gì sót lại sau trận chiến.
stones: 70
karma: -2
flags: profiteer

## event st_am_khoi_2
title: Kẻ mặc áo đen
chain: story_am_khoi
chainStep: 1
text: Một kẻ mặc áo đen xuất hiện giữa đêm: "Phù ấn của ngươi quá đẹp để lãng phí nơi hoang dã. Âm Khôi Tông chúng ta có thể dạy ngươi cách dùng nó."
choice: Đi theo hắn một đoạn, nghe điều kiện
pros: Mở khóa kỹ năng ảo thuật/phong ấn mạnh; Tăng Nguyên Lực
cons: Phải trả một cái giá — nhân quả âm
outcome: Hắn đưa ngươi một quyển phù ấn: "Cầm lấy. Sau này ngươi sẽ nợ chúng ta một ân tình."
exp: 30
karma: -1
flags: am_khoi_debt

choice: Từ chối, cắt đuôi hắn
pros: An toàn; Tinh thần rèn luyện
cons: Mất cơ hội học phù ấn
outcome: Ngươi rút vào rừng, bóng áo đen không đuổi theo. Tiếng cười của hắn vọng lại: "Hẹn ngày gặp lại."
exp: 20
karma: 2

## event st_am_khoi_3
title: Âm Khôi đàm phán
chain: story_am_khoi
chainStep: 2
text: Trưởng lão Âm Khôi Tông ngồi trên ghế đá, giọng khàn khàn: "Ân tình đó, trả bây giờ — hoặc gánh tiếp đến khi chết."
choice: Trả ân tình bằng linh thạch
pros: Sạch nợ, không bị ràng buộc
cons: Tốn linh thạch, không nhận thêm gì
outcome: Ngươi đặt túi linh thạch xuống bàn đá. Trưởng lão gật đầu, không nói thêm lời nào.
stones: -45
karma: 1

choice: Ghi danh làm mật đệ tử Âm Khôi Tông
pros: Nhận Vĩnh Hằng Ảo Ma Ấn; Tăng né tránh vĩnh viễn
cons: Nhân quả âm nặng, bị chính đạo dòm ngó
outcome: Ngươi quỳ xuống, nhận ấn ký lạnh buốt trên trán. Từ nay, bóng tối là đồng minh.
exp: 40
karma: -3
flags: am_khoi_member

choice: Lật mặt, đánh một trận
pros: Giữ tự do; Nhận nhiều tu vi nếu thắng
cons: Đối đầu trưởng lão Âm Khôi Tông, rất khó
outcome: Ngươi rút vũ khí. Trưởng lão đứng dậy, bóng ông ta phủ kín cả căn phòng.
karma: 2
fight: e_elite_hoang
fightExp: 70
fightStones: 60

## event st_hoa_tong_2
title: Người áo xanh
chain: story_hoa_tong
chainStep: 1
text: Một nữ đệ tử Hoa Tông nằm bên đường, vết thương do độc thú cào. Nàng còn tỉnh, nhưng hơi thở đã yếu.
choice: Dùng hết đan dược mang theo để cứu
pros: Nhận Hoa Tông hảo cảm; Mở khóa y thuật
cons: Tốn linh thạch mua đan dược
outcome: Ngươi đổ hết đan dược còn lại vào miệng nàng. Vết thương ngừng rỉ máu.
stones: -20
karma: 2
flags: hoa_saved

choice: Cắt thuốc cầm máu rồi bỏ đi
pros: Không tốn gì; Cứu được mạng người
cons: Hoa Tông không biết ơn ngươi
outcome: Ngươi băng vết thương sơ sài rồi quay đi. Sau lưng, tiếng cảm ơn yếu ớt vọng theo.
exp: 15
karma: 1

choice: Lục túi nàng rồi bỏ đi
pros: Nhận linh thạch và đan dược
cons: Nhân quả xấu, Hoa Tông sẽ truy
outcome: Ngươi lấy túi đan dược. Ánh mắt nàng nhìn theo, không nói nổi một lời.
stones: 40
karma: -3
flags: hoa_robbed

## event st_hoa_tong_3
title: Hoa Tông báo đáp
chain: story_hoa_tong
chainStep: 2
text: Một trưởng lão Hoa Tông tìm tới: "Đệ tử ta kể lại chuyện đó. Hoa Tông không nợ ân tình."
choice: Nhận lời hướng dẫn y thuật
pros: Nhận Bách Thảo Điển; Sinh lực tăng bền vững
cons: Không có
outcome: Trưởng lão trao cho ngươi một cuốn bách thảo điển, gáy sách còn thơm mùi thuốc.
exp: 25
karma: 1

choice: Chỉ xin một viên đan hồi phục
pros: Hồi phục ngay lập tức
cons: Bỏ lỡ Bách Thảo Điển
outcome: Ngươi nuốt viên đan, sinh lực dâng trào.
exp: 10
hpPct: 0.35

## NHÓM 6: BA BỘ TRUYỆN LIÊN QUÂN — ĐẠI THIÊN THẾ GIỚI

## event ev_dptk_di_hoa
title: Dị hỏa đầu tiên
group: extra
text: Trong hang núi Vân Lam, ngọn lửa sẫm màu bùng lên rồi tắt. Một giọng nói già nua vang lên: "Ngươi muốn mạnh lên... hay muốn sống yên ổn?"
choice: Giơ tay vào ngọn lửa, nhận Dị Hỏa
pros: Nhận mảnh Dị Hỏa; Tu vi +40; Mở khóa ngoại truyện "Dị Hỏa bốn phương"
cons: Lửa phản phệ, mất sinh lực; Bị Hồn Điện để mắt
outcome: Ngọn lửa chui vào lòng bàn tay ngươi. Trong đầu, một lời thách thức vừa được ghi xuống.
exp: 40
hp: -15
karma: -1
flags: di_hoa_seed
startStory: story_di_hoa

choice: Lùi lại, niệm quyết trấn lửa rồi đi
pros: An toàn; Tâm cảnh thêm vững
cons: Bỏ lỡ cơ duyên Dị Hỏa
outcome: Ngươi niệm quyết, ngọn lửa thu lại thành một viên đá lạnh. Giọng già cười khẽ rồi tan trong hang tối.
exp: 18
karma: 1

choice: Vẽ địa đồ sơn môn Vân Lam rồi bán cho lái buôn
pros: Linh thạch +40
cons: Nhân quả xấu; Vân Lam tông truy ngươi
outcome: Lá buôn giấu cuộn địa đồ vào tay áo. Ngươi nghe loáng thoáng tiếng chuông Vân Lam tông reo khắp sơn.
stones: 40
karma: -2
flags: van_lam_truy

## event ev_dct_muc_vuc
title: Linh lộ Mục vực
group: extra
text: Trước mặt là một con đường linh quang xuyên qua vách đá — "Linh lộ" Mục vực. Mỗi bước trên đường đều vang lên một cái tên chưa từng được đánh vần.
choice: Bước lên Linh lộ
pros: Tu vi +45; Mở lộ trình Bắc Linh viện
cons: Mất sinh lực vì uy áp; Mở khóa ngoại truyện
outcome: Linh quang nhận ngươi làm kẻ bước qua thứ một nghìn không tên. Một cái tên lạ vừa khắc lên Linh lộ.
exp: 45
hp: -10
flags: linh_lo
startStory: story_linh_lo

choice: Nhặt đá dưới chân Linh lộ
pros: Linh thạch +35; Có thể nhận bảo vật
cons: Bỏ lỡ ngoại truyện; Kẻ canh lộ có thể phát giác
outcome: Ngươi nhặt được một viên đá còn ấm linh khí, chưa kịp nhìn kỹ thì Linh lộ đã đóng lại sau lưng.
stones: 35
chance: 0.8
fail: Một bàn tay linh quang đẩy ngươi ra khỏi lộ.
failHp: -18

choice: Ghi tên mình lên Linh lộ
pros: Mở con đường tu luyện mới
cons: Một đời này, tên ngươi sẽ bị kẻ khác truy
outcome: Ngươi khắc tên lên vách đá. Từ nay, mỗi khi người khác qua đây, họ sẽ đọc được tên ngươi.
exp: 30
karma: 1
flags: linh_lo_ten

## event ev_vdck_dai_thien
title: Đại Thiên Thế Giới — Thương Khung Bảng
group: extra
text: Ba con đường tu luyện — Đấu khí, Linh lộ và Nguyên lực — cùng hội tụ tại Đại Thiên Thế Giới. Giữa trời nổi lên Thương Khung Bảng, tấm bảng ghi tên những cường giả đã khắc dấu mình lên đó — trong đó có ba nhân vật chính của ba bộ truyện.
choice: Bước tới Thương Khung Bảng, thử khắc tên mình
pros: Mở thế giới liên quân; Tu vi +60
cons: Không thể quay lại con đường cũ; Phải chọn một trong ba đạo
outcome: Tên ngươi hiện lên trên Thương Khung Bảng, chỉ một nét mờ. Sau lưng, ba con đường cũ chìm vào sương mù.
exp: 60
flags: dai_thien_cua
startStory: story_hop_nhat

choice: Quay lại, tu tiếp con đường cũ
pros: An toàn; Giữ nhân quả
cons: Không mở được thế giới liên quân
outcome: Ngươi xoay lưng lại Thương Khung Bảng. Ba con đường tu luyện vẫn nằm đó, chờ kẻ khác.
exp: 20
karma: 1

choice: Đứng dưới bảng, đọc tên người đi trước
pros: Hiểu thêm quan hệ ba thế giới
cons: Không nhận được gì ngay
outcome: Ngươi nhận ra ba cái tên ở ba tầng bảng khác nhau vốn là ba nhánh của cùng một gốc.
exp: 35
lore: lore_dai_thien

## NHÓM 7: NGOẠI TRUYỆN BA BỘ TRUYỆN LIÊN QUÂN

## story story_di_hoa
title: Dị Hỏa bốn phương
tagline: Ngọn lửa là kẻ thầy khó tính nhất
intro: Mảnh Dị Hỏa trong tay ngươi chập chờn như muốn dẫn ngươi tới một nơi có lửa.
steps: st_di_hoa_2; st_di_hoa_3; st_di_hoa_4
rewardText: Hoàn thành ngoại truyện: Dị Hỏa bốn phương
rewardExp: 120
rewardStones: 60
rewardArtifact: art_di_hoa_hoan
lore: lore_di_hoa

## story story_linh_lo
title: Linh lộ Mục vực
tagline: Một con đường, một cái tên
intro: Linh lộ đã nhận ngươi. Nhưng con đường đó không chỉ dẫn tới nơi ngươi muốn.
steps: st_linh_lo_2; st_linh_lo_3; st_linh_lo_4
rewardText: Hoàn thành ngoại truyện: Linh lộ Mục vực
rewardExp: 130
rewardStones: 70
rewardSkill: loi_tinh_anh
lore: lore_linh_lo

## story story_hop_nhat
title: Hội Tụ Ba Đạo
tagline: Ba bộ truyện, một tấm bảng
intro: Từ Đại Thiên Thế Giới nhìn xuống, ba thế giới đang dần chồng lên nhau — và trên Thương Khung Bảng, ba cái tên đang sáng lên cùng lúc.
steps: st_hop_nhat_2; st_hop_nhat_3; st_hop_nhat_4
rewardText: Hoàn thành ngoại truyện: Hội Tụ Ba Đạo
rewardExp: 180
rewardStones: 100
rewardArtifact: art_dai_thien_an
lore: lore_hop_nhat

## event st_di_hoa_2
title: Hỏa bốn phương
chain: story_di_hoa
chainStep: 1
text: Trong hang, Dị Hỏa tách thành bốn luồng lửa: một luồng xanh lạnh, một luồng đỏ ngợp, một luồng đen khói, một luồng trắng như tuyết. Mỗi luồng hát một giọng khác nhau.
choice: Thu cả bốn luồng vào đan điền
pros: Mở khóa sức mạnh bốn loại Dị Hỏa
cons: Rất đau đớn; Có thể tẩu hỏa nhập ma
outcome: Bốn luồng lửa quấn vào kinh mạch ngươi như bốn con rồng nhỏ. Ngươi nghe rõ tiếng gầm của chúng.
exp: 60
chance: 0.6
fail: Bốn luồng lửa đánh nhau trong kinh mạch, ngươi phun máu.
failHp: -35
flags: di_hoa_bon

choice: Chọn một luồng, học cách nói chuyện với lửa
pros: An toàn; Hiểu Dị Hỏa hơn
cons: Mất cơ hội cả bốn luồng
outcome: Ngươi chạm vào luồng lửa xanh lạnh. Giọng nó nhỏ như tiếng nước: "Chậm thôi, con người."
exp: 40
karma: 1

choice: Đập vỡ tất cả, nhốt lửa dưới đáy hang
pros: Tránh nghiệp chướng; Nhân quả tốt
cons: Không nhận được Dị Hỏa
outcome: Ngươi đóng cửa hang lại. Tiếng lửa tắt dần sau đá.
exp: 30
karma: 2

## event st_di_hoa_3
title: Dược Lão dặn dò
chain: story_di_hoa
chainStep: 2
text: Một hư ảnh áo xanh hiện ra bên đống lửa: "Lửa không có tội. Kẻ giữ lửa mới có thể có tội. Ngươi chọn cho nó một chủ nhân chưa?"
choice: Nhận lời Dược Lão, giữ Dị Hỏa cho riêng mình
pros: Nhận bảo vật Dị Hỏa Hoàn; Tu vi +80
cons: Trở thành mục tiêu của Hồn Điện
outcome: Hư ảnh mỉm cười, đặt vào tay ngươi một chiếc vòng còn ấm. "Giữ kỹ, đừng để lửa ăn mất ngươi."
exp: 80
artifact: art_di_hoa_hoan
lore: lore_di_hoa
karma: 1

choice: Chia Dị Hỏa cho dân làng quanh núi
pros: Nhân quả rất tốt; Dân chúng ghi ơn
cons: Mất Dị Hỏa Hoàn
outcome: Ngọn lửa nhỏ chạy khắp làng, thắp sáng từng bếp. Ngươi nghe tiếng trẻ con cười trong sương.
exp: 45
karma: 3

choice: Đem Dị Hỏa bán cho Hồn Điện
pros: Linh thạch +120
cons: Nhân quả rất xấu; Hồn Điện có thêm lửa
outcome: Bóng áo choàng đen nhận lửa, không nói một lời. Ngươi biết mình vừa đổi một ngọn lửa lấy một mối họa.
stones: 120
karma: -4

## event st_linh_lo_2
title: Người canh Linh lộ
chain: story_linh_lo
chainStep: 1
text: Giữa đường Linh lộ, một thiếu niên ngồi chặn ngang lối: "Ta đã bị đuổi khỏi đường này. Ngươi có thể giúp ta quay lại... hoặc bước qua xác ta."
choice: Dùng sức mạnh đưa hắn quay lại Linh lộ
pros: Mở khóa ngoại truyện; Nhân quả tốt
cons: Tốn linh thạch; Phải chịu khiêu khích
outcome: Ngươi đỡ thiếu niên dậy, đặt tay hắn lên Linh quang. Con đường nhận ra hắn.
stones: -30
exp: 35
karma: 2
flags: muc_tren_lo

choice: Bước qua hắn, đi tiếp
pros: Không mất gì; Nhanh chóng
cons: Nhân quả xấu
outcome: Hắn ngã nhào xuống sườn đá, tiếng chửi rủa vọng theo ngươi.
exp: 20
karma: -2

choice: Đổi tên hắn lấy một lời hứa
pros: Có đồng minh; Nhận thông tin
cons: Mắc nợ một lời hứa
outcome: Hắn ngoắc tay: "Được. Từ nay, mỗi lần ngươi cần, ta sẽ đến — một lần."
exp: 25
flags: muc_no

## event st_linh_lo_3
title: Đại Thiên Thế Giới — Thương Khung Bảng
chain: story_linh_lo
chainStep: 2
text: Cuối Linh lộ, Đại Thiên Thế Giới hiện ra trước mắt: giữa trời là Thương Khung Bảng khổng lồ khắc đầy những cái tên — nơi ba nhân vật chính của ba bộ truyện đều đã để lại dấu tên mình.
choice: Ghi danh Đại Thiên, chọn đường của mình
pros: Nhận kỹ năng Lôi Tinh Ánh; Tu vi +70
cons: Không thể quay lại Bắc Linh yên ổn
outcome: Ngươi chạm vào màng sáng. Trong khoảnh khắc, ngươi thấy cả ba thế giới cùng một bản đồ, và một khoảng trống còn chờ tên ngươi trên Thương Khung Bảng.
exp: 70
skill: loi_tinh_anh
lore: lore_linh_lo

choice: Rút lui, giữ con đường nhỏ của riêng mình
pros: An toàn; Giữ được Bắc Linh
cons: Bỏ lỡ con đường Đại Thiên
outcome: Ngươi lùi lại. Linh lộ khép lại sau lưng, nhưng một vệt sáng vẫn còn trên tay.
exp: 30
karma: 1

## event st_hop_nhat_2
title: Ba đạo giao thoa
chain: story_hop_nhat
chainStep: 1
text: Tại Đại Thiên Thế Giới, dưới chân Thương Khung Bảng, ba bóng người ngồi trên bậc đá — mỗi người mang một luồng đạo khí khác nhau: Đấu khí, Linh lộ và Nguyên lực. Không ai nói trước.
choice: Ngồi xuống, nghe ba người kể
pros: Hiểu căn nguyên ba thế giới; Tu vi +80
cons: Tốn thời gian, dễ bị phát hiện
outcome: Người thứ nhất nói về lửa. Người thứ hai nói về con đường. Người thứ ba nói về mảnh vỡ thế giới. Ba câu chuyện khớp vào nhau.
exp: 80
karma: 1
lore: lore_hop_nhat

choice: Đưa tay chạm vào Thương Khung Bảng, tự mình tìm đáp án
pros: Có thể nhận bảo vật mạnh
cons: Rất nguy hiểm
outcome: Tên trên bảng sáng lên, kéo ngươi xuyên qua ba lớp thế giới.
exp: 55
chance: 0.6
fail: Uy áp từ bảng đánh ngươi văng ra.
failHp: -35

choice: Rút lui, báo tin cho cả ba thế lực
pros: Linh thạch +80; Có đồng minh
cons: Bị cả ba nghi ngờ
outcome: Ba thế lực thu xếp gặp nhau, và tên ngươi nằm trong danh sách đầu tiên.
stones: 80
flags: ba_the_luc

## event st_hop_nhat_3
title: Chân tướng Đại Thiên Thế Giới
chain: story_hop_nhat
chainStep: 2
text: Ba bóng người đứng dậy, cùng nhìn lên Thương Khung Bảng. "Ba bộ truyện, một cái gốc. Ngươi đã tới được đây, vậy ngươi chọn gì?"
choice: Nhận Ấn Đại Thiên, nối lại ba đạo
pros: Nhận bảo vật Đại Thiên Ấn; Tu vi +100
cons: Gánh lấy nghiệp của cả ba thế giới
outcome: Ba luồng khí quấn vào tay ngươi. Trên Thương Khung Bảng, ba cái tên chậm rãi nối thành một nét.
exp: 100
artifact: art_dai_thien_an
lore: lore_hop_nhat
karma: 1

choice: Để ba đạo tự do, không ai đứng trên ai
pros: Nhân quả rất tốt; Giữ được ba thế giới
cons: Không nhận bảo vật
outcome: Ngươi buông tay. Ba luồng khí rời đi, mỗi luồng về một phía.
exp: 60
karma: 3

choice: Đứng giữa, lấy cả ba làm của mình
pros: Rất nhiều linh thạch; Tu vi lớn
cons: Nhân quả cực xấu; Trở thành kẻ thù cả ba thế lực
outcome: Ba luồng khí bị ngươi ép vào một chỗ. Trên Thương Khung Bảng, một dòng chữ đen loang ra.
stones: 150
exp: 70
karma: -5
flags: ba_dao_doan

## bicanh bc_hon_dien
title: Hồn Điện Tổng Đàn
ttl: 2
cooldown: 24
text: Một tòa điện đá đen lơ lửng giữa màn sương, xung quanh là những bóng áo choàng lặng như tượng. Hồn Điện chưa từng cho không ai thứ gì.
choice: Lẻn vào thư khố Hồn Điện
pros: Có thể nhận bảo vật Hồn Điện Lệnh; Tu vi +90
cons: Rất dễ bị phát hiện, mất máu nặng; Cần thần thức ≥ 32
reqSpirit: 32
outcome: Giữa những giá gỗ, một chiếc lệnh bài đen vẫn còn ấm hơi người.
exp: 90
artifact: art_hon_dien_an
chance: 0.5
fail: Bóng áo choàng quay đầu lại. Ngươi chỉ kịp thấy một đôi mắt trắng dã.
failHp: -45

choice: Trả lại một mảnh Dị Hỏa cho Hồn Điện
pros: Nhân quả tốt; Hồn Điện giảm để mắt
cons: Mất mảnh Dị Hỏa nếu có
outcome: Bóng áo choàng nhận mảnh lửa, khẽ gật đầu rồi tan vào sương.
exp: 60
karma: 2

choice: Niệm chú phong tỏa điện đường rồi rời đi
pros: An toàn; Nhân quả tốt
cons: Không nhận gì
outcome: Ngươi khép cổng điện lại. Tiếng chuông đen vọng theo một hồi rồi tắt.
exp: 40
karma: 1

## bicanh bc_linh_lo_dinh
title: Linh Lộ Đỉnh
ttl: 2
cooldown: 26
text: Linh lộ dẫn lên đỉnh núi, nơi hàng nghìn cái tên khắc trên vách đá. Một cột sáng ở giữa đỉnh, bên trong có thứ gì đó đang chờ.
choice: Bước vào cột sáng
pros: Có thể nhận Linh Lộ Ấn; Tu vi +100
cons: Uy áp rất mạnh; Cần thể chất ≥ 38 và thần thức ≥ 38
reqBody: 38
reqSpirit: 38
outcome: Cột sáng nuốt ngươi vào trong. Khi ngươi bước ra, trên tay có một ấn ký lấp lánh.
exp: 100
artifact: art_linh_lo_an
chance: 0.55
fail: Cột sáng đẩy ngươi ra, ngực đau nhói.
failHp: -40

choice: Khắc thêm một cái tên lạ lên vách đá
pros: Tu vi +70; Nhân quả tốt
cons: Không nhận bảo vật
outcome: Ngươi khắc tên một người đã khuất lên vách đá. Linh lộ khẽ rung, như ghi nhớ.
exp: 70
karma: 2

choice: Ngồi tĩnh tâm bên cột sáng
pros: Hồi phục; Tu vi +50
cons: Không nhận gì thêm
outcome: Ngươi ngồi xuống, hít thở theo nhịp sáng. Cơ thể nhẹ dần.
exp: 50
hpPct: 0.25

## bicanh bc_thuong_co_cong
title: Thương Khung Bảng
ttl: 2
cooldown: 30
text: Giữa Đại Thiên Thế Giới, Thương Khung Bảng sừng sững giữa mây, khắc đầy tên những kẻ từng bước tới đỉnh cao — trong đó có ba nhân vật chính của ba bộ truyện. Ai muốn để lại tên mình đều phải trả một cái giá.
choice: Thử khắc tên mình lên bảng
pros: Có thể nhận Đại Thiên Ấn; Tu vi +150
cons: Chịu uy áp Thương Khung Bảng; Cần thể chất ≥ 46 và thần thức ≥ 46
reqBody: 46
reqSpirit: 46
outcome: Bảng rung lên khi ngươi chạm vào. Một luồng khí cổ xưa chảy vào kinh mạch, và tên ngươi hiện lên rất nhỏ.
exp: 150
artifact: art_dai_thien_an
chance: 0.45
fail: Uy áp từ bảng đè xuống, ngươi quỵ gối.
failHp: -55

choice: Để lại một lời nhắn cho kẻ đi sau
pros: Nhân quả tốt; Tu vi +80
cons: Không nhận bảo vật
outcome: Ngươi khắc vài chữ dưới chân bảng: "Ba đường, một gốc. Đi chậm thôi."
exp: 80
karma: 2

choice: Quan sát ba đạo từ xa rồi rút lui
pros: An toàn
cons: Không nhận gì
outcome: Ngươi ngồi xuống triền núi, nhìn ba con đường sáng mãi trong đêm dưới ánh bảng.
exp: 45

## NHÓM 5: SỔ TAY THẾ GIỚI (LORE)

## lore lore_viem_thanh
title: Viêm Thành
category: region
hint: Thành trì nơi hành trình bắt đầu
text: Viêm Thành là thành trì của Lâm gia và Huyết Lang Bang, nơi linh khí loãng nhất Đông Huyền Vực nhưng lại ẩn giấu nhiều kỳ vật Viễn Cổ. Lâm Động — một thiếu niên bị khinh thường — đã nhặt được Thạch Phù tại đây, mở ra con đường nghịch thiên.

## lore lore_loi_uyen
title: Lôi Uyên Sơn
category: region
hint: Sơn môn Lôi hệ
text: Lôi Uyên Sơn nổi tiếng với Lôi Đế Quyền và những đệ tử tính tình cương mãnh. Điện quang chớp giật quanh năm khiến nơi đây vừa là thánh địa tu luyện, vừa là nơi thử thân của kẻ muốn chứng minh mình.

## lore lore_dai_hoang
title: Đại Hoang
category: region
hint: Hoang vu biên ải
text: Đại Hoang là vùng đất hoang tàn, nơi di tích Viễn Cổ và Thổ hệ tu sĩ ẩn mình. Cổ bia, cổ thú và những phù văn không ai giải nổi nằm rải rác giữa cát bụi.

## lore lore_loan_ma_hai
title: Loạn Ma Hải
category: region
hint: Biển hỗn mang
text: Loạn Ma Hải là biển hỗn mang nơi hải tặc, yêu thú và cường giả tranh nhau từng mảnh Tổ Phù. Người ta nói dưới đáy biển có cả một tòa cung điện của kẻ đã chết từ thời Thái Cổ.

## lore lore_yeu_vuc
title: Yêu Vực
category: region
hint: Lãnh địa Yêu tộc
text: Yêu Vực do Thiên Long Yêu Soái thống lĩnh. Vạn yêu nghe lệnh một tiếng gầm, và không ai dám bước vào mà không chuẩn bị sẵn đường lui.

## lore lore_di_ma
title: Dị Ma Vực
category: region
hint: Chiến trường cuối cùng
text: Dị Ma Vực là nơi Dị Ma Vương và Tà Ma Chí Tôn chờ đợi. Ma khí ở đây đặc đến mức ánh sáng cũng phải cúi đầu.

## lore lore_thach_phu
title: Thạch Phù
category: story
hint: Kỳ vật Lâm Động nhặt được
text: Thạch Phù là một viên đá kỳ lạ có khả năng thôn phệ nguyên lực và lưu giữ phù văn Viễn Cổ. Nó chọn chủ nhân rất kỹ — và một khi đã chọn, sẽ không dễ buông tay.

## lore lore_lam_gia
title: Huyết thù Lâm gia
category: story
hint: Mối thù giữa Lâm gia và Huyết Lang Bang
text: Huyết Lang Bang từ lâu đã nhắm vào Lâm gia. Một lời thề trong đêm lửa đã biến ngươi thành một phần của mối thù đó.

## lore lore_am_khoi
title: Âm Khôi Tông
category: sect
hint: Bóng tối ẩn sau phù ấn
text: Âm Khôi Tông tu luyện ảo thuật và khôi lỗi. Họ không bao giờ cho không — mỗi món quà đều là một món nợ, và một món nợ ở Âm Khôi Tông có thể theo ngươi tới tận kiếp sau.

## lore lore_hoa_tong
title: Hoa Tông
category: sect
hint: Tông môn luyện đan
text: Hoa Tông lấy y đạo làm gốc, luyện đan cứu người. Người của Hoa Tông ít khi ra tay trước, nhưng một khi đã quyết, cả núi thuốc độc cũng có thể đổ xuống đầu kẻ thù.

## lore lore_dao_tong
title: Đạo Tông
category: sect
hint: Đại tông Đông Huyền Vực
text: Đạo Tông trọng phù đạo và nguyên lực tinh thuần. Đạo của họ rất rộng: một đạo đến cùng, vạn pháp quy tông.

## lore lore_vinh_hang
title: Truyền thuyết Vĩnh Hằng
category: legend
hint: Chí tôn đại đạo
text: Tương truyền kẻ chạm được Vĩnh Hằng có thể thôn phệ cả trời đất. Nhưng càng gần Vĩnh Hằng, cái giá phải trả càng lớn — và không phải ai trả nổi.

## lore lore_gia_ma
title: Gia Mã Đế Quốc
category: region
hint: Đấu Khí Đại Lục — quê hương Tiêu Viêm
text: Gia Mã Đế Quốc nằm ở góc đông bắc Đấu Khí Đại Lục, nơi Vân Lam Tông và Học viện Già Nam đứng trên muôn dân. Từ hang núi sau Vân Lam Tông, một ngọn Dị Hỏa đã chọn người thừa kế — và cuộc chiến với Hồn Điện bắt đầu từ đó.

## lore lore_bac_linh
title: Bắc Linh Viện
category: region
hint: Đại Thiên Thế Giới — nơi Mục Trần bắt đầu
text: Bắc Linh Viện là một trong bốn đại viện của Bắc Linh Cảnh, nơi các thiếu niên tranh giành danh ngạch tiến vào Linh lộ. Bên trong Linh lộ là Mục vực, nơi những cái tên chưa từng được đánh vần vẫn còn nằm lại.

## lore lore_thuong_co
title: Đại Thiên Thế Giới
category: region
hint: Nơi hội tụ ba thế giới và Thương Khung Bảng
text: Đại Thiên Thế Giới là nơi hội tụ của ba thế giới, nơi ba con đường tu luyện Đấu khí, Linh lộ và Nguyên lực cùng chảy về một mối. Giữa Đại Thiên Thế Giới có Thương Khung Bảng — nơi ba nhân vật chính của ba bộ truyện đều đã khắc tên mình lên đó.

## lore lore_dau_pha
title: Đấu Khí Đại Lục
category: legend
hint: Đấu Phá Thương Khung
text: Đấu Khí Đại Lục là thế giới nơi tu sĩ rèn Đấu khí theo chín bậc: Đấu giả, Đấu Sư, Đấu Linh, Đấu Vương, Đấu Hoàng, Đấu Tông, Đấu Tôn, Đấu Thánh, Đấu Đế. Tiêu Viêm, một thiên tài rơi rụng, đã gặp Dược Lão và mở con đường thôn phệ Dị Hỏa để trở thành Đấu Đế.

## lore lore_dai_chua_te
title: Đại Thiên Thế Giới
category: legend
hint: Đại Chúa Tể
text: Đại Thiên Thế Giới là nơi các vị diện giao nhau, vạn tộc cùng tranh một chỗ đứng. Tu luyện ở đây đi theo con đường "Linh lộ": mở Linh lộ, bước qua Linh trận, vượt Chí Tôn để trở thành Chúa tể.

## lore lore_dai_thien
title: Đại Thiên — Một Gốc Ba Nhánh
category: legend
hint: Nơi ba con đường hội tụ
text: Đại Thiên Thế Giới là nơi hội tụ của ba thế giới từng là một. Khi thế giới vỡ ra thành ba, Đấu khí, Linh lộ và Nguyên lực mỗi nhánh đi về một phía — nhưng Thương Khung Bảng giữa Đại Thiên Thế Giới vẫn khắc chung tên của ba nhánh đạo ấy.

## lore lore_di_hoa
title: Dị Hỏa
category: story
hint: Ngọn lửa có linh tính
text: Dị Hỏa là những ngọn lửa sinh ra từ đất trời, mỗi ngọn có linh tính riêng. Kẻ thôn phệ Dị Hỏa mạnh lên rất nhanh, nhưng phải luôn cẩn thận kẻo bị lửa nuốt mất lý trí.

## lore lore_linh_lo
title: Linh lộ
category: story
hint: Con đường của Đại Thiên
text: Linh lộ là con đường ánh sáng chỉ mở cho những ai được nó thừa nhận. Mỗi bước trên Linh lộ khắc một cái tên; kẻ không tên không thể bước qua, kẻ có tên sẽ bị cả Đại Thiên nhìn thấy.

## lore lore_hop_nhat
title: Hội Tụ Ba Đạo
category: story
hint: Ba bộ truyện, một cái gốc
text: Hội Tụ Ba Đạo là thời khắc ba con đường tu luyện gặp lại nhau tại Đại Thiên Thế Giới, dưới chân Thương Khung Bảng. Kẻ đứng giữa phải chọn: nối lại cái gốc, buông tay để ba đạo tự do, hay gom cả ba về mình.

## lore lore_van_lam
title: Vân Lam Tông
category: sect
hint: Tông môn Đấu Khí Đại Lục
text: Vân Lam Tông đứng đầu Gia Mã Đế Quốc, trọng luyện đan và khống hỏa. Sơn môn của họ tựa vào một ngọn núi đầy Dị Hỏa ẩn mình.

## lore lore_bac_linh_vien
title: Bắc Linh Viện
category: sect
hint: Học viện Đại Thiên
text: Bắc Linh Viện dạy thiếu niên mở Linh lộ và luyện Linh trận. Học viện không hỏi xuất thân, chỉ hỏi một câu: ngươi có dám bước lên Linh lộ hay không.

## lore lore_hon_dien
title: Hồn Điện
category: sect
hint: Thế lực bóng tối
text: Hồn Điện là thế lực tập hợp những kẻ tu luyện linh hồn và ảo thuật. Họ không cho không — mọi món quà của Hồn Điện đều được ghi sổ, và sổ đó không bao giờ được xóa.

## NHÓM 8: ĐỜI THƯỜNG NHÂN — TUỔI THỌ & LỰA CHỌN

## event ev_doi_thuong
title: Một ngày ở Viêm Thành
text: Trời chưa sáng, tiếng gà đã gáy bên ngoài tường thành. Ngươi có một thân thể bình thường, một ngày dài trước mắt, và không ai bắt ngươi phải trở thành ai cả.
choice: Sống an phận, làm một người bình thường đến cuối đời
hint: Kết thúc hành trình tại đây, sống trọn một đời không tu luyện
pros: Nhân quả tốt; Một cái kết bình yên
cons: Hành trình khép lại, không thể đạt tới đại đạo
outcome: Ngươi chọn con đường không ai để ý: cày ruộng, buôn bán nhỏ, lấy vợ/vợ chồng, nuôi con. Nhiều năm sau, người ta kể về một người hiền lành chưa từng biết tới chiến tranh tu sĩ.
age: 48
karma: 2
ending: peaceful

choice: Tìm một cuốn công pháp nhập môn, thử bước vào tu luyện
hint: Mở ra con đường tu sĩ, khởi đầu chậm hơn thiên tài
pros: Tu vi +18; Có cơ hội bước vào tu luyện
cons: Không có gì bảo đảm ngươi đi được xa
outcome: Ngươi lục trong đống sách cũ của thư viện thành, tìm được một cuốn công pháp nhập môn nhòe nhoẹt. Đêm đó, ngươi ngồi xuống theo thế vẽ trong sách, và cảm thấy một hơi ấm bé xíu trong bụng.
exp: 18
flags: co_cong_phap

choice: Vào rừng săn thú kiếm linh thạch
hint: Kiếm ít linh thạch, dễ bị thương
pros: Linh thạch +18
cons: Có 25% thất bại, mất máu
outcome: Ngươi bẫy được hai con thú nhỏ, mang ra chợ đổi lấy linh thạch.
stones: 18
chance: 0.75
fail: Con thú rừng quay đầu lại, húc ngươi ngã vào bụi gai.
failHp: -14

choice: Nghe ngóng chuyện thiên hạ ở quán trà
hint: Chẳng mất gì, biết thêm chuyện
pros: Tu vi +8
cons: Không được gì nhiều
outcome: Ngươi nghe được chuyện Lâm gia có một thiếu niên bị phế, chuyện Huyết Lang Bang nợ máu, và một tin nhỏ về Thạch Phù sau núi. Lòng ngươi rung lên một chút.
exp: 8

## event ev_cho_doi
title: Chợ đời Viêm Thành
text: Chợ sớm đông nghẹt. Kẻ bán rau, kẻ bán đan dược giả, kẻ bán mộng tu tiên. Ngươi có trong tay chút linh thạch và một buổi sáng rảnh rỗi.
choice: Đặt cược vào bàn xúc xắc
hint: Thắng lớn, thua trắng
pros: Có thể thắng 32 linh thạch
cons: Có 60% thua mất 12 linh thạch
outcome: Viên xúc xắc dừng lại đúng mặt ngươi đặt. Chủ bàn nghiến răng trả tiền.
stones: 32
chance: 0.4
fail: Viên xúc xắc lăn ra mặt khác. Chủ bàn cười khẩy thu tiền của ngươi.
failStones: -12

choice: Xin làm thuê khuân hàng cho thương hội
hint: An toàn, kiếm ít
pros: Linh thạch +14
cons: Mất một năm tuổi đời
outcome: Ngươi khuân hàng từ sáng tới tối, đổi lấy một túi linh thạch ít ỏi và cái lưng đau nhừ.
stones: 14
age: 1

choice: Bỏ đi, không dây dưa với chợ đời
pros: Không mất gì
cons: Không được gì
outcome: Ngươi đi vòng qua đám đông, nghe tiếng mặc cả vang lên rồi chìm dần sau lưng.
exp: 6

## event ev_song_an
title: Ngôi nhà bên sườn núi
text: Ven đường có một căn nhà cũ bỏ không, trước cửa là ruộng nhỏ và một cái giếng còn nước. Chủ nhà đi vắng đã lâu, chỉ để lại một mảnh giấy: "Ai ở thì giữ giùm."
choice: Ở lại đây, sống nốt quãng đời còn lại
hint: Từ bỏ con đường tu luyện, sống yên bình tới già
pros: Nhân quả tốt; Một cái kết bình yên
cons: Hành trình khép lại tại đây
outcome: Ngươi sửa lại mái nhà, trồng rau, gánh nước. Người trong vùng gọi ngươi là "ông chủ nhà bên núi". Một đời trôi qua như nước giếng, trong và chậm.
age: 36
karma: 2
ending: peaceful

choice: Ở lại vài hôm rồi tiếp tục lên đường
hint: Nghỉ ngơi hồi sức, giữ con đường tu luyện
pros: Hồi 25% sinh lực; Tu vi +16
cons: Mất thêm một năm
outcome: Ngươi ngủ một giấc hiếm hoi không mộng mị, rồi khoác áo lên đường.
exp: 16
hpPct: 0.25
age: 1

choice: Bế quan tu luyện trong nhà cũ
hint: Đổi thời gian lấy tu vi
pros: Tu vi +55
cons: Thời gian trôi 5 năm
outcome: Ngươi đóng cửa, mỗi ngày hít thở theo nhịp công pháp. Ngoài kia mùa thay năm lần, ngươi chỉ biết qua ánh sáng lọt qua khe cửa.
exp: 55
age: 5

## event ev_doi_tho
title: Cấm thuật đổi thọ
text: Trong di tích đá xám, một mặt bia khắc chú văn cổ: kẻ nào niệm đủ chín lần sẽ đổi một phần thọ nguyên lấy sức mạnh tức thời. Chữ khắc ghi rõ: "Thời gian là thứ duy nhất công bằng."
choice: Niệm chú, lấy 8 năm thọ đổi sức mạnh
hint: Đổi thọ nguyên lấy tu vi lớn
pros: Tu vi +75
cons: Mất 8 năm tuổi đời
outcome: Mặt bia nóng lên. Ngươi thấy một sợi tóc bạc rơi xuống vai, còn trong kinh mạch thì có thêm một luồng lực.
exp: 75
age: 8

choice: Không đổi, dừng tay trước mặt bia
hint: Giữ thọ nguyên, nhận chút ngộ đạo
pros: Tu vi +18; Giữ nguyên tuổi thọ
cons: Không có sức mạnh lớn
outcome: Ngươi rút tay lại. Chú văn mờ dần, để lại trên vách đá một câu hỏi ngươi sẽ mang theo suốt đời.
exp: 18

choice: Ghi lại chú văn rồi khắc cảnh báo
pros: Nhân quả tốt; Tu vi +14
cons: Không nhận sức mạnh
outcome: Ngươi chép lại chú văn rồi khắc thêm dòng chữ: "Chớ niệm." Người đi sau sẽ biết phải chọn thế nào.
exp: 14
karma: 2
