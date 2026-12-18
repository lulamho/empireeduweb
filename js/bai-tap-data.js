/* Bài tập: exam-style questions per chuyên đề (keys match TV_CARDS: 01–05).
   Each question:
     type     chip above the card (dạng bài)
     ask      instruction, shown small and uppercase
     passage  optional text to read first (lines kept)
     prompt   the sentence / question in large type
     options  four answers, A–D
     answer   index of the right option (0–3)
     why      explanation shown after answering and on the back of the review card
     tag      short label in "Câu cần ôn lại"
     front    text on the front of the review card
   Questions in 01 (first four) follow the Figma sample (282:7943…10378); the rest come from
   the Bài tập bank on vietnamese.ltdgnl.io.vn, with type / ask / why / tag written for this site. */
window.TV_EXERCISES = {
  '01': [
    {
      type: 'Lỗi diễn đạt', ask: 'Câu sau mắc lỗi gì?',
      prompt: 'Tôi nhìn thấy anh ấy trên đường đến thư viện.',
      options: ['Lỗi logic.', 'Lỗi mơ hồ câu.', 'Lỗi sai trật tự từ', 'Lỗi sai ngữ pháp.'], answer: 1,
      why: 'Cụm “trên đường đến thư viện” có thể chỉ tôi hoặc anh ấy. Câu chưa cho biết rõ ai đang đến thư viện.',
      tag: 'Mơ hồ câu', front: 'Câu sau mắc lỗi gì? “Tôi nhìn thấy anh ấy trên đường đến thư viện.”'
    },
    {
      type: 'Trật tự từ', ask: 'Sắp xếp các từ thành câu hoàn chỉnh.',
      prompt: 'em / ở thư viện / mỗi sáng / đọc sách',
      options: ['Em mỗi sáng đọc ở thư viện sách.', 'Đọc em sách mỗi sáng ở thư viện.', 'Mỗi sáng, em đọc sách ở thư viện.', 'Mỗi sáng, sách đọc em ở thư viện.'], answer: 2,
      why: '“Mỗi sáng” chỉ thời gian, “em” là chủ ngữ, còn “đọc sách ở thư viện” là vị ngữ.',
      tag: 'Trật tự từ', front: 'Sắp xếp thành câu: em / ở thư viện / mỗi sáng / đọc sách'
    },
    {
      type: 'Quan hệ từ', ask: 'Điền cặp quan hệ từ thích hợp.',
      prompt: '… trời mưa to … chúng em vẫn đến lớp.',
      options: ['Tuy … nhưng …', 'Vì … nên …', 'Nếu … thì …', 'Càng … càng …'], answer: 0,
      why: '“Tuy … nhưng …” diễn tả sự tương phản giữa trời mưa to và việc chúng em vẫn đến lớp.',
      tag: 'Quan hệ từ', front: 'Điền quan hệ từ: … trời mưa to … chúng em vẫn đến lớp.'
    },
    {
      type: 'Thành phần câu', ask: 'Xác định chủ ngữ trong câu sau.',
      prompt: 'Ngoài sân, những chú chim sẻ đang nhặt thóc.',
      options: ['Ngoài sân', 'Đang nhặt thóc', 'Thóc', 'Những chú chim sẻ'], answer: 3,
      why: 'Hỏi “Con gì đang nhặt thóc?” để tìm chủ ngữ. “Ngoài sân” chỉ nơi diễn ra hoạt động.',
      tag: 'Chủ ngữ', front: 'Tìm chủ ngữ: Ngoài sân, những chú chim sẻ đang nhặt thóc.'
    },
    {
      type: 'Lỗi diễn đạt', ask: 'Chọn câu đúng.',
      prompt: 'Câu nào dưới đây là câu đúng?',
      options: [
        'Những cải cách giáo dục gần đây nhằm nâng cao chất lượng đào tạo nguồn nhân lực.',
        'Chúng ta cần phát huy vai trò tiên phong dẫn đầu của thế hệ trẻ.',
        'Anh ấy là người rất thẳng thắn trung thực trong công việc.',
        'Các biện pháp phòng ngừa đã phát huy tác dụng hiệu quả tích cực.'
      ], answer: 0,
      why: 'Câu A đúng ngữ pháp và dùng từ chuẩn. Câu B lặp nghĩa (“tiên phong” – “dẫn đầu”), câu C thiếu dấu phẩy giữa “thẳng thắn, trung thực”, câu D thừa từ (“tác dụng hiệu quả tích cực”).',
      tag: 'Câu đúng', front: 'Câu nào là câu đúng? (cải cách giáo dục · tiên phong · thẳng thắn · phòng ngừa)'
    },
    {
      type: 'Lỗi dùng từ', ask: 'Tìm câu mắc lỗi dùng từ.',
      prompt: 'Câu nào dưới đây mắc lỗi dùng từ?',
      options: [
        'Chị viết thêm mấy chữ màu trắng vào bảng đen làm cho nó nổi bật thêm.',
        'Nhưng Kiều thà chết chứ không chịu để danh dự của mình bị chà đạp.',
        'Tác giả Nguyễn Dữ đã để lại cho người đọc biết bao lòng mến phục, đồng thời ông cũng đã phản ánh sự không cân bằng của chế độ phong kiến đối với phụ nữ.',
        'Thanh niên vừa là lực lượng xung kích, luôn đi đầu trong mọi lĩnh vực, vừa là người kế thừa những tinh hoa truyền thống, vừa là lực lượng nòng cốt của dân tộc.'
      ], answer: 2,
      why: 'Câu C dùng từ chưa chuẩn: “để lại cho người đọc… lòng mến phục” không hợp nghĩa, và “sự không cân bằng” nên thay bằng “sự bất công”.',
      tag: 'Lỗi dùng từ', front: 'Câu nào mắc lỗi dùng từ? (bảng đen · Kiều · Nguyễn Dữ · thanh niên)'
    },
    {
      type: 'Câu ghép', ask: 'Xác định quan hệ giữa hai vế câu.',
      prompt: '“Chẳng những nó không đến họp, mà còn không tham gia đóng góp vào công quỹ.”',
      options: ['Quan hệ tương phản – đối lập', 'Quan hệ nguyên nhân – kết quả', 'Quan hệ tăng tiến', 'Quan hệ điều kiện – kết quả'], answer: 2,
      why: 'Cặp quan hệ từ “chẳng những… mà còn…” biểu thị quan hệ tăng tiến: vế sau nêu ý ở mức cao hơn vế trước.',
      tag: 'Quan hệ tăng tiến', front: 'Quan hệ giữa hai vế: “Chẳng những nó không đến họp, mà còn không tham gia đóng góp vào công quỹ.”'
    }
  ],
  '02': [
    {
      type: 'Biện pháp tu từ', ask: 'Đọc đoạn thơ và trả lời.',
      passage: 'Xuân đương tới, nghĩa là xuân đương qua,\nXuân còn non, nghĩa là xuân sẽ già,\nMà xuân hết, nghĩa là tôi cũng mất.\nLòng tôi rộng, nhưng lượng trời cứ chật,\nKhông cho dài thời trẻ của nhân gian.',
      prompt: 'Biện pháp tu từ nào được sử dụng nổi bật nhất trong đoạn thơ trên?',
      options: ['Hoán dụ, nghịch ngữ.', 'Nói quá, ẩn dụ, phép điệp', 'Nghịch ngữ, phép điệp', 'Ẩn dụ, nói quá, phép điệp.'], answer: 2,
      why: 'Các cặp đối lập “tới – qua”, “non – già”, “rộng – chật” tạo nghịch ngữ; từ “xuân” và cấu trúc “nghĩa là” được lặp lại là phép điệp.',
      tag: 'Nghịch ngữ, phép điệp', front: 'Biện pháp tu từ nổi bật: “Xuân đương tới, nghĩa là xuân đương qua…”'
    },
    {
      type: 'Phong cách ngôn ngữ', ask: 'Câu nói sau thuộc kiểu ngôn ngữ nào?',
      prompt: '“Con lạy quý toà… Quý toà bắt tội con cũng được, phạt tù con cũng được.”',
      options: ['Ngôn ngữ thân mật', 'Ngôn ngữ phổ thông', 'Ngôn ngữ trang trọng', 'Ngôn ngữ nghệ thuật'], answer: 2,
      why: 'Cách xưng hô “con – quý toà” và lời lẽ cung kính cho thấy ngôn ngữ trang trọng, dùng khi nói với người có vị thế.',
      tag: 'Ngôn ngữ trang trọng', front: 'Kiểu ngôn ngữ: “Con lạy quý toà… Quý toà bắt tội con cũng được…”'
    }
  ],
  '03': [
    {
      type: 'Đọc hiểu', ask: 'Đọc đoạn trích và trả lời.',
      passage: 'Muốn ăn cơm phải tìm giống gieo mạ\nMuốn ăn cá phải tát suối, tát ao\nMuốn biết vì sao có đất đỏ, đất nâu\nPhải bảo nhau ngồi nghe chuyện kể\nNgày xưa ngày ấy\nTrông trời, trời bao la rộng rãi\nTrông đất, đất vắng vẻ trống không\nĐồn rằng:\nCó một năm mưa dầm mưa dãi\nNước vượt khỏi đồi U\nNước dâng tràn đồi Bái\nNăm mươi ngày nước rút\nBảy mươi ngày nước xuôi\nMọc lên một cây xanh xanh…\n(Đẻ đất, trích từ Văn học dân gian Việt Nam – Tác phẩm dùng trong nhà trường, Nguyễn Bích Hà tuyển chọn và giới thiệu, NXB Thanh niên, Hà Nội, 2006.)',
      prompt: 'Hình ảnh “cây xanh xanh” mọc lên sau khi nước rút trong đoạn trích mang ý nghĩa gì?',
      options: [
        'Gợi sự hồi sinh của thiên nhiên sau thiên tai.',
        'Biểu tượng cho sự sống khởi nguyên của con người và vạn vật.',
        'Tái hiện cảnh vật trong truyền thuyết dân gian.',
        'Thể hiện mong muốn về cuộc sống no đủ của người xưa.'
      ], answer: 1,
      why: 'Sau trận nước lớn, “cây xanh xanh” là sự sống đầu tiên mọc lên, mở đầu cho việc sinh ra con người và muôn loài: biểu tượng của sự sống khởi nguyên.',
      tag: 'Cây xanh xanh', front: 'Ý nghĩa hình ảnh “cây xanh xanh” trong Đẻ đất'
    }
  ],
  '04': [],
  '05': []
};
