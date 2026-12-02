# DI SẢN SỐ 360°

Bảo tàng thực tế ảo 360° tích hợp AI giúp học sinh THCS Quảng Ngãi (lớp 6–9) học Lịch sử, Địa lí và Giáo dục địa phương qua di sản quê hương. Sản phẩm dự thi Khoa học kĩ thuật.

- **Học sinh:** tham quan 360° có điểm tương tác và thuyết minh giọng nói, hỏi Trợ lý AI, làm nhiệm vụ (kiểm tra đầu vào → tham quan → kiểm tra sau), luyện thử thách theo mức độ (Cơ bản < 50%, Củng cố 50–79%, Nâng cao ≥ 80%), xem kết quả và làm khảo sát.
- **Giáo viên:** giao nhiệm vụ, chấm tự luận có gợi ý của AI, thống kê theo lớp (điểm trước/sau, thời gian, địa điểm đã xem, số lần hỏi AI, khảo sát), xuất Excel, quản lí ngân hàng câu hỏi.
- **Quản trị:** tài khoản (nhập từ Excel), trường và lớp, địa điểm, ảnh 360° và điểm tương tác, ảnh tư liệu, tri thức cho AI, phản hồi, nhật kí và sao lưu.

Công nghệ: Next.js 16 (App Router), PostgreSQL + Prisma, Photo Sphere Viewer, Recharts. Trợ lý AI chạy miễn phí bằng bộ tra cứu tích hợp; có thể bật thêm Gemini gói miễn phí.

---

## 1. Chạy trên máy Windows

### Cần cài sẵn

