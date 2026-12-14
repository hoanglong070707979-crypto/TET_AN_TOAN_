# Gói lồng tiếng: Tết An Toàn – Đừng Để Mất Tết

## Trạng thái

- Manifest gồm 112 câu thoại thuộc 15 phân cảnh, lấy nguyên văn từ phần `<script>` trong kịch bản đính kèm.
- Mỗi câu có `audio_path` tương đối theo dạng `audio/<line_id>.mp3`.
- Đã tích hợp đủ 112/112 MP3: 109 file từ ZIP Speechma và 3 file lẻ cùng giọng Thu bổ sung sau đó. Tám WAV âm nền và một WAV âm báo đã được tạo trong `audio/ambience/` và `audio/sfx/`.
- Đã nhận dạng lời nói trong 109 MP3 từ ZIP và 3 MP3 bổ sung, rồi ghép lại theo nội dung từng câu trong manifest. Bảng đánh số tên file cũ đã bị lệch: 3 MP3 bổ sung trùng nội dung với 3 câu có sẵn, còn `SCENE_10_L01`, `SCENE_10_L03`, `SCENE_10_L05` không có bản ghi đúng. Ba câu thiếu được tạo mới bằng Edge TTS theo nguyên văn manifest. `audio-import-map.csv`, `voice-file-list.csv` và `voice-production-sheet.csv` đã cập nhật theo ánh xạ mới.
- Phương án miễn phí dùng hai giọng tiếng Việt nền Nam Minh và Hoài Mỹ, rồi điều chỉnh tốc độ/cao độ theo vai. Đây là hai giọng nền, không phải 19 giọng riêng. Dịch vụ Edge được gọi qua endpoint không chính thức; kiểm tra chất lượng từng câu và điều khoản sử dụng trước khi xuất bản.
- Các phần `[DISPLAY_ONLY]`, tên vai và mã dòng không nằm trong `tts_text`.

## Cách dùng

1. Tạo một thư mục `audio/` cạnh `voice-manifest.json` khi tích hợp vào game.
2. Với mỗi bản ghi, dùng `tts_text` làm nội dung tổng hợp và lưu file đúng tên tại `audio_path`.
3. Chọn một giọng AI tổng hợp riêng, ổn định cho từng `voice_id`. Không sao chép giọng người thật; vai `VOICE_CALLER_MOM_AI` là nhân vật giả danh hư cấu, không bắt chước giọng mẹ của người chơi.
4. Dùng `voice-file-list.csv` làm checklist xuất file; giữ từng câu thành một file riêng.

## Hướng diễn xuất

Áp dụng chất giọng trong `voice_map` của kịch bản và `voice-settings.json`: Minh trẻ trung; mẹ ấm áp; bố bình tĩnh; shipper hơi gấp; người giả danh có sức thuyết phục nhưng thúc giục; bạn thân thiện; giáo viên nhẹ nhàng; hệ thống rõ ràng và trung tính. Đọc vừa tốc độ, ngắt nghỉ tự nhiên. Cảnh đáng ngờ thể hiện tò mò hoặc lo lắng vừa phải; phần phát hiện lừa đảo chuyển dần sang bình tĩnh; cảnh gia đình ấm áp; phần kết tích cực. Không mô phỏng giọng người cụ thể.

## Âm thanh nền đã tích hợp

Đã xuất 8 vòng WAV tổng hợp ngắn trong `audio/ambience/` và một âm báo WAV trong `audio/sfx/`. Game phát nền ở mức khoảng 18% âm lượng thoại, chuông thông báo ở khoảng 50%. Đây là âm thanh tổng hợp nhẹ, không phải bản thu hiện trường:

- Phòng ngủ sáng: chim hót nhẹ, không khí buổi sáng.
- Phòng khách/phòng bếp: sinh hoạt gia đình êm dịu.
- Sân trường: tiếng học sinh trò chuyện xa, nhỏ.
- Tiệm Internet: bàn phím và âm thanh phòng máy nhẹ.
- Cửa hàng: âm thanh mua sắm nền nhỏ.
- Quán cà phê: nhạc nhẹ và chuyện trò mờ.
- Điện thoại/tin nhắn: chuông hoặc âm báo ngắn, tránh chồng lên thoại.
- Cảnh cuối: chuỗi chuông giai điệu Tết nhẹ, ấm áp.

Thanh điều khiển trong game cho phép tăng tốc thoại từ 1.0× đến 1.3×; mặc định 1.0×. Tốc độ nền và âm báo không đổi.

## Nhạc chờ và kết thúc

- Màn hình chờ: `audio/asian-new-year-celebration-144761.mp3`, lặp ở âm lượng nền.
- Sau thoại cuối: `audio/applause-cheer-236786.mp3` phát tối đa 5 giây. Nếu không có thao tác, nhạc Tết tiếp tục ở màn kết.
- Nếu tự phát bị trình duyệt chặn, lần bấm/chạm đầu tiên mở khóa nhạc chờ.
- Nhạc: “Asian New Year Celebration” by VPRODMUSIC_Asia_BGM, Pixabay Content ID registered. Vỗ tay: “Applause Cheer” by Driken5482, Pixabay.


