import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { audit } from "@/lib/activity";
import { vnDateStamp } from "@/lib/utils";

// Bản sao lưu JSON toàn bộ dữ liệu (không gồm mật khẩu)

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") return new Response("Không có quyền", { status: 403 });

  const [schools, classes, classTeachers, users, places, scenes, hotspots, media, topics, questions, knowledge, assignments, assignmentPlaces, assignmentQuestions, submissions, answers, surveys, events, feedback] =
    await Promise.all([
      db.school.findMany(),
      db.class.findMany(),
      db.classTeacher.findMany(),
      db.user.findMany({ omit: { passwordHash: true } }),
      db.place.findMany(),
      db.scene.findMany(),
      db.hotspot.findMany(),
      db.media.findMany(),
      db.topic.findMany(),
      db.question.findMany(),
      db.knowledgeChunk.findMany(),
      db.assignment.findMany(),
      db.assignmentPlace.findMany(),
      db.assignmentQuestion.findMany(),
      db.submission.findMany(),
      db.answer.findMany(),
      db.surveyResponse.findMany(),
      db.activityEvent.findMany(),
      db.feedback.findMany(),
    ]);

  const data = {
    app: "disanso360",
    version: 1,
    exportedAt: new Date().toISOString(),
    note: "Không chứa mật khẩu. Ảnh lưu dạng đường dẫn (thư mục public/uploads hoặc Vercel Blob).",
    counts: { users: users.length, places: places.length, questions: questions.length, submissions: submissions.length, events: events.length },
    schools,
    classes,
    classTeachers,
    users,
    places,
    scenes,
    hotspots,
    media,
    topics,
    questions,
    knowledge,
    assignments,
    assignmentPlaces,
    assignmentQuestions,
    submissions,
    answers,
    surveys,
    events,
    feedback,
  };
  await audit(user.id, "sao-luu-du-lieu", undefined, data.counts);
  const date = vnDateStamp();
  return new Response(JSON.stringify(data), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="eduheritage-ai-360-sao-luu-${date}.json"`,
      "Cache-Control": "no-store",
    },
  });
}
