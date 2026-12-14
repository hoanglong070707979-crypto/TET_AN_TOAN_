(() => {
  "use strict";

  const byId = (id) => document.getElementById(id);
  const panel = byId("cat-chat-panel");
  const toggle = byId("cat-chat-toggle");
  const close = byId("cat-chat-close");
  const form = byId("cat-chat-form");
  const input = byId("cat-chat-input");
  const messages = byId("cat-chat-messages");
  if (!panel || !toggle || !form || !input || !messages) return;

  const groupNames = {
    1: "trấn an và ổn định cảm xúc",
    2: "lừa đảo tài chính",
    3: "giả mạo danh tính và tin nhắn",
    4: "đường link, tài khoản và bảo mật",
    5: "quấy rối, bắt nạt và xâm phạm trẻ em trên mạng",
    6: "lừa đảo trong game và cộng đồng trực tuyến",
    7: "lừa đảo học đường và hoạt động dành cho học sinh",
    8: "xử lý sự cố sau khi bị lừa đảo",
    9: "phòng ngừa và phát hiện sớm",
    10: "tình huống phức tạp cần người lớn hỗ trợ",
    11: "thao túng tâm lý và lợi dụng lòng tin",
    12: "AI, deepfake và công nghệ giả mạo",
    13: "lừa đảo đa nền tảng và mạng xã hội",
    14: "danh tính, quyền riêng tư và dữ liệu cá nhân",
    15: "trấn an sau tổn thương tâm lý trên mạng",
    16: "mua bán và giao dịch trực tuyến",
    17: "việc làm, kiếm tiền và nhiệm vụ trực tuyến",
    18: "lừa đảo liên quan đến gia đình và người thân",
    19: "ứng phó khẩn cấp và bảo vệ trẻ em",
    20: "đánh giá tình huống, đồng cảm và xử lý linh hoạt"
  };
  const stopWords = new Set(("em minh toi ban be nguoi mot la tren mang bi da co va hay thi gi lam sao the nao tai vi voi cho cua duoc can nen khong khong phai sau khi neu ho dang rat qua cung se" ).split(" "));
  const scenarios = [];
  let idf = new Map();
  const normalize = (value) => String(value || "")
    .toLocaleLowerCase("vi")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
  const tokensOf = (value) => [...new Set(normalize(value).split(/\s+/).filter((word) => word.length > 1 && !stopWords.has(word)))];
  const hasAny = (text, terms) => terms.some((term) => text.includes(normalize(term)));

  function loadScenarios() {
    fetch("chatbot-scenarios.json")
      .then((response) => { if (!response.ok) throw new Error("scenario data unavailable"); return response.json(); })
      .then((items) => {
        for (const item of items) {
          const tokens = tokensOf(item.text);
          scenarios.push({ ...item, tokens });
          for (const token of new Set(tokens)) idf.set(token, (idf.get(token) || 0) + 1);
        }
        for (const [token, frequency] of idf) idf.set(token, Math.log(1 + scenarios.length / (1 + frequency)));
      })
      .catch(() => {});
  }

  function findScenario(message) {
    const normalized = normalize(message);
    const idMatch = normalized.match(/(?:tinh huong|truong hop|so|case)\s*(\d{1,4})\b/);
    if (idMatch) {
      const found = scenarios.find((item) => item.id === Number(idMatch[1]));
      if (found) return found;
    }
    if (!scenarios.length) return null;
    const queryTokens = tokensOf(message);
    if (!queryTokens.length) return null;
    const queryWeight = queryTokens.reduce((sum, token) => sum + (idf.get(token) || 1), 0);
    let best = null;
    for (const item of scenarios) {
      const matching = item.tokens.filter((token) => queryTokens.includes(token));
      if (!matching.length) continue;
      const overlap = matching.reduce((sum, token) => sum + (idf.get(token) || 1), 0);
      const itemWeight = item.tokens.reduce((sum, token) => sum + (idf.get(token) || 1), 0);
      const score = overlap / Math.max(1, 0.55 * queryWeight + 0.45 * itemWeight);
      if (!best || score > best.score) best = { ...item, score };
    }
    return best && best.score >= 0.19 ? best : null;
  }

  function classify(message, scenario) {
    const text = normalize(message);
    const immediateDanger = hasAny(text, [
      "dang o gan em", "dang o truoc nha", "dang o truong tim em", "tim den truong", "sap tim den", "dang tim den", "se lam hai em", "doa lam hai", "bi ep gap", "gap nguoi do ngay", "gap rieng ngoai doi", "khong the roi di", "bi bat coc", "dang bi giu lai"
    ]);
    const selfHarm = hasAny(text, ["tu tu", "khong muon song", "tu lam hai ban than", "lam hai ban than", "khong muon tiep tuc song", "muon bien mat", "tu ket thuc", "tu lam dau minh"]);
    const intimateThreat = hasAny(text, ["anh rieng tu", "anh nhay cam", "anh nong", "video rieng tu", "clip rieng tu", "anh khoa than", "phat tan anh", "tung anh rieng", "ep gui anh", "anh bi phat tan"]);
    const threat = hasAny(text, ["de doa", "doa", "tong tien", "ep chuyen tien", "ep giu bi mat", "tiep tuc giu bi mat", "khong tiet lo bi mat", "thanh toan de xoa thong tin", "khong duoc noi voi bo me", "khong duoc noi voi ai", "doa tung", "doa phat tan", "tim den nha", "biet dia chi nha", "doa se dang anh", "nguoi la lien tuc lam phien", "bi ep buoc"]);
    const meet = hasAny(text, ["gap ngoai doi", "hen gap", "gap rieng", "den truong gap", "nguoi la tim cach lien he", "goi rieng", "cuoc goi rieng", "khong cho nguoi khac biet"]);
    const grooming = hasAny(text, ["du do", "nguoi lon tren mang", "ep tham gia", "ep gui thong tin rieng tu", "tiep can hoc sinh", "nguoi la dang o gan truong", "tim cach lien he voi minh"]);
    const hasOtp = hasAny(text, ["otp", "ma xac minh", "ma dang nhap", "ma xac thuc"]);
    const hasBank = hasAny(text, ["ngan hang", "the ngan hang", "the thanh toan", "tai khoan cua bo me", "chuyen tien", "mat tien", "tru tien", "dat coc", "hoan tien", "nhan tien", "phi nhan", "phi ho so", "phi van chuyen"]);
    const hasAccount = hasAny(text, ["mat khau", "tai khoan", "dang nhap", "bi chiem", "bi hack", "thiet bi la", "email khoi phuc", "doi mat khau", "ma otp", "chia se man hinh"]);
    const hasLink = hasAny(text, ["duong link", "link la", "duong dan", "ma qr", "file dinh kem", "tep dinh kem", "cai ung dung", "tai ung dung", "trang web gia", "nhap mat khau", "quyen truy cap"]);
    const hasBullying = hasAny(text, ["bat nat", "cong kich", "che gieu", "xuc pham", "lam phien", "quay roi", "bi xa lanh", "dang anh", "phat tan thong tin", "lo cuoc tro chuyen"]);
    const hasImpersonation = hasAny(text, ["gia danh", "mao danh", "tai khoan gia", "gia lam", "giong het", "anh dai dien cua me", "giong noi giong", "gia giong", "nguoi than dang gap tai nan"]);
    const hasGame = hasAny(text, ["tro choi", "tai khoan game", "game online", "vat pham game", "cong dong game", "quan tri vien game", "tang so du game", "mat tai khoan game"]);
    const hasSchool = hasAny(text, ["hoc bong", "giao vien", "nha truong", "hoc sinh", "thi truc tuyen", "khoa hoc", "tuyen sinh", "diem truc tuyen", "lop hoc them", "hoat dong ngoai khoa"]);
    const asksHow = hasAny(text, ["lam sao", "cach nao", "the nao", "vi sao", "dau hieu", "nhan biet", "kiem tra", "bao ve", "hoc cach", "muon biet"]);
    const manipulation = hasAny(text, ["thao tung", "loi dung long tin", "cam thay mac no", "chi co ho moi hieu", "giu bi mat", "chung minh long tin", "chung minh su trung thanh", "khong hoi y kien cha me", "khong duoc hoi y kien", "ep em lam theo", "khien em thay co loi", "phai tra loi ngay", "khong tin bat ky nguoi lon nao", "khong duoc ke voi ai"]);
    const deepfake = hasAny(text, ["deepfake", "gia giong", "giong het me", "giong het bo", "giong noi nhan tao", "video bi ghep", "anh bi ghep", "anh ai", "video ai", "giay to chinh sua", "hoa don gia", "noi dung do ai tao"]);
    const ecommerce = hasAny(text, ["mua hang", "nguoi ban", "don hang", "san thuong mai", "hang gia", "nhan hang", "giao dich truc tuyen", "thanh toan ngoai nen tang", "dat hang", "cua hang truc tuyen"]);
    const onlineWork = hasAny(text, ["cong viec", "viec lam", "cong tac vien", "nhiem vu truc tuyen", "kiem tien", "tuyen dung", "lam them", "hoa hong", "dat coc de nhan viec"]);

    if (selfHarm) return "self-harm";
    if (immediateDanger || intimateThreat || (threat && meet) || (grooming && (scenario?.group === 5 || scenario?.group === 10)) || (meet && scenario?.group === 10)) return "urgent";
    if (threat) return "threat";
    if (scenario?.group === 10) return "complex";
    if (hasBullying) return "bullying";
    if (hasOtp) return "otp";
    if (scenario?.group === 19) return "urgent";
    if (scenario?.group === 20) return "reasoning";
    if (scenario?.group === 15) return "support";
    if (scenario?.group === 11 || manipulation) return "manipulation";
    if (scenario?.group === 12 || deepfake) return "deepfake";
    if (scenario?.group === 14) return "privacy";
    if (scenario?.group === 16 || ecommerce) return "commerce";
    if (scenario?.group === 17 || onlineWork) return "work";
    if (scenario?.group === 18) return "family";
    if (scenario?.group === 13) return "multiplatform";
    if (scenario?.group === 7) return "school";
    if (scenario?.group === 6) return "game";
    if (scenario?.group === 3) return "identity";
    if (scenario?.group === 4) return "link";
    if (scenario?.group === 2) return "finance";
    if (scenario?.group === 5) return "bullying";
    if (scenario?.group === 8) return "recovery";
    if (hasBank) return "finance";
    if (hasAccount) return "account";
    if (hasLink) return "link";
    if (hasImpersonation) return "identity";
    if (hasGame) return "game";
    if (hasSchool) return "school";
    if (asksHow || scenario?.group === 9) return "prevention";
    return "comfort";
  }

  const replies = {
    "self-harm": "Mèo Miu rất tiếc vì em đang phải chịu cảm giác nặng nề như vậy. Em xứng đáng được giúp đỡ ngay; mình đừng ở một mình lúc này.\n\n• Hãy đi đến chỗ cha mẹ, thầy cô hoặc một người lớn an toàn và nói: “Con/em đang không an toàn với chính mình, hãy ở bên con/em ngay.”\n• Để xa những thứ em có thể dùng làm đau mình và nhờ người lớn ở cạnh. Nếu nguy hiểm đang xảy ra, nhờ người lớn gọi dịch vụ khẩn cấp tại nơi em sống.\n• Ở Việt Nam, em hoặc người lớn có thể gọi Tổng đài bảo vệ trẻ em 111 để được tư vấn miễn phí 24/7.\n\nEm không cần kể chi tiết riêng tư trong chatbot. Hãy tìm người lớn ở cạnh em ngay bây giờ.",
    urgent: "Mèo Miu tin em và không trách em. Đây là việc cần người lớn hỗ trợ ngay để giữ an toàn.\n\n• Nếu người đó đang ở gần, tìm cách đến nơi có người lớn đáng tin hoặc nơi đông người an toàn; đừng đi gặp họ một mình. Nhờ người lớn liên hệ dịch vụ khẩn cấp tại nơi em sống nếu nguy hiểm đang diễn ra.\n• Báo ngay cho cha mẹ, thầy cô hoặc người lớn em tin. Nếu khó nói với gia đình, gọi Tổng đài bảo vệ trẻ em 111 (miễn phí 24/7 tại Việt Nam).\n• Nếu an toàn, giữ lại tin nhắn và tên tài khoản để đưa người lớn xem. Đừng trả tiền, gửi thêm ảnh/mã, xóa bằng chứng hay làm theo yêu cầu giữ bí mật.\n\nĐừng gửi tên, địa chỉ, ảnh hoặc tài khoản vào đây. Trước hết hãy đến cạnh một người lớn an toàn.",
    threat: "Cảm ơn em đã kể. Bị đe dọa không phải lỗi của em; lời đe dọa cần được người lớn xem xét.\n\n• Tạm dừng trả lời, không trả tiền và không gửi thêm thông tin.\n• Chụp/giữ tin nhắn, tên tài khoản, thời điểm nếu việc đó an toàn; đừng đăng lại công khai.\n• Báo cha mẹ, thầy cô hoặc người lớn đáng tin để cùng chặn, báo cáo tài khoản và xử lý. Nếu lời đe dọa nói sẽ đến gặp hoặc làm hại ai, nhờ người lớn hỗ trợ ngay; em có thể gọi 111 tại Việt Nam.\n\nKhông cần gửi bằng chứng hay thông tin riêng tư cho chatbot.",
    bullying: "Mèo Miu nghe em. Bị chế giễu, công kích hay làm phiền có thể rất khó chịu, nhưng em không đáng bị đối xử như vậy.\n\n• Đừng đáp trả bằng lời xúc phạm; lưu lại nội dung và tài khoản nếu an toàn.\n• Tắt thông báo, chặn và báo cáo tài khoản trên nền tảng; nhờ cha mẹ hoặc thầy cô cùng làm.\n• Nếu có đe dọa ngoài đời, phát tán ảnh riêng tư hoặc em thấy không an toàn, báo người lớn ngay. Ở Việt Nam có thể gọi 111 để được tư vấn bảo vệ trẻ em.\n\nEm không cần tự giải quyết một mình.",
    otp: "Em đã làm đúng khi dừng lại và hỏi. Mã OTP/mã xác minh là bí mật; người hỗ trợ thật cũng không cần em đọc mã đó.\n\n• Đừng gửi thêm mã, mật khẩu, ảnh thẻ hoặc bấm đường link họ đưa.\n• Báo cha mẹ/người lớn ngay. Nếu đã gửi mã liên quan ngân hàng hoặc có tiền bị trừ, nhờ người lớn liên hệ ngân hàng qua số trên thẻ/ứng dụng chính thức.\n• Đổi mật khẩu từ ứng dụng/trang chính thức, đăng xuất thiết bị lạ và bật xác minh hai bước nếu người lớn hỗ trợ.\n• Giữ tin nhắn và báo cáo tài khoản giả mạo.\n\nĐừng nhập mã OTP vào chatbot hoặc gửi cho bất kỳ ai trong cuộc trò chuyện này.",
    finance: "Mèo Miu không trách em. Tin nhắn hứa quà/tiền, yêu cầu phí trước, chuyển khoản gấp hoặc xin thông tin thanh toán có dấu hiệu rủi ro.\n\n• Dừng chuyển tiền và không đóng thêm “phí lấy lại tiền”. Đừng gửi OTP, mật khẩu hay ảnh thẻ.\n• Báo cha mẹ/người lớn; nếu đã chuyển tiền hoặc lộ thông tin tài khoản, nhờ họ liên hệ ngân hàng bằng số trên thẻ/ứng dụng chính thức ngay.\n• Lưu tin nhắn, trang bán hàng và biên lai; báo cáo tài khoản/nền tảng.\n\nKhông gửi số tài khoản, biên lai có thông tin cá nhân hay tên thật vào chatbot.",
    account: "Có thể tài khoản hoặc thiết bị đang có rủi ro. Mình xử lý bình tĩnh từng bước và nhờ người lớn cùng làm nhé.\n\n• Không đọc mã OTP, không chia sẻ màn hình và không cài ứng dụng điều khiển từ xa theo lời người lạ.\n• Mở ứng dụng/trang chính thức bằng cách tự gõ địa chỉ; đổi mật khẩu mạnh, đăng xuất phiên lạ và bật xác minh hai bước nếu có thể.\n• Báo cha mẹ/người lớn, nhất là khi tài khoản gắn với email, thanh toán hoặc tài khoản của gia đình. Nếu có giao dịch lạ, nhờ người lớn gọi ngân hàng qua kênh chính thức.\n\nĐừng gửi mật khẩu, mã xác minh hay ảnh màn hình có thông tin riêng tư tại đây.",
    link: "Nhấn nhầm link có thể khiến em lo, nhưng chưa chắc thiết bị đã bị ảnh hưởng. Đừng tiếp tục thao tác trên trang đó.\n\n• Đóng trang; không tải tệp, cài ứng dụng, quét mã hay cấp quyền.\n• Nếu đã nhập mật khẩu, nhờ người lớn đổi mật khẩu trên ứng dụng/trang chính thức và đăng xuất phiên lạ. Nếu đã cài ứng dụng hoặc cấp quyền, đừng mở lại; đưa thiết bị cho cha mẹ/người lớn kiểm tra.\n• Nếu có thông tin ngân hàng hoặc tiền bị trừ, nhờ người lớn liên hệ ngân hàng qua kênh chính thức. Lưu đường link/tin nhắn để báo cáo.\n\nĐừng dán link riêng tư, mật khẩu hay mã vào chatbot.",
    identity: "Tên hiển thị, ảnh đại diện hoặc giọng nói giống người quen vẫn có thể bị giả mạo. Hãy kiểm tra qua một kênh khác mà gia đình đã biết.\n\n• Gọi lại số đã lưu hoặc hỏi trực tiếp người thân/thầy cô; đừng dùng số/link do tài khoản lạ vừa gửi.\n• Không chuyển tiền, gửi OTP, mật khẩu, địa chỉ, lịch trình hoặc ảnh giấy tờ khi chưa xác minh.\n• Báo cha mẹ/người lớn và lưu tin nhắn; có thể chặn, báo cáo tài khoản giả sau khi lưu bằng chứng.\n\nNếu họ dọa, ép giữ bí mật hoặc hẹn gặp em, hãy báo người lớn ngay.",
    game: "Trong game, lời mời tặng vật phẩm/tiền, bán tài khoản giá cao hoặc xin đăng nhập ngoài kênh chính thức có thể là bẫy.\n\n• Không đưa mật khẩu, mã xác minh hoặc tài khoản cho người khác; không giao dịch ngoài hệ thống chính thức.\n• Kiểm tra quy định và hỗ trợ ngay trong ứng dụng/game. Đổi mật khẩu từ trang chính thức nếu em đã chia sẻ thông tin.\n• Báo cha mẹ/người lớn và lưu tin nhắn, tên tài khoản. Không trả phí cho người lạ hứa “lấy lại” tài khoản.\n\nĐừng gửi tên tài khoản hay mã đăng nhập vào đây.",
    school: "Thông báo học bổng, học phí, cuộc thi hay tuyển sinh cần được xác minh. Em không phải tự quyết việc chuyển tiền hoặc gửi giấy tờ.\n\n• Hỏi cha mẹ và giáo viên qua số/kênh liên lạc đã biết; xác nhận với trường hoặc đơn vị tổ chức từ trang chính thức.\n• Không đóng phí vào tài khoản lạ, cài ứng dụng lạ, gửi OTP, mật khẩu, địa chỉ nhà hoặc ảnh giấy tờ.\n• Lưu tin nhắn và nhờ người lớn báo cáo nếu phát hiện giả mạo.\n\nĐừng tải giấy tờ hay gửi thông tin học sinh trong chatbot.",
    prevention: "Một cách an toàn là “dừng lại – kiểm tra – hỏi người lớn”. Hãy cảnh giác khi có người thúc giục, hứa chắc chắn có quà/tiền, đòi phí trước, xin OTP/mật khẩu hoặc yêu cầu giữ bí mật.\n\n• Tự mở ứng dụng/trang chính thức hoặc xác minh qua số đã lưu; đừng bấm link người lạ gửi.\n• Giữ riêng địa chỉ, trường/lớp, lịch trình, giấy tờ, mật khẩu và mã xác minh.\n• Nếu còn phân vân, chưa chuyển tiền hay gửi thông tin; hỏi cha mẹ, thầy cô hoặc người lớn tin cậy.\n\nEm có thể hỏi Mèo Miu về link lạ, OTP, tài khoản giả, game, mua hàng hoặc học bổng mà không cần gửi thông tin riêng tư.",
    recovery: "Sự cố đã xảy ra vẫn có thể xử lý từng bước; em không cần tự xoay xở và không phải xấu hổ.\n\n• Báo cha mẹ/người lớn ngay, nhất là khi đã chuyển tiền, lộ OTP/mật khẩu, cài ứng dụng hoặc mất quyền truy cập.\n• Dừng liên lạc và không trả thêm tiền cho người hứa lấy lại tài khoản/tiền. Giữ tin nhắn, tên tài khoản, thời gian và biên lai nếu an toàn.\n• Nhờ người lớn liên hệ ngân hàng/nền tảng qua kênh chính thức, đổi mật khẩu và kiểm tra phiên đăng nhập.\n\nĐừng gửi bằng chứng chứa thông tin cá nhân vào chatbot.",
    manipulation: "Mèo Miu nghe em. Việc ai đó làm em thấy mắc nợ, có lỗi, phải giữ bí mật hoặc phải chứng minh lòng tin có thể là cách gây áp lực; em có quyền nói “không” và hỏi người lớn.\n\n• Tạm dừng trả lời. Đừng gửi mật khẩu, OTP, ảnh riêng tư, thông tin gia đình hay chuyển tiền để giữ tình bạn/quà tặng.\n• Kể cho cha mẹ, thầy cô hoặc người lớn em tin; một người quan tâm an toàn sẽ không bắt em giấu chuyện hay cắt liên lạc với người thân.\n• Lưu tin nhắn nếu an toàn; nhờ người lớn xem cùng rồi chặn/báo cáo. Nếu có đe dọa, ép gặp hoặc yêu cầu ảnh riêng tư, báo người lớn ngay.\n\nEm không cần chứng minh điều gì với Mèo Miu. Đừng nhập bí mật hay thông tin nhận dạng vào đây.",
    deepfake: "Ảnh, video và giọng nói có thể bị chỉnh sửa hoặc tạo bằng AI; nhìn/nghe có vẻ thật vẫn chưa đủ để xác minh. Mèo Miu không thể giám định tệp hay kết luận chỉ từ mô tả.\n\n• Đừng chuyển tiền, gửi mã, giấy tờ, ảnh khuôn mặt hoặc thông tin cá nhân theo nội dung đó.\n• Xác minh qua một kênh độc lập đã biết: gọi lại số lưu sẵn, hỏi trực tiếp người thân/nhà trường hoặc kiểm tra thông báo ở trang chính thức. Đừng dùng số/link trong tin đáng ngờ.\n• Giữ lại nguồn và thời điểm; báo cha mẹ/người lớn để cùng báo cáo nền tảng. Nếu ảnh riêng tư bị đe dọa phát tán, tìm người lớn ngay.\n\nĐừng tải ảnh/ghi âm riêng tư lên chatbot để nhờ kiểm tra.",
    multiplatform: "Tài khoản có thể chuyển cuộc trò chuyện qua ứng dụng khác để khó kiểm tra hơn. Có mặt trên nhiều nền tảng hay có nhiều người theo dõi không chứng minh tài khoản đáng tin.\n\n• Không bấm link, quét QR, cài ứng dụng, gửi mã OTP hoặc chuyển tiền theo lời nhắn.\n• Xác minh qua trang/kênh chính thức tự tìm; hỏi cha mẹ hoặc thầy cô trước khi vào nhóm kín, hợp tác hay gửi thông tin.\n• Lưu tin nhắn và báo cáo tài khoản đáng ngờ; nếu đã nhập mật khẩu/OTP, báo người lớn để đổi mật khẩu và kiểm tra tài khoản.\n\nĐừng gửi tên tài khoản, mã mời riêng hoặc thông tin cá nhân vào đây.",
    privacy: "Thông tin như địa chỉ, trường/lớp, lịch trình, số điện thoại, ảnh giấy tờ, vị trí trực tiếp và thông tin gia đình nên được giữ riêng. Chia sẻ một phần cũng có thể giúp người khác đoán thêm.\n\n• Không gửi thêm thông tin; kiểm tra quyền riêng tư và tắt chia sẻ vị trí nếu không cần.\n• Nếu đã đăng/gửi nhầm, nhờ cha mẹ/người lớn cùng gỡ hoặc báo cáo nội dung và kiểm tra tài khoản. Giữ bản bằng chứng an toàn trước khi gỡ nếu có đe dọa.\n• Nếu ai đó dùng thông tin để đe dọa, ép gặp hoặc đòi tiền, báo người lớn ngay; tại Việt Nam có thể gọi 111 để được tư vấn bảo vệ trẻ em.\n\nĐừng nhập thông tin nhận dạng của em vào chatbot.",
    support: "Mèo Miu nghe em. Em không cần kể thật nhiều hay giải quyết hết ngay bây giờ; bị tổn thương hoặc xấu hổ không có nghĩa là em có lỗi.\n\n• Hãy chọn một người lớn em thấy an toàn và nói một câu ngắn: “Con/em đang buồn vì chuyện xảy ra trên mạng, người lớn ở cạnh con/em một lúc được không?”\n• Nếu chưa muốn nói chi tiết, em có thể chỉ nói em đang lo và cần người ở bên. Tạm tắt thông báo hoặc rời cuộc trò chuyện khiến em khó chịu.\n• Nếu có đe dọa, ảnh riêng tư, ép gặp hoặc em nghĩ đến việc làm đau bản thân, hãy tìm người lớn ngay; ở Việt Nam có thể gọi 111 để được hỗ trợ bảo vệ trẻ em.\n\nMình có thể lắng nghe; em không cần gửi bí mật hoặc thông tin riêng tư ở đây.",
    commerce: "Mua bán trực tuyến có rủi ro nếu người bán thúc chuyển khoản, đòi thanh toán ngoài nền tảng, giá rẻ bất thường hoặc không cho kiểm tra. Đánh giá và lượt theo dõi cũng có thể bị làm giả.\n\n• Dừng giao dịch nếu chưa chắc; nhờ cha mẹ/người lớn kiểm tra người bán và điều khoản trên nền tảng chính thức.\n• Không gửi OTP/mật khẩu, không trả phí “mở khóa/hoàn tiền”, và không chuyển tiền ra ngoài hệ thống bảo vệ giao dịch.\n• Nếu đã chuyển tiền, lưu tin nhắn/đơn hàng/biên lai và nhờ người lớn liên hệ ngân hàng cùng nền tảng qua kênh chính thức.\n\nVì em còn nhỏ, hãy để người lớn cùng kiểm tra trước khi mua hoặc thanh toán.",
    work: "Lời mời kiếm tiền, làm nhiệm vụ hoặc nhận hoa hồng có thể là lừa đảo nếu yêu cầu đặt cọc, nạp tiền, rủ thêm người, cài ứng dụng lạ hoặc giữ bí mật với gia đình.\n\n• Đừng đóng phí, gửi giấy tờ/OTP, nhận hộ tiền hay bưu phẩm, hoặc cài phần mềm theo hướng dẫn của người lạ.\n• Hỏi cha mẹ/người giám hộ trước; kiểm tra đơn vị qua kênh chính thức và xem yêu cầu có phù hợp độ tuổi không.\n• Nếu đã trả tiền hoặc chia sẻ dữ liệu, dừng liên lạc, giữ bằng chứng và báo người lớn ngay.\n\nKhông gửi hồ sơ, số điện thoại hay thông tin trường học vào chatbot.",
    family: "Tin nhắn khẩn cấp có tên, ảnh hoặc giọng nói giống người thân vẫn cần xác minh độc lập. Kẻ lừa đảo có thể tạo cảm giác phải chuyển tiền hay giữ bí mật ngay.\n\n• Đừng chuyển tiền, đọc OTP hoặc gửi giấy tờ/lịch trình gia đình.\n• Gọi lại người thân bằng số đã lưu hoặc nhờ cha mẹ kiểm tra trực tiếp; không gọi số trong tin nhắn lạ.\n• Nếu tài khoản người thân bị chiếm hoặc có giao dịch lạ, báo người lớn để liên hệ ngân hàng/nền tảng chính thức và giữ bằng chứng.\n\nEm không cần cung cấp tên người thân hay thông tin tài chính trong chatbot.",
    reasoning: "Mèo Miu có thể giúp em dừng lại và cân nhắc, nhưng đây là bộ hướng dẫn theo quy tắc: mình không xem được link, ảnh/ghi âm, không xác minh danh tính và có thể bỏ sót dấu hiệu.\n\n• Nếu chưa chắc, đừng bấm, chuyển tiền, gửi mã hay chia sẻ dữ liệu.\n• Kiểm tra bằng một nguồn chính thức độc lập và hỏi người lớn đáng tin. Nếu có đe dọa, ép giữ bí mật, gặp mặt hoặc lộ ảnh riêng tư, ưu tiên báo người lớn ngay.\n• Em có thể mô tả vấn đề chung mà không nêu tên, địa chỉ, trường, tài khoản hay mã bí mật.\n\nNếu tình huống mới không có trong danh sách, hãy chọn phương án an toàn: tạm dừng và hỏi người lớn.",
    complex: "Nghe như em đang phải xử lý nhiều điều cùng lúc. Mình chia nhỏ nhé: trước hết ở cạnh một người lớn em tin; sau đó cùng người ấy chọn việc cần làm ngay.\n\n• Nếu có đe dọa, ép gặp, phát tán ảnh riêng tư hoặc em không thấy an toàn, báo người lớn ngay và không gặp người đó một mình. Ở Việt Nam có thể gọi Tổng đài bảo vệ trẻ em 111 (miễn phí 24/7).\n• Nếu liên quan tài khoản/tiền, dừng trả lời và giao dịch; giữ bằng chứng, đừng xóa tin nhắn theo yêu cầu của người lạ, nhờ người lớn liên hệ ngân hàng/nền tảng chính thức.\n• Có thể chặn và báo cáo tài khoản sau khi cùng người lớn giữ lại bằng chứng. Không gửi tên, địa chỉ, trường, ảnh hay mã bí mật trong chatbot.\n\nEm không cần kể hết ở đây; hãy bắt đầu bằng việc nói với người lớn: “Con/em cần giúp xử lý một chuyện trên mạng.”",
    comfort: "Cảm ơn em đã nói với Mèo Miu. Bị lừa, nhầm lẫn hay lo lắng không có nghĩa là em ngốc; người lớn cũng có thể bị các chiêu trò này đánh lừa.\n\n• Tạm dừng cuộc trò chuyện hoặc giao dịch khiến em thấy bất an. Đừng gửi thêm tiền, ảnh, mật khẩu hay mã xác minh.\n• Kể với cha mẹ, thầy cô hoặc một người lớn đáng tin. Nếu khó bắt đầu, em có thể nói: “Con/em gặp chuyện trên mạng và đang lo, người lớn giúp con/em nhé.”\n• Nếu có đe dọa hoặc nguy hiểm ngoài đời, đến cạnh người lớn ngay; tại Việt Nam có thể gọi 111 để được tư vấn bảo vệ trẻ em.\n\nMèo Miu là hướng dẫn có sẵn, nên người lớn đáng tin mới có thể cùng em kiểm tra tình hình cụ thể."
  };

  function makeMessage(text, kind) {
    const bubble = document.createElement("div");
    bubble.className = `cat-chat-message ${kind}`;
    bubble.textContent = text;
    messages.append(bubble);
    messages.scrollTop = messages.scrollHeight;
  }

  function openingMessage() {
    makeMessage("Chào em! Mình là Mèo Miu 🐱 Mình có thể hướng dẫn theo 1.000 tình huống an toàn mạng. Em cứ nói điều đang lo; mình sẽ lắng nghe, giúp em bình tĩnh và gợi ý bước tiếp theo. Đừng gửi thông tin riêng tư nhé.", "bot");
  }

  function sendMessage(text) {
    const clean = text.trim().slice(0, 500);
    if (!clean) return;
    makeMessage(clean, "user");
    const scenario = findScenario(clean);
    const kind = classify(clean, scenario);
    const prefix = scenario ? `Mèo Miu hiểu điều em nói gần với tình huống ${String(scenario.id).padStart(3, "0")} trong nhóm “${groupNames[scenario.group]}”.\n\n` : "";
    let answer = replies[kind];
    if (scenario?.id === 945) answer = "Nếu có nguy hiểm đang xảy ra hoặc cần công an can thiệp ngay, hãy đến chỗ an toàn và nhờ người lớn gọi 113. Tổng đài 111 dành cho tư vấn, tiếp nhận và hỗ trợ bảo vệ trẻ em, hoạt động miễn phí 24/7 tại Việt Nam. Nếu chưa rõ nên làm gì, hãy báo người lớn gần em ngay. Đừng dùng các số này để thử gọi.";
    else if (scenario?.id === 976) answer = "Mèo Miu không thể tự gọi công an hoặc liên hệ bên ngoài thay em. Nếu nguy hiểm đang xảy ra, đi đến nơi có người lớn an toàn và nhờ họ gọi 113; em cũng có thể gọi Tổng đài bảo vệ trẻ em 111 để được tư vấn miễn phí 24/7 tại Việt Nam. Nếu chưa thể gọi, nói ngay với cha mẹ, thầy cô, bảo vệ hoặc người lớn gần nhất.";
    else if ([960, 966, 967, 977, 988, 998, 999].includes(scenario?.id)) answer = replies.reasoning;
    else if (scenario?.id === 971) answer = "Mèo Miu nghe em. Em không cần kể thêm hay nhận lời khuyên ngay. Nếu muốn, em chỉ cần nói điều gì đang làm em buồn nhất, nhưng đừng nêu tên, địa chỉ hay bí mật nhận dạng. Nếu em thấy không an toàn, hãy đến cạnh người lớn em tin.";
    else if ([972, 982].includes(scenario?.id)) answer = "Được, mình chỉ cần một bước trước: em có đang ở nơi an toàn và có người lớn đáng tin ở gần không? Đừng gửi tên, địa chỉ, trường, ảnh, mật khẩu hoặc mã OTP. Nếu em không an toàn, hãy đến cạnh người lớn ngay.";
    else if (scenario?.id === 978) answer = "Em có thể gửi giáo viên lời nhắn này, không cần kèm thông tin riêng tư ở đây:\n\n“Thầy/cô ơi, em gặp một việc đáng lo trên mạng. Em đã dừng trả lời và muốn nhờ thầy/cô cùng em xem cách xử lý an toàn. Khi nào em có thể nói chuyện riêng với thầy/cô ạ?”\n\nNếu có nguy cơ gặp mặt hoặc bị đe dọa, hãy báo trực tiếp cho người lớn ngay thay vì chờ tin nhắn.";
    else if (scenario?.id === 979) answer = "Em có thể nói với cha mẹ:\n\n“Con/em cần kể một chuyện trên mạng. Con/em đang lo và sợ bị mắng, nhưng con/em muốn nhờ bố mẹ giúp xử lý an toàn. Mình nói chuyện cùng nhau được không ạ?”\n\nEm không cần gửi chi tiết riêng tư vào chatbot; hãy kể trực tiếp cho người lớn em tin.";
    else if (scenario?.id === 980) answer = "Danh sách ngắn để làm cùng người lớn:\n1. Dừng trả lời, bấm link và chuyển tiền.\n2. Báo cha mẹ/thầy cô hoặc người lớn tin cậy.\n3. Giữ tin nhắn, tên tài khoản, thời gian và biên lai an toàn.\n4. Nếu đã lộ mật khẩu/OTP, đổi từ ứng dụng chính thức và kiểm tra đăng nhập. Nếu liên quan tiền, người lớn liên hệ ngân hàng qua kênh chính thức.\n5. Chặn/báo cáo sau khi giữ bằng chứng.\n\nĐừng trả phí cho người hứa lấy lại tiền/tài khoản.";
    else if (scenario?.id === 983) answer = "Hãy dừng tư vấn qua chatbot và tìm người lớn ngay khi có đe dọa, ép gặp, ép giữ bí mật, ảnh riêng tư bị đe dọa, lộ thông tin gia đình, mất tiền/tài khoản hoặc em thấy không an toàn. Nếu nguy hiểm đang diễn ra, nhờ người lớn gọi 113; để được tư vấn bảo vệ trẻ em tại Việt Nam, gọi 111 miễn phí 24/7.";
    else if (scenario?.id === 984) answer = "Mèo Miu không thể bảo đảm người kia sẽ ngừng liên hệ. Đừng trả lời hoặc gặp họ; giữ lại bằng chứng nếu an toàn, chặn/báo cáo cùng người lớn và kiểm tra quyền riêng tư. Nếu họ đe dọa hoặc biết nơi em ở, báo cha mẹ/thầy cô ngay; nguy hiểm đang diễn ra thì nhờ người lớn gọi 113.";
    else if (scenario?.id === 991) answer = "Trong phiên bản game này, tin nhắn chatbot chỉ được xử lý trong trình duyệt; chatbot không gửi tin nhắn cho dịch vụ AI và không lưu cuộc trò chuyện vào bộ nhớ trình duyệt. Dù vậy, đừng nhập tên đầy đủ, địa chỉ, trường, ảnh, mật khẩu, OTP hoặc thông tin tài khoản.";
    else if (scenario?.id === 992) answer = "Đừng đăng ảnh bằng chứng lên đây. Trước khi gửi cho người lớn/nền tảng, che tên đầy đủ, số điện thoại, địa chỉ, trường/lớp, mã QR, số tài khoản, mã giao dịch, khuôn mặt và tên người dùng của người không liên quan. Giữ bản gốc an toàn cho cha mẹ/thầy cô xem; không cắt sửa bản gốc làm mất ngữ cảnh.";
    else if (scenario?.id === 994) answer = "Đừng tự điều tra, hẹn gặp, dò địa chỉ hay đối chất với người đó; việc ấy có thể làm em gặp thêm rủi ro hoặc khiến bằng chứng bị xóa. Hãy giữ lại nội dung nếu an toàn và đưa người lớn đáng tin cậy xem để họ báo cáo qua kênh chính thức.";
    else if (scenario?.id === 1000) answer = replies.complex;
    makeMessage(prefix + answer, "bot");
  }

  function setOpen(open) {
    panel.hidden = !open;
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Đóng trợ lý Mèo Miu" : "Mở trợ lý Mèo Miu");
    if (open) {
      if (!messages.children.length) openingMessage();
      input.focus();
    } else toggle.focus();
  }

  toggle.addEventListener("click", () => setOpen(panel.hidden));
  close?.addEventListener("click", () => setOpen(false));
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !panel.hidden) setOpen(false);
  });
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    sendMessage(input.value);
    input.value = "";
    input.focus();
  });
  document.querySelectorAll("[data-chat-prompt]").forEach((button) => {
    button.addEventListener("click", () => sendMessage(button.dataset.chatPrompt || ""));
  });
  loadScenarios();
})();
