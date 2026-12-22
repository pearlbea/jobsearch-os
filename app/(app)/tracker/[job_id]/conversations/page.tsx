import JobInteractions from "@/components/job-interactions";
import { requireUser } from "@/lib/neon/require-user";
import { sql } from "@/lib/neon/db";
import { loadJob, unwrapJob } from "@/lib/neon/load-job";

export default async function JobConversationsPage(
  props: PageProps<"/tracker/[job_id]/conversations">,
) {
  const { job_id } = await props.params;
  const { user } = await requireUser();
  const [jobResult, interactions] = await Promise.all([
    loadJob(user.id, job_id),
    sql`select * from interactions where job_id = ${job_id} and user_id = ${user.id} order by occurred_at desc nulls first`,
  ]);
  const job = unwrapJob(jobResult);
  return (
    <>
      <div className="max-w-3xl mx-auto">
        <h1 className="text-xl font-extrabold tracking-tight text-foreground">
          {job.role_title}
          <span className="font-semibold text-muted-foreground">
            {" "}
            · {job.company_name}
          </span>
        </h1>
      </div>
      <JobInteractions
        jobId={job.id}
        jobStatus={job.status}
        initialInteractions={interactions as import("@/types/database").Interaction[]}
      />
    </>
  );
}
