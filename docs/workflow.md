# Quy trình làm việc với Git

## Nhánh
- `main`: luôn chạy được. Mỗi lần có thay đổi trên `main`, Cloudflare tự build và đưa lên web.
- Mỗi việc một nhánh, đặt tên theo loại việc:
  - `feat/...` tính năng mới (ví dụ `feat/admin-login`)
  - `fix/...` sửa lỗi
  - `content/...` nội dung, bài viết
  - `chore/...` cấu hình, công cụ

## Commit
Tiền tố + mô tả ngắn: `feat: thêm trang đăng nhập`, `fix: sửa lỗi menu`, `docs: cập nhật ghi chú`, `chore: ...`.

## Quy trình một thay đổi
1. `git checkout main && git pull`
2. `git checkout -b feat/ten-viec`
3. Làm việc, chạy thử bằng `npm run dev`, commit.
4. `git push -u origin feat/ten-viec`, mở Pull Request trên GitHub.
5. Đợi CI (build thử) xanh, xem lại thay đổi, bấm Merge.
6. Cloudflare tự build lại `main`. Kiểm tra trang sau khi deploy.

## Bí mật
Khóa và token chỉ nằm trong `.env`, `.dev.vars` hoặc cấu hình của Cloudflare. Chỉ commit `.env.example`.
