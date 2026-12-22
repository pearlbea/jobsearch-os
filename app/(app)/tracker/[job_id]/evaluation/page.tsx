import JobEvaluationPanel from "@/components/job-evaluation-panel";
import { requireUser } from "@/lib/neon/require-user";
import { sql } from "@/lib/neon/db";
import { loadJob, unwrapJob } from "@/lib/neon/load-job";

export default async function JobEvaluationPage(
  props: PageProps<"/tracker/[job_id]/evaluation">,
) {
  const { job_id } = await props.params;
  const { user } = await requireUser();
  const [jobResult, evaluations, profiles] = await Promise.all([
    loadJob(user.id, job_id),
    sql`select * from evaluations where job_id = ${job_id} and user_id = ${user.id} order by created_at desc`,
    sql`select resume from profiles where id = ${user.id} limit 1`,
  ]);
  const job = unwrapJob(jobResult);
  const profile = profiles[0] as { resume?: string | null } | undefined;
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
      <JobEvaluationPanel
        job={job}
        userId={user.id}
        initialEvaluations={evaluations as import("@/types/database").Evaluation[]}
        hasProfileResume={!!profile?.resume?.trim()}
      />
    </>
  );
}
