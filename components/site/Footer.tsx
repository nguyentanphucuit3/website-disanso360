import Link from "next/link";
import { Logo } from "./Logo";

export function Footer() {
  return (
    <footer className="mt-16 px-3 pb-6 sm:px-5">
      <div className="glass-blue mx-auto max-w-7xl px-6 py-8">
        <div className="relative grid gap-8 md:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <Logo uid="logo-ft" />
            <p className="mt-4 max-w-md text-sm leading-relaxed text-white/85">
              Sản phẩm dự thi Khoa học kĩ thuật: bảo tàng thực tế ảo 360° tích hợp AI hỗ trợ học sinh THCS học Lịch sử, Địa lí và
              Giáo dục địa phương tỉnh Quảng Ngãi.
            </p>
          </div>
          <div>
            <h2 className="text-base font-bold text-gold-400">Khám phá</h2>
            <ul className="mt-3 space-y-2 text-sm text-white/90">
              <li><Link href="/kham-pha" className="hover:text-gold-300">Tham quan 360°</Link></li>
              <li><Link href="/tro-ly-ai" className="hover:text-gold-300">Trợ lý Di sản AI</Link></li>
              <li><Link href="/hoc-tap" className="hover:text-gold-300">Thử thách tri thức</Link></li>
            </ul>
          </div>
          <div>
            <h2 className="text-base font-bold text-gold-400">Thông tin</h2>
            <ul className="mt-3 space-y-2 text-sm text-white/90">
              <li><Link href="/gioi-thieu" className="hover:text-gold-300">Giới thiệu & nhóm tác giả</Link></li>
              <li><Link href="/phan-hoi" className="hover:text-gold-300">Gửi phản hồi</Link></li>
              <li><Link href="/dang-nhap" className="hover:text-gold-300">Đăng nhập</Link></li>
            </ul>
          </div>
        </div>
        <p className="relative mt-8 border-t border-white/20 pt-4 text-center text-xs text-white/75">
          © {new Date().getFullYear()} EduHeritage AI 360° · Tư liệu: Tài liệu Giáo dục địa phương tỉnh Quảng Ngãi và ảnh do nhóm tác giả thực hiện.
        </p>
      </div>
    </footer>
  );
}
