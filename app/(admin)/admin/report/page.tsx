import { getGradebookData } from "./grade-calculator";
import { ReportClientContainer } from "./report-client-container";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getTeacherProfileBySession } from "@/lib/teacher-helper";

export const dynamic = "force-dynamic";

export default async function ReportPage() {
  const session = await getServerSession(authOptions);
  const teacherProfile = await getTeacherProfileBySession(session);

  const data = await getGradebookData("", "", teacherProfile);

  return (
    <ReportClientContainer
      initialSettings={data.settings}
      initialStudents={data.students}
      initialSummary={data.summary}
      initialClassesSummary={data.classesSummary}
      isTeacher={Boolean(teacherProfile)}
    />
  );
}
