import JobTrackerForm from "@/components/job-tracker-form";
import { requireUser } from "@/lib/neon/require-user";
import { loadJob, unwrapJob } from "@/lib/neon/load-job";

export default async function JobPage(props: PageProps<"/tracker/[job_id]">) {
  const { job_id } = await props.params;
  const { user } = await requireUser();
  const job = unwrapJob(await loadJob(user.id, job_id));
  return <JobTrackerForm job={job} />;
}
