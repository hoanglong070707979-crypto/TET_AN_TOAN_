# TẾT AN TOÀN – ĐỪNG ĐỂ MẤT TẾT

Game web tương tác dạng phim, chạy bằng HTML/CSS/JavaScript thuần và phù hợp để xuất bản trên GitHub Pages.

## Chạy game

GitHub Pages phục vụ trực tiếp thư mục này. Trong GitHub, tải các nội dung bên trong thư mục lên repository, rồi bật **Settings → Pages** và chọn nhánh/thư mục chứa `index.html`.

Để chạy thử trên máy tính, mở terminal tại thư mục và dùng một máy chủ tĩnh, ví dụ:

```bash
python -m http.server 8000
```

Sau đó mở `http://localhost:8000`. Không mở `index.html` bằng `file://` vì trình duyệt chặn tải JSON theo cách đó.

## Lồng tiếng

`voice-manifest.json` có 112 bản ghi thoại. Hãy đặt MP3 ở đúng đường dẫn `audio/<line_id>.mp3` như trường `audio_path`. Mỗi câu là một file riêng. Game sắp xếp câu theo số `_L01`, `_L02`… trong `line_id`, chặn sự kiện chuyển câu trùng và tải lại manifest không dùng cache để giữ đúng thứ tự. Khi MP3 bị thiếu hoặc trình duyệt chặn phát, game vẫn hiện phụ đề và tự chuyển tiếp theo thời lượng ước tính. Nút âm thanh, thanh âm lượng và thanh tốc độ thoại 1.0×–1.3× được áp dụng xuyên suốt; mặc định là 1.0× và game giữ cao độ nếu trình duyệt hỗ trợ.

Đã kiểm tra nội dung MP3 bằng nhận dạng tiếng nói cục bộ và ghép lại theo câu trong kịch bản, không theo thứ tự tên file trong ZIP. Bộ mới dùng 106 bản ghi duy nhất từ ZIP, 3 bản ghi bổ sung phù hợp hơn cho tin nhắn, và 3 câu còn thiếu được tạo bằng Edge TTS. Các file có cùng mã `line_id` với `voice-manifest.json`; bảng `voice-file-list.csv` và `audio-import-map.csv` đã cập nhật.

## Nhạc Tết và tiếng vỗ tay

Màn hình bắt đầu phát `audio/asian-new-year-celebration-144761.mp3` lặp lại trong lúc chờ bắt đầu. Một số trình duyệt chặn tự phát; khi vậy nhạc được bật sau lần bấm/chạm đầu tiên. Khi phim bắt đầu, nhạc chờ dừng để tránh lẫn với thoại và âm nền cảnh. Sau câu cuối, game phát `audio/applause-cheer-236786.mp3` trong 5 giây; nếu người chơi chưa thao tác, nhạc Tết tiếp tục ở màn kết. Điều khiển âm thanh và âm lượng hiện có áp dụng cho cả nhạc lẫn tiếng vỗ tay.

