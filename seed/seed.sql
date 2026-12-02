-- Dữ liệu mẫu. Chạy nhiều lần vẫn an toàn (INSERT OR IGNORE).
INSERT OR IGNORE INTO posts (slug, title, description, content, status, published_at, created_at, updated_at) VALUES
('vibe-coding-la-gi',
 'Vibe coding là gì và bắt đầu từ đâu',
 'Bài mẫu: giải thích ngắn gọn về vibe coding. Hãy thay bằng nội dung của bạn.',
 'Vibe coding là cách làm phần mềm bằng cách mô tả điều bạn muốn cho AI, xem kết quả, rồi chỉnh dần cho đến khi ưng ý.

## Bắt đầu từ một việc nhỏ

Chọn một ứng dụng đủ nhỏ để xong trong một buổi, ví dụ một trang ghi chú chuyến đi.

## Vài thói quen hữu ích

- Mô tả rõ mục tiêu trước khi nhờ AI viết code.
- Chạy thử sau mỗi thay đổi nhỏ.
- Đọc code AI viết ra, đừng chỉ dán và chạy.',
 'published',
 CAST(strftime('%s','2026-11-20') AS INTEGER),
 CAST(strftime('%s','2026-11-20') AS INTEGER),
 CAST(strftime('%s','2026-11-20') AS INTEGER)),
('mot-chuyen-di-mot-ung-dung',
 'Một chuyến đi, một ứng dụng nhỏ',
 'Bài mẫu: khung bài để kể chuyến đi và ứng dụng bạn dựng từ nó.',
 '> Đây là khung bài mẫu. Thay các phần trong ngoặc vuông bằng câu chuyện của bạn.

## Chuyến đi

[Bạn đi đâu, vào dịp nào, điều gì đáng nhớ nhất?]

## Ý tưởng ứng dụng

[Chuyến đi gợi cho bạn ý tưởng nào?]

## Cách làm

[Bạn dựng nó với công cụ nào, qua những bước nào?]

## Điều rút ra

[Một hoặc hai bài học bạn muốn chia sẻ.]',
 'published',
 CAST(strftime('%s','2026-11-22') AS INTEGER),
 CAST(strftime('%s','2026-11-22') AS INTEGER),
 CAST(strftime('%s','2026-11-22') AS INTEGER));

INSERT OR IGNORE INTO tags (slug, name) VALUES
('vibe-coding', 'Vibe coding'),
('du-lich', 'Du lịch');

INSERT OR IGNORE INTO post_tags (post_id, tag_id)
SELECT p.id, t.id FROM posts p, tags t
WHERE (p.slug = 'vibe-coding-la-gi' AND t.slug = 'vibe-coding')
   OR (p.slug = 'mot-chuyen-di-mot-ung-dung' AND t.slug = 'du-lich');