- [Node.js](https://nodejs.org) bản 20 trở lên (khuyên dùng bản LTS mới nhất).
- Không cần cài PostgreSQL: dự án dùng cơ sở dữ liệu cục bộ của Prisma (`npm run db:local`).

### Lần đầu tiên

Mở PowerShell tại thư mục dự án rồi chạy lần lượt:

```powershell
npm install
```

```powershell
Copy-Item .env.example .env
```

Mở tệp `.env`, đổi `SESSION_SECRET` thành một chuỗi ngẫu nhiên dài. Có thể tạo bằng lệnh:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Mở **cửa sổ PowerShell thứ nhất** để chạy cơ sở dữ liệu (để nguyên cửa sổ này):

```powershell
npm run db:local
```

Ở **cửa sổ PowerShell thứ hai**, tạo bảng và nạp dữ liệu mẫu (14 địa điểm, 205 câu hỏi, tri thức AI, tài khoản mẫu):

```powershell
npx prisma migrate deploy
```

```powershell
npm run db:seed
```

Chạy website:

```powershell
npm run dev
```

Mở trình duyệt tại <http://localhost:3000>.

### Những lần sau

Chỉ cần hai cửa sổ: một cửa sổ chạy `npm run db:local`, cửa sổ kia chạy `npm run dev`.

### Tài khoản mẫu

| Vai trò | Tên đăng nhập | Mật khẩu mặc định |
|---|---|---|
| Quản trị | `admin` | `QuanTri@360` |
| Giáo viên (phụ trách 6A, 7A, 8A, 9A) | `giaovien` | `GiaoVien@360` |
| Học sinh lớp 8A (có sẵn một nhiệm vụ mẫu) | `hocsinh` | `HocSinh@360` |
| Học sinh các lớp | `hs6a01` … `hs6a05`, `hs7a01` … `hs9a05` | `HocSinh@360` |

Có thể đổi mật khẩu mặc định trước khi nạp dữ liệu bằng biến môi trường `SEED_ADMIN_PASSWORD`, `SEED_TEACHER_PASSWORD`, `SEED_STUDENT_PASSWORD`. Sau khi đăng nhập, mỗi người tự đổi mật khẩu ở trang cá nhân; quản trị viên có thể đặt lại mật khẩu cho bất kì ai.

> Trước khi đưa lên mạng, **bắt buộc** đổi mật khẩu các tài khoản mẫu (hoặc nạp dữ liệu với các biến `SEED_*` ở trên).

---

## 2. Hướng dẫn dùng nhanh

### Quản trị viên (`/quan-tri`)

1. **Trường & lớp:** đặt tên trường, tạo lớp theo năm học, phân công giáo viên.
2. **Tài khoản:** bấm *Tải tệp mẫu*, điền danh sách học sinh (chỉ cột *Họ và tên* là bắt buộc), rồi *Nhập tài khoản*. Tải danh sách tài khoản mới (.csv) để phát cho học sinh. Mật khẩu chỉ hiện một lần. Nhập lại cùng tệp sẽ không tạo trùng.
3. **Địa điểm & ảnh 360°:** *Thêm địa điểm* → điền thông tin → sau khi lưu, tải ảnh 360° cho từng cảnh, thêm ảnh tư liệu.
4. **Điểm tương tác:** ở mỗi cảnh, bấm nút vàng *Điểm tương tác*, xoay ảnh tới hiện vật rồi nhấp chuột để đặt điểm. Chọn *Thông tin* (bài giới thiệu, ảnh, video) hoặc *Chuyển cảnh* (mũi tên sang cảnh khác). Nút *Lấy góc nhìn hiện tại làm góc mở đầu* đặt hướng nhìn đầu tiên khi học sinh vào cảnh.
5. **Tri thức AI:** thêm đoạn kiến thức ngắn, có nguồn (sách, trang). Trợ lý AI dùng ngay, không cần khởi động lại.
6. **Nhật kí & sao lưu:** xem câu hỏi AI chưa trả lời được (để bổ sung tri thức) và tải bản sao lưu JSON.

**Ảnh 360°:** dùng ảnh toàn cảnh dạng equirectangular, tỉ lệ 2:1 (chế độ Photo Sphere/Panorama 360 trên điện thoại, hoặc máy ảnh 360). Ảnh panorama chưa đủ 360° vẫn dùng được: nhập đúng *góc ngang* thực của ảnh (ví dụ 180) để ảnh không bị méo. Ảnh lớn được tự động thu nhỏ còn rộng 6144 px.

### Giáo viên (`/giao-vien`)

1. **Nhiệm vụ → Giao nhiệm vụ mới:** chọn lớp, địa điểm, câu hỏi đầu vào và câu hỏi sau (nút *Tự chọn nhanh 5 + 5 câu*), hạn nộp.
2. **Chấm bài:** chấm câu tự luận; bấm *Dùng gợi ý AI* để điền nhanh điểm và nhận xét rồi chỉnh lại.
3. **Thống kê lớp:** so sánh điểm trước/sau, mức độ, khảo sát; *Xuất Excel* để đưa vào báo cáo.

### Học sinh (`/hoc-tap`)

Làm nhiệm vụ theo 4 bước, luyện *Thử thách* theo địa điểm, xem *Kết quả* và làm *Khảo sát* sau trải nghiệm.

---

## 3. Đưa lên mạng (Vercel + Neon + Vercel Blob)

Cả ba đều có gói miễn phí đủ dùng cho một trường.

1. **Đưa mã nguồn lên GitHub** (kho riêng tư). Thư mục `tu-lieu/` và `public/uploads/` đã được loại khỏi git.
2. **Tạo cơ sở dữ liệu Neon** tại <https://neon.tech> (chọn vùng Singapore cho nhanh). Lấy hai chuỗi kết nối:
   - *Pooled connection* → `DATABASE_URL`
   - *Direct connection* → `DIRECT_URL`
3. **Tạo dự án Vercel** từ kho GitHub. Trong *Settings → Environment Variables*, thêm:
   - `DATABASE_URL`, `DIRECT_URL` (từ Neon)
   - `SESSION_SECRET` (chuỗi ngẫu nhiên dài, khác với máy cá nhân)
   - `NEXT_PUBLIC_SITE_URL` = `https://disanso360.io.vn`
   - Tuỳ chọn: `GEMINI_API_KEY` để Trợ lý AI trả lời tự nhiên hơn
4. **Bật Vercel Blob** (*Storage → Create → Blob*, gắn vào dự án). Vercel tự thêm `BLOB_READ_WRITE_TOKEN`; khi có biến này, ảnh tải lên ở khu quản trị được lưu trên Blob thay vì ổ đĩa (ổ đĩa của Vercel không giữ tệp lâu dài).
5. **Tạo bảng và nạp dữ liệu vào Neon** từ máy cá nhân: tạm đặt `DATABASE_URL` và `DIRECT_URL` trong `.env` thành chuỗi của Neon, đặt mật khẩu mới cho tài khoản mẫu, rồi chạy:

   ```powershell
   npx prisma migrate deploy
   ```

   ```powershell
   $env:SEED_ADMIN_PASSWORD = "mat-khau-moi"; $env:SEED_TEACHER_PASSWORD = "mat-khau-moi"; $env:SEED_STUDENT_PASSWORD = "mat-khau-moi"; npm run db:seed
   ```

   Xong thì trả `.env` về chuỗi cục bộ.
6. **Deploy** trên Vercel, rồi gắn tên miền `disanso360.io.vn` ở *Settings → Domains* (thêm bản ghi DNS theo hướng dẫn của Vercel tại nhà cung cấp tên miền).

Khi thay đổi cấu trúc dữ liệu sau này: chạy `npm run db:migrate` trên máy, đẩy thư mục `prisma/migrations` lên git, rồi chạy `npx prisma migrate deploy` với chuỗi kết nối Neon.

---

## 4. Lệnh hữu ích

| Lệnh | Việc làm |
|---|---|
| `npm run dev` | Chạy website ở chế độ phát triển |
| `npm run db:local` | Chạy cơ sở dữ liệu cục bộ |
| `npm run db:seed` | Nạp lại dữ liệu mẫu (chạy nhiều lần không bị trùng) |
| `npm run db:studio` | Xem và sửa dữ liệu trực tiếp trong trình duyệt |
| `npm run media` | Xử lí lại ảnh gốc trong `tu-lieu/` thành ảnh web trong `public/media/` |
| `npm run build` | Kiểm tra bản dựng như khi đưa lên Vercel |

## 5. Sự cố thường gặp

- **`EPERM: operation not permitted, rename ... query_engine-windows.dll.node`** khi `npm install` hoặc `prisma generate`: website đang chạy giữ tệp này. Tắt `npm run dev` (Ctrl + C) rồi chạy lại lệnh.
- **Trang báo lỗi kết nối cơ sở dữ liệu:** cửa sổ `npm run db:local` chưa chạy hoặc đã bị tắt.
- **`Thiếu SESSION_SECRET trong .env`:** chưa tạo tệp `.env` hoặc chuỗi quá ngắn (cần ít nhất 16 kí tự).
- **Cổng 3000 đang bận:** Next.js tự chuyển sang cổng khác; xem địa chỉ in ra trong cửa sổ `npm run dev`.

## 6. Cấu trúc thư mục

```
app/(site)/          Các trang: khám phá, học tập, giáo viên, quản trị, trợ lý AI
app/actions/         Xử lí biểu mẫu phía máy chủ (đăng nhập, nhiệm vụ, chấm bài, quản trị)
app/api/             Trợ lý AI, ghi nhận hoạt động, tải ảnh, xuất Excel, sao lưu
components/          Giao diện: trình xem 360°, biểu đồ, biểu mẫu
lib/                 Xác thực, AI tra cứu, xếp mức học tập, thống kê
prisma/              Cấu trúc dữ liệu, dữ liệu mẫu (câu hỏi, tri thức trích từ sách GDĐP)
public/media/        Ảnh 360° và ảnh tư liệu đã tối ưu cho web
tu-lieu/             Tư liệu gốc của nhóm (không đưa lên git)
```