Tín dụng: “Asian New Year Celebration” của VPRODMUSIC_Asia_BGM ([Pixabay](https://pixabay.com/music/world-asian-new-year-celebration-144761/)); “Applause Cheer” của Driken5482 ([Pixabay](https://pixabay.com/sound-effects/applause-cheer-236786/)). Hai tệp được dùng theo Pixabay Content License; bản nhạc Tết được đánh dấu đã đăng ký YouTube Content ID.

## Theo dõi quỹ quà Tết

Trong lúc chơi, thanh `Quỹ quà Tết còn` cập nhật ngay sau lựa chọn. Bộ đếm bắt đầu ở 1.000.000đ và trừ những khoản có giá ghi rõ trong kịch bản: 15.000đ ở SCENE_01, 160.000đ ở SCENE_04, 100.000đ ở SCENE_07 và 200.000đ ở SCENE_08 khi chọn nhánh B. Những khoản không nêu số tiền cụ thể chưa được trừ; sau khi chọn nhánh rủi ro, giao diện nhắc kiểm tra số dư cùng bố mẹ.

Thẻ kết thúc tổng kết tiền ban đầu, khoản rủi ro đã biết, giỏ quà tặng bố mẹ (trái cây và bánh kẹo, 160.000đ) và số còn lại sau khi mua quà. Kịch bản chỉ nói Minh muốn mua một món quà ý nghĩa, không ghi loại quà hay giá cuối; giỏ quà và giá 160.000đ là chi tiết giao diện bổ sung để phép tính có kết quả cụ thể.

## Tạo giọng miễn phí

Máy cần Python 3.9 trở lên và kết nối Internet. Từ thư mục game, chạy:

```bash
python -m pip install -r requirements-audio.txt
python generate_audio_free.py
```

Script tạo lần lượt các MP3 vào `audio/` theo `line_id`, bỏ qua file đã có để có thể chạy lại sau lỗi mạng. Có thể thêm `--overwrite` để tạo lại toàn bộ. Trong bộ hiện tại, Edge TTS được dùng để tạo ba câu thiếu `SCENE_10_L01`, `SCENE_10_L03` và `SCENE_10_L05` theo nguyên văn manifest.

Phương án này dùng gói `edge-tts` để gọi dịch vụ đọc trực tuyến của Edge, không cần API key. Đây là endpoint không chính thức dành cho công cụ này, nên có thể thay đổi hoặc giới hạn. Mỗi câu thoại được gửi tới dịch vụ để tổng hợp. Mặc định chỉ có hai giọng tiếng Việt nền (Nam Minh và Hoài Mỹ); các vai được tách thêm bằng tốc độ và cao độ, nên không tương đương 19 giọng riêng. Hãy nghe lại kết quả trước khi xuất bản.

Ánh xạ giọng và cách đọc nằm trong `voice-settings.json`. Không dùng giọng mô phỏng một người thật cụ thể.

## Tài nguyên

Ảnh trong `assets/bo-tranh/` được kết xuất từ bộ tranh PDF mới và giữ nguyên hình minh họa. Game dùng ảnh riêng theo từng tình huống: trang 02–09, 12–14 được ánh xạ vào cảnh phù hợp. Trang 10 và 11 là kết quả an toàn/rủi ro của tình huống cửa hàng quà Tết nên chỉ đổi theo lựa chọn A/B ở `SCENE_04`, tránh đưa số tiền trên tranh vào các tình huống khác. Các trang còn lại vẫn được giữ trong thư mục để dùng làm tài nguyên.

Ảnh nền mở đầu, bối cảnh gia đình và phần kết dùng các tệp trong `assets/`.

## Trợ lý Mèo Miu

Nút Mèo Miu nằm cố định ở góc dưới bên phải. Trợ lý tra cứu 1.000 tình huống trong 20 nhóm ở `chatbot-scenarios.json` và đưa hướng dẫn tiếng Việt theo nhóm sự cố bằng quy tắc chạy ngay trong trình duyệt; tin nhắn không được gửi tới dịch vụ AI và không được lưu vào bộ nhớ trình duyệt. Câu trả lời nhắc trẻ bình tĩnh, giữ bằng chứng khi an toàn, dừng chia sẻ tiền/mã bí mật và tìm người lớn đáng tin cậy. Các nhóm mới gồm thao túng tâm lý, deepfake, lừa đảo đa nền tảng, quyền riêng tư, mua bán, việc làm, gia đình, ứng phó khẩn cấp và giới hạn chatbot.

Đây là bộ hướng dẫn theo tình huống, không phải cuộc trò chuyện AI tự do hay dịch vụ khẩn cấp. Trẻ không nên nhập tên, địa chỉ, ảnh, mật khẩu, mã OTP hoặc thông tin tài khoản. Khi có nguy hiểm đang diễn ra, hãy đến cạnh người lớn an toàn và nhờ họ liên hệ dịch vụ khẩn cấp tại nơi đang sống.

## Cấu trúc chính

- `index.html`, `styles.css`, `game.js`: giao diện và luồng phim tương tác.
- `game-data.json`: thứ tự cảnh, lựa chọn và ảnh nền.
- `chatbot.js`, `chatbot-scenarios.json`: trợ lý an toàn Mèo Miu và 1.000 tình huống hỗ trợ.
- `voice-manifest.json`: lời thoại, nhân vật, mã giọng và đường dẫn MP3.
- `voice-file-list.csv`: danh sách file cần xuất.
- `voice-copy-paste-by-character.txt`: lời thoại được nhóm theo vai để sao chép.
- `audio-import-map.csv`: đối chiếu tên file trong ZIP với mã thoại trong game.
- `assets/`: minh họa từ PDF nguồn.
- `audio-production-notes.md`: hướng dẫn diễn xuất và gợi ý âm thanh nền.


