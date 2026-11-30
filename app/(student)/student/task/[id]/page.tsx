import { redirect } from "next/navigation";

export default async function TaskDetail({
  params
}: {
  params: Promise<{ id: string }>
}) {
  const resolvedParams = await params;
  const taskId = resolvedParams.id;
  redirect(`/student/study-room?taskId=${taskId}`);
}

