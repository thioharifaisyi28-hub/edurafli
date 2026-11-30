import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default function CreateAssignmentPage() {
  redirect("/admin/assignments?create=true");
}
