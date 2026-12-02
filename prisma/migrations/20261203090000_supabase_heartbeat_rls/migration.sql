-- CreateTable
CREATE TABLE "Heartbeat" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Heartbeat_pkey" PRIMARY KEY ("id")
);

-- Supabase mở sẵn một API dữ liệu công khai (PostgREST) cho schema "public".
-- Bật RLS mà không tạo chính sách nào: API đó không đọc/ghi được bảng nào (kể cả mật khẩu đã băm).
-- Web vẫn chạy bình thường vì Prisma kết nối bằng chủ sở hữu các bảng, không bị RLS chặn.
-- Khi thêm bảng mới ở migration sau, nhớ bật RLS cho bảng đó.
DO $$
DECLARE
  r record;
BEGIN
  FOR r IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', r.tablename);
  END LOOP;
END $$;
