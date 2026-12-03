# EduHeritage AI 360°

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

Chỉ cần hai cửa sổ: một cửa sổ chạy `npm run db:local`, cửa sổ kia chạy `npm run dev`. Nếu mã mới có thêm migration trong `prisma/migrations`, chạy `npx prisma migrate deploy` một lần trước.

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

## 3. Đưa lên mạng (Vercel, rồi Supabase khi cần)

Chỉ cần một tài khoản Vercel. Website chạy được theo hai giai đoạn:

| Giai đoạn | Chạy được | Cần gì |
|---|---|---|
| **Bản trưng bày** (chưa gắn cơ sở dữ liệu) | Trang chủ, khám phá, tham quan 360°, Trợ lý AI, thử thách tại từng địa điểm (không lưu kết quả) | Chỉ cần deploy |
| **Bản đầy đủ** (đã gắn Supabase) | Thêm đăng nhập, nhiệm vụ, chấm bài, thống kê, phản hồi, khu quản trị | Supabase và Blob tạo ngay trong Vercel, gói miễn phí |

### Bản trưng bày

Vào <https://vercel.com/new>, *Import* kho GitHub `nguyentanphucuit3/website-disanso360` (lần đầu phải cho Vercel quyền đọc kho của tài khoản `nguyentanphucuit3`), rồi bấm *Deploy*. Không cần đặt biến nào.

Khi chưa có cơ sở dữ liệu, website đọc dữ liệu tĩnh trong `lib/static-data/snapshot.json`, gồm địa điểm, cảnh 360°, ảnh, câu trắc nghiệm và tư liệu cho Trợ lý AI. Trang đăng nhập và phản hồi hiện thông báo "bản trưng bày". Sửa nội dung trên máy (khu quản trị) xong thì xuất lại tệp này, commit và đẩy lên:

```powershell
npm run data:static
```

### Bản đầy đủ (gắn Supabase)

Bản production đầu tiên có cơ sở dữ liệu sẽ tự tạo bảng và nạp dữ liệu mẫu; các lần sau chỉ cập nhật bảng khi có migration mới.

1. **Thêm biến môi trường.** Trong dự án Vercel, mở *Settings → Environment Variables* và thêm:

   | Biến | Giá trị |
   |---|---|
   | `SESSION_SECRET` | Chuỗi ngẫu nhiên, khác với máy cá nhân (tạo bằng lệnh bên dưới) |
   | `CRON_SECRET` | Một chuỗi ngẫu nhiên khác |
   | `SEED_ADMIN_PASSWORD` | Mật khẩu cho tài khoản `admin` |
   | `SEED_TEACHER_PASSWORD` | Mật khẩu cho tài khoản giáo viên mẫu |
   | `SEED_STUDENT_PASSWORD` | Mật khẩu cho các tài khoản học sinh mẫu |
   | `NEXT_PUBLIC_SITE_URL` | `https://disanso360.io.vn` |
   | `GEMINI_API_KEY` | Tuỳ chọn, để Trợ lý AI trả lời tự nhiên hơn |

   Lệnh tạo chuỗi ngẫu nhiên (chạy hai lần, cho hai biến đầu):

   ```powershell
   node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
   ```

2. **Gắn Supabase.** *Storage → Create Database → Supabase*, chọn **vùng Singapore** và gói *Free*, rồi gắn vào dự án (cả Production, Preview, Development). Vercel tự thêm `POSTGRES_PRISMA_URL`, `POSTGRES_URL_NON_POOLING` và vài biến khác; website tự dùng hai biến này.
   Phải chọn Singapore vì máy chủ web cũng đặt ở Singapore (`"regions": ["sin1"]` trong `vercel.json`). Đặt khác vùng thì mỗi truy vấn chậm thêm hàng trăm mili giây.

3. **Gắn Vercel Blob.** *Storage → Create Database → Blob*, rồi gắn vào dự án. Vercel tự thêm `BLOB_READ_WRITE_TOKEN`; ảnh tải lên ở khu quản trị được lưu ở đây (ổ đĩa của Vercel không giữ tệp lâu dài).

4. **Deploy lại.** Vào *Deployments*, mở bản mới nhất, chọn *⋯ → Redeploy*. Trong nhật kí build có các dòng `[csdl]`: tạo bảng, rồi nạp 14 địa điểm, 24 cảnh 360°, 205 câu hỏi và 23 tài khoản mẫu. Bước này mất vài phút vì máy build ở Mỹ còn cơ sở dữ liệu ở Singapore. Trong lúc đó đừng đẩy mã mới lên.
   Sau đó đăng nhập `admin` bằng `SEED_ADMIN_PASSWORD`, đổi tên trường ở *Quản trị → Lớp học*, và đổi mật khẩu ở trang *Tài khoản của tôi* (bấm vào tên mình). Nạp xong có thể xoá ba biến `SEED_*`.

5. **Gắn tên miền.** *Settings → Domains*, thêm `disanso360.io.vn`, rồi tạo bản ghi DNS theo hướng dẫn của Vercel tại nhà cung cấp tên miền. (Bước này làm được cả ở bản trưng bày.)

Từ đó về sau, mỗi lần đẩy mã lên nhánh `main`, Vercel tự build và deploy.

### Bảo mật và gói miễn phí

