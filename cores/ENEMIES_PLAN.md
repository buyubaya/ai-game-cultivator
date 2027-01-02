# ENEMIES_PLAN — Theo dõi tiến độ fine-tune từng enemy

> Trạng thái: `pending` → `done`. Có thể dừng giữa chừng; chạy lại script sẽ bỏ qua enemy đã `done`.
> Win-rate đo với người chơi cùng cảnh giới: cột đầu là không đồ (dải hên xui), ba cột sau là đồ hỗ trợ +15%/+30%/+50% chỉ số chiến đấu chính.

| # | Enemy ID | Tên | Tier | Hạng | Hệ | Trạng thái | Win-rate (không đồ) | Thời gian giết TB (s) | Số lượt sống sót TB | HP người chơi còn TB | Đồ nhẹ (+15%) | Đồ vừa (+30%) | Đồ mạnh (+50%) | Vòng tune | Ghi chú |
|---|----------|-----|------|------|----|------------|---------------------|------------------------|---------------------|----------------------|---------------|---------------|----------------|-----------|---------|
| 1 | e_t0_normal | Sơn Lang Hoang | 0 | normal | wind | done | 65.0% | 12.5 | 3.9 | 11.2% | 96.3% | 99.4% | 100.0% | 5 | Đạt: no-gear 55.0%-70.0%, đồ vừa ≥95.0%, mạnh ≥98.0% |
| 2 | e_t0_elite | Lâm Gia Đấu Sĩ | 0 | elite | body | done | 55.6% | 14.2 | 4.3 | 9.6% | 90.0% | 97.5% | 100.0% | 4 | Đạt: no-gear 45.0%-58.0%, đồ vừa ≥95.0%, mạnh ≥98.0% |
| 3 | e_t0_boss | Huyết Lang Bang Chủ | 0 | boss | tool | done | 42.5% | 14.1 | 4.3 | 7.0% | 81.3% | 98.1% | 100.0% | 5 | Đạt: no-gear 35.0%-48.0%, đồ vừa ≥90.0%, mạnh ≥95.0% |
| 4 | e_t1_normal | Lôi Uyên Tạp Dịch | 1 | normal | lightning | done | 61.9% | 11.1 | 3.5 | 12.9% | 91.3% | 95.6% | 100.0% | 4 | Đạt: no-gear 55.0%-70.0%, đồ vừa ≥95.0%, mạnh ≥98.0% |
| 5 | e_t1_elite | Độc Xà Trại Chủ | 1 | elite | earth | done | 52.5% | 13.4 | 4.1 | 10.7% | 78.1% | 95.0% | 99.4% | 4 | Đạt: no-gear 45.0%-58.0%, đồ vừa ≥95.0%, mạnh ≥98.0% |
| 6 | e_t1_boss | Lôi Yêu Soái | 1 | boss | lightning | done | 38.1% | 12.9 | 3.9 | 6.4% | 73.1% | 90.6% | 98.1% | 1 | Đạt: no-gear 35.0%-48.0%, đồ vừa ≥90.0%, mạnh ≥95.0% |
| 7 | e_t2_normal | Sa Mạc Lang Vương | 2 | normal | wind | done | 63.7% | 12.3 | 3.8 | 11.6% | 89.4% | 100.0% | 100.0% | 2 | Đạt: no-gear 55.0%-70.0%, đồ vừa ≥95.0%, mạnh ≥98.0% |
| 8 | e_t2_elite | Âm Khôi Pháp Sư | 2 | elite | illusion | done | 50.6% | 13.4 | 4.2 | 9.2% | 85.6% | 96.9% | 98.8% | 5 | Đạt: no-gear 45.0%-58.0%, đồ vừa ≥95.0%, mạnh ≥98.0% |
| 9 | e_t2_boss | Hoàng Phủ Thạch | 2 | boss | earth | done | 47.5% | 14.0 | 4.3 | 11.0% | 75.0% | 90.6% | 97.5% | 8 | Đạt: no-gear 35.0%-48.0%, đồ vừa ≥90.0%, mạnh ≥95.0% |
| 10 | e_t3_normal | Hải Tặc Thủy Quái | 3 | normal | water | done | 61.3% | 11.4 | 3.5 | 14.9% | 87.5% | 96.3% | 100.0% | 4 | Đạt: no-gear 55.0%-70.0%, đồ vừa ≥95.0%, mạnh ≥98.0% |
| 11 | e_t3_elite | Phù Sư Hộ Pháp | 3 | elite | seal | done | 48.1% | 14.6 | 4.4 | 7.2% | 85.0% | 98.1% | 100.0% | 5 | Đạt: no-gear 45.0%-58.0%, đồ vừa ≥95.0%, mạnh ≥98.0% |
| 12 | e_t3_boss | Loạn Ma Hải Chủ | 3 | boss | water | done | 45.6% | 13.3 | 4.1 | 11.0% | 76.3% | 90.0% | 97.5% | 8 | Đạt: no-gear 35.0%-48.0%, đồ vừa ≥90.0%, mạnh ≥95.0% |
| 13 | e_t4_normal | Xích Diệm Yêu Hổ | 4 | normal | fire | done | 58.1% | 10.5 | 3.3 | 10.8% | 85.0% | 97.5% | 100.0% | 4 | Đạt: no-gear 55.0%-70.0%, đồ vừa ≥95.0%, mạnh ≥98.0% |
| 14 | e_t4_elite | Kim Bằng Yêu Tướng | 4 | elite | wind | done | 55.0% | 12.8 | 3.9 | 10.2% | 78.1% | 92.5% | 99.4% | 14 | Đạt no-gear nhưng thiếu điều kiện đồ (cần vừa ≥95.0%, mạnh ≥98.0%) |
| 15 | e_t4_boss | Thiên Long Yêu Soái | 4 | boss | wind | done | 42.5% | 12.5 | 3.9 | 8.7% | 76.9% | 92.5% | 99.4% | 1 | Đạt: no-gear 35.0%-48.0%, đồ vừa ≥90.0%, mạnh ≥95.0% |
| 16 | e_t5_normal | Dị Ma Ảo Ảnh | 5 | normal | illusion | done | 59.4% | 11.0 | 3.5 | 13.5% | 89.4% | 97.5% | 99.4% | 2 | Đạt: no-gear 55.0%-70.0%, đồ vừa ≥95.0%, mạnh ≥98.0% |
| 17 | e_t5_elite | Hắc Lôi Ma Tướng | 5 | elite | lightning | done | 55.0% | 11.7 | 3.6 | 12.4% | 83.8% | 94.4% | 98.1% | 14 | Đạt no-gear nhưng thiếu điều kiện đồ (cần vừa ≥95.0%, mạnh ≥98.0%) |
| 18 | e_t5_boss | Dị Ma Vương | 5 | boss | illusion | done | 41.9% | 12.5 | 4.0 | 10.4% | 76.9% | 96.3% | 100.0% | 5 | Đạt: no-gear 35.0%-48.0%, đồ vừa ≥90.0%, mạnh ≥95.0% |
| 19 | e_t6_normal | Đấu Giả Gia Mã | 6 | normal | fire | done | 59.4% | 10.2 | 3.2 | 12.4% | 86.9% | 96.3% | 99.4% | 4 | Đạt: no-gear 55.0%-70.0%, đồ vừa ≥95.0%, mạnh ≥98.0% |
| 20 | e_t6_elite | Hồn Điện Hộ Pháp | 6 | elite | seal | done | 55.6% | 11.9 | 3.7 | 13.4% | 78.8% | 90.6% | 96.3% | 14 | Đạt no-gear nhưng thiếu điều kiện đồ (cần vừa ≥95.0%, mạnh ≥98.0%) |
| 21 | e_t6_boss | Hồn Điện Đan Tôn | 6 | boss | healing | done | 46.9% | 14.7 | 4.7 | 11.0% | 72.5% | 90.6% | 98.8% | 7 | Đạt: no-gear 35.0%-48.0%, đồ vừa ≥90.0%, mạnh ≥95.0% |
| 22 | e_t7_normal | Bắc Linh Học Viên | 7 | normal | seal | done | 60.0% | 11.9 | 3.8 | 13.2% | 90.6% | 98.1% | 100.0% | 2 | Đạt: no-gear 55.0%-70.0%, đồ vừa ≥95.0%, mạnh ≥98.0% |
| 23 | e_t7_elite | Bắc Linh Thủ Tịch | 7 | elite | lightning | done | 55.0% | 12.3 | 3.9 | 15.4% | 81.3% | 95.0% | 99.4% | 5 | Đạt: no-gear 45.0%-58.0%, đồ vừa ≥95.0%, mạnh ≥98.0% |
| 24 | e_t7_boss | Hắc Long Chí Tôn | 7 | boss | body | done | 42.5% | 13.2 | 4.1 | 10.3% | 75.0% | 90.0% | 99.4% | 6 | Đạt: no-gear 35.0%-48.0%, đồ vừa ≥90.0%, mạnh ≥95.0% |
| 25 | e_t8_normal | Thương Khung Thủ Vệ | 8 | normal | tool | done | 66.9% | 12.0 | 3.6 | 15.9% | 87.5% | 95.6% | 98.8% | 5 | Đạt: no-gear 55.0%-70.0%, đồ vừa ≥95.0%, mạnh ≥98.0% |
| 26 | e_t8_elite | Lôi Đế Khí Linh | 8 | elite | lightning | done | 56.3% | 12.6 | 3.8 | 14.9% | 88.8% | 95.6% | 100.0% | 4 | Đạt: no-gear 45.0%-58.0%, đồ vừa ≥95.0%, mạnh ≥98.0% |
| 27 | e_t8_boss | Khí Linh Thương Khung | 8 | boss | tool | done | 46.9% | 15.1 | 4.4 | 8.6% | 75.0% | 90.6% | 98.8% | 8 | Đạt: no-gear 35.0%-48.0%, đồ vừa ≥90.0%, mạnh ≥95.0% |
| 28 | e_t9_normal | Hư Ảnh Chí Tôn | 9 | normal | illusion | done | 69.4% | 11.7 | 3.7 | 18.7% | 88.1% | 98.1% | 100.0% | 4 | Đạt: no-gear 55.0%-70.0%, đồ vừa ≥95.0%, mạnh ≥98.0% |
| 29 | e_t9_elite | Tam Đạo Ấn Linh | 9 | elite | seal | done | 46.3% | 16.2 | 5.0 | 9.6% | 88.1% | 99.4% | 100.0% | 1 | Đạt: no-gear 45.0%-58.0%, đồ vừa ≥95.0%, mạnh ≥98.0% |
| 30 | e_t9_boss | Thượng Cổ Chí Tôn | 9 | boss | body | done | 40.6% | 14.6 | 4.6 | 9.9% | 74.4% | 90.6% | 97.5% | 6 | Đạt: no-gear 35.0%-48.0%, đồ vừa ≥90.0%, mạnh ≥95.0% |
| 31 | e_t10_normal | Dị Ma Tàn Quân | 10 | normal | illusion | done | 70.0% | 11.4 | 3.6 | 19.3% | 90.0% | 96.3% | 100.0% | 3 | Đạt: no-gear 55.0%-70.0%, đồ vừa ≥95.0%, mạnh ≥98.0% |
| 32 | e_t10_elite | Tà Thần Thị Vệ | 10 | elite | seal | done | 57.5% | 15.4 | 4.6 | 12.5% | 78.8% | 92.5% | 97.5% | 14 | Đạt no-gear nhưng thiếu điều kiện đồ (cần vừa ≥95.0%, mạnh ≥98.0%) |
| 33 | e_t10_boss | Tà Thần | 10 | boss | seal | done | 41.3% | 17.7 | 5.4 | 9.0% | 78.1% | 96.3% | 99.4% | 5 | Đạt: no-gear 35.0%-48.0%, đồ vừa ≥90.0%, mạnh ≥95.0% |
