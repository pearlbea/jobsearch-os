import BackToTrackerLink from "@/components/back-to-tracker-link";
import NewJobForm from "@/components/new-job-form";
import { requireUser } from "@/lib/neon/require-user";

export default async function NewJobPage() {
  await requireUser();
  return (
    <>
      <BackToTrackerLink />
      <NewJobForm />
    </>
  );
}