- **API dữ liệu công khai của Supabase.** Supabase mở sẵn một API đọc/ghi bảng qua mạng, nhưng website này không dùng nó. Migration `20261203090000_supabase_heartbeat_rls` bật RLS cho mọi bảng nên API đó không đọc được gì (kể cả mật khẩu đã băm); website vẫn chạy bình thường. Muốn chắc hơn nữa thì tắt hẳn Data API trong phần cài đặt dự án Supabase (mở từ *Storage → Supabase → Open in Supabase*).
- **Supabase tạm dừng dự án sau 7 ngày không có hoạt động** (nghỉ hè, nghỉ Tết). Để tránh việc đó, `vercel.json` hẹn Vercel gọi `/api/cron/giu-ket-noi` mỗi ngày lúc khoảng 8 giờ sáng (gói Hobby chỉ cho chạy lịch một lần mỗi ngày). Nếu dự án vẫn bị tạm dừng, mở Supabase và bấm *Restore project*.
- **Hạn mức gói miễn phí:** Supabase cho 500 MB cơ sở dữ liệu (website hiện dùng khoảng 18 MB) và 5 GB lưu lượng mỗi tháng. Vercel Blob cho 1 GB lưu trữ và 10 GB lưu lượng.

### Khi deploy lỗi

| Thông báo trong nhật kí build | Cách xử lí |
|---|---|
| `Thiếu SESSION_SECRET` | Thêm biến này (bước 1), chuỗi dài ít nhất 16 kí tự |
| `Cơ sở dữ liệu còn trống … thiếu SEED_…` | Thêm ba biến `SEED_*` rồi Redeploy |
| `prepared statement "s0" already exists`, hoặc không kết nối được | Chuỗi Supabase tự sinh không hợp với Prisma. Trong Supabase bấm *Connect → ORMs → Prisma*, chép hai dòng `DATABASE_URL` và `DIRECT_URL` vào *Environment Variables* của Vercel (hai biến này được ưu tiên), rồi Redeploy |

### Khi đổi cấu trúc dữ liệu

Sửa `prisma/schema.prisma`, rồi tạo migration (lệnh này cũng áp dụng luôn vào cơ sở dữ liệu trên máy và bật RLS cho bảng mới):

```powershell
npm run db:migration -- ten_thay_doi
```

Commit cả thư mục `prisma/migrations` rồi đẩy lên `main`. Khi build, bản production tự chạy `prisma migrate deploy` trên Supabase.

---

## 4. Lệnh hữu ích

| Lệnh | Việc làm |
|---|---|
| `npm run dev` | Chạy website ở chế độ phát triển |
| `npm run db:local` | Chạy cơ sở dữ liệu cục bộ |
| `npm run db:seed` | Nạp lại dữ liệu mẫu (chạy nhiều lần không bị trùng) |
| `npm run db:migration -- ten` | Tạo migration sau khi sửa `prisma/schema.prisma` |
| `npm run data:static` | Xuất dữ liệu tĩnh cho bản trưng bày (chưa gắn cơ sở dữ liệu) |
| `npm run db:studio` | Xem và sửa dữ liệu trực tiếp trong trình duyệt |
| `npm run media` | Xử lí lại ảnh gốc trong `tu-lieu/` thành ảnh web trong `public/media/` |
| `npm run giong-doc` | Tạo file MP3 thuyết minh tiếng Việt cho đoạn mới hoặc vừa sửa (xem bên dưới) |
| `npm run build` | Kiểm tra bản dựng như khi đưa lên Vercel |

### Giọng đọc thuyết minh

Lời thuyết minh địa điểm, giới thiệu hiện vật và lời của bạn Na được đọc sẵn thành file MP3 (`public/media/giong-doc/`) bằng [Piper](https://github.com/rhasspy/piper), phần mềm đọc mã nguồn mở chạy trên máy, miễn phí. Nhờ vậy máy nào cũng nghe được giọng tiếng Việt, kể cả Chrome trên Windows (vốn không có giọng tiếng Việt).

- Sau khi sửa nội dung trong khu quản trị: chạy `npm run data:static`, rồi `npm run giong-doc`. Lệnh chỉ đọc những đoạn mới hoặc đã sửa và xoá file không còn dùng.
- Lần đầu trên máy mới cần cài Piper vào thư mục `.piper/`; cách cài ghi ở đầu tệp `scripts/tao-giong-doc.ts`.
- Đoạn chưa có file MP3 (như câu trả lời của Trợ lý AI) thì dùng giọng tiếng Việt của trình duyệt (Edge, điện thoại). Máy không có giọng tiếng Việt thì web nhắc mở bằng Edge, không đọc bằng giọng nước ngoài.
- Đọc sai một từ: thêm quy tắc vào hàm `docChoMay` trong `scripts/tao-giong-doc.ts`, xem thử bằng `npm run giong-doc -- --thu "câu cần thử"`, rồi chạy `npm run giong-doc -- --lam-lai`.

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
lib/static-data/     Dữ liệu tĩnh cho bản trưng bày (npm run data:static)
prisma/              Cấu trúc dữ liệu, dữ liệu mẫu (câu hỏi, tri thức trích từ sách GDĐP)
public/media/        Ảnh 360° và ảnh tư liệu đã tối ưu cho web
tu-lieu/             Tư liệu gốc của nhóm (không đưa lên git)
```
