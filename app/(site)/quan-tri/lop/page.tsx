import type { Metadata } from "next";
import Link from "next/link";
import { Plus, Save, School, Trash2 } from "lucide-react";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { createClass, deleteClass, saveSchool, setClassTeachers } from "@/app/actions/admin";
import { ActionForm } from "@/components/site/ActionForm";
import { ConfirmButton } from "@/components/site/ConfirmButton";

export const metadata: Metadata = { title: "Trường & lớp" };

function nextSchoolYear() {
  const d = new Date();
  const y = d.getMonth() >= 7 ? d.getFullYear() : d.getFullYear() - 1; // năm học bắt đầu tháng 8–9
  return `${y}-${y + 1}`;
}

export default async function SchoolClasses() {
  await requireRole("ADMIN");
  const [school, classes, teachers] = await Promise.all([
    db.school.findFirst({ orderBy: { createdAt: "asc" } }),
    db.class.findMany({
      orderBy: [{ schoolYear: "desc" }, { grade: "asc" }, { name: "asc" }],
      include: { _count: { select: { students: true, assignments: true } }, teachers: { include: { teacher: { select: { id: true, fullName: true } } } } },
    }),
    db.user.findMany({ where: { role: { in: ["TEACHER", "ADMIN"] }, isActive: true }, orderBy: [{ role: "asc" }, { fullName: "asc" }], select: { id: true, fullName: true, role: true } }),
  ]);
  const years = [...new Set(classes.map((c) => c.schoolYear))];

  return (
    <div className="space-y-6">
      <h1 className="section-bar text-2xl">Trường & lớp</h1>

      <div className="grid gap-6 lg:grid-cols-2">
        <ActionForm action={saveSchool} submitLabel={<><Save className="h-4 w-4" /> Lưu thông tin trường</>} className="glass space-y-3 p-5">
          <h2 className="flex items-center gap-2 text-lg font-extrabold text-brand-800">
            <School className="h-5 w-5" /> Thông tin trường
          </h2>
          <div>
            <label htmlFor="school-name" className="label">
              Tên trường
            </label>
            <input id="school-name" name="name" required minLength={3} maxLength={160} defaultValue={school?.name} className="input" />
          </div>
          <div>
            <label htmlFor="school-address" className="label">
              Địa chỉ
            </label>
            <input id="school-address" name="address" maxLength={240} defaultValue={school?.address ?? ""} className="input" />
          </div>
        </ActionForm>

        <ActionForm action={createClass} submitLabel={<><Plus className="h-4 w-4" /> Tạo lớp</>} buttonClassName="btn btn-gold" className="glass space-y-3 p-5">
          <h2 className="text-lg font-extrabold text-brand-800">Thêm lớp</h2>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="class-name" className="label">
                Tên lớp
              </label>
              <input id="class-name" name="name" required maxLength={10} placeholder="vd: 8A" className="input" />
            </div>
            <div>
              <label htmlFor="class-year" className="label">
                Năm học
              </label>
              <input id="class-year" name="schoolYear" required pattern="\d{4}-\d{4}" defaultValue={years[0] ?? nextSchoolYear()} className="input" />
            </div>
          </div>
          <p className="text-xs text-brand-900/65">Khối được lấy từ chữ số đầu của tên lớp (6–9). Học sinh được xếp lớp ở trang Tài khoản hoặc khi nhập từ Excel.</p>
        </ActionForm>
      </div>

      {years.map((y) => (
        <section key={y} aria-labelledby={`nam-${y}`} className="glass p-4 sm:p-5">
          <h2 id={`nam-${y}`} className="mb-3 text-lg font-extrabold text-brand-800">
            Năm học {y}
          </h2>
          <div className="overflow-x-auto">
            <table className="table min-w-[720px]">
              <thead>
                <tr>
                  <th scope="col">Lớp</th>
                  <th scope="col">Học sinh</th>
                  <th scope="col">Nhiệm vụ</th>
                  <th scope="col">Giáo viên phụ trách</th>
                  <th scope="col">
                    <span className="sr-only">Thao tác</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {classes
                  .filter((c) => c.schoolYear === y)
                  .map((c) => {
                    const assigned = new Set(c.teachers.map((t) => t.teacher.id));
                    return (
                      <tr key={c.id} className="align-top">
                        <th scope="row" className="font-extrabold text-brand-800">
                          {c.name}
                        </th>
                        <td>
                          <Link href={`/quan-tri/tai-khoan?lop=${c.id}`} className="font-semibold text-brand-700 hover:underline">
                            {c._count.students} học sinh
                          </Link>
                        </td>
                        <td>{c._count.assignments}</td>
                        <td>
                          <details>
                            <summary className="cursor-pointer font-semibold text-brand-900">
                              {c.teachers.length ? c.teachers.map((t) => t.teacher.fullName).join(", ") : <span className="text-brand-900/60">Chưa phân công</span>}
                            </summary>
                            <form action={setClassTeachers.bind(null, c.id)} className="mt-2 space-y-2 rounded-xl bg-white/70 p-3">
                              <fieldset>
                                <legend className="label">Chọn giáo viên phụ trách lớp {c.name}</legend>
                                <div className="grid gap-1 sm:grid-cols-2">
                                  {teachers.map((t) => (
                                    <label key={t.id} className="flex items-center gap-2 text-sm">
                                      <input type="checkbox" name="teacherIds" value={t.id} defaultChecked={assigned.has(t.id)} className="h-4 w-4 accent-brand-600" />
                                      {t.fullName}
                                      {t.role === "ADMIN" && <span className="text-xs text-brand-900/55">(quản trị)</span>}
                                    </label>
                                  ))}
                                </div>
                              </fieldset>
                              <button className="btn btn-primary btn-sm">
                                <Save className="h-4 w-4" /> Lưu phân công
                              </button>
                            </form>
                          </details>
                        </td>
                        <td className="text-right">
                          {c._count.students === 0 && c._count.assignments === 0 ? (
                            <form action={deleteClass.bind(null, c.id)}>
                              <ConfirmButton message={`Xoá lớp ${c.name} (${y})?`} className="btn btn-danger btn-sm">
                                <Trash2 className="h-4 w-4" /> Xoá
                              </ConfirmButton>
                            </form>
                          ) : (
                            <span className="text-xs text-brand-900/55">Lớp có dữ liệu</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        </section>
      ))}
      {classes.length === 0 && <p className="glass p-5 text-brand-900/70">Chưa có lớp nào.</p>}
    </div>
  );
}
