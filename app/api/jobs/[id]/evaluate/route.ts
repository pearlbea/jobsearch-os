import { type NextRequest, NextResponse } from "next/server";
import { NoOutputGeneratedError } from "ai";
import { auth } from "@/lib/neon/auth";
import { sql } from "@/lib/neon/db";
import {
  MAX_EVALUATIONS_PER_USER,
  cleanJobDescription,
  runEvaluation,
} from "@/lib/evaluation-engine";

// Raised by the evaluations_enforce_limit trigger.
const EVALUATION_LIMIT_SQLSTATE = "EVLIM";

function limitReachedResponse() {
  return NextResponse.json(
    {
      error: `You've reached the limit of ${MAX_EVALUATIONS_PER_USER} evaluations for this demo.`,
    },
    { status: 403 },
  );
}

export async function POST(
  req: NextRequest,
  props: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await props.params;

    const { data: session, error: authError } = await auth.getSession();
    const user = session?.user;
    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // 1. Fetch the job scoped to this user (also gives us raw_description)
    const jobs = await sql`select * from jobs where id = ${id} and user_id = ${user.id} limit 1`;
    const job = jobs[0] as import("@/types/database").Job | undefined;

    if (!job) {
      return NextResponse.json({ error: "Job not found" }, { status: 404 });
    }

    // Jobs created on the tracker may not have posting text yet.
    if (!job.raw_description?.trim()) {
      return NextResponse.json(
        { error: "Add a job description before evaluating this job." },
        { status: 400 },
      );
    }

    // 2. Fetch compact profile fields only. The row only exists once the user
    // has saved a profile, so a missing one just means no profile resume.
    const profiles = await sql`select full_name, resume from profiles where id = ${user.id} limit 1`;
    const profile = profiles[0] as { full_name: string | null; resume: string | null } | undefined;

    // A resume tailored to this job wins over the profile's default one.
    const resumeUsed = job.tailored_resume?.trim()
      ? job.tailored_resume
      : profile?.resume;

    if (!resumeUsed?.trim()) {
      return NextResponse.json(
        {
          error:
            "Add a resume, either to your profile or tailored to this job, before evaluating.",
        },
        { status: 400 },
      );
    }

    // 3. Check the per-user evaluation cap before spending any tokens. This is
    // only a fast path: two concurrent requests can both pass it. The real
    // enforcement is the evaluations_enforce_limit trigger (see
    // neon/schema.sql), which refuses the insert in step 6.
    const counts = await sql`select count(*)::int as count from evaluations where user_id = ${user.id}`;
    if ((counts[0]?.count ?? 0) >= MAX_EVALUATIONS_PER_USER) {
      return limitReachedResponse();
    }

    // 4. Fetch story metadata only (omit full story_text to save input tokens)
    const stories = await sql`select title, company, competencies from stories where user_id = ${user.id}`;

    // 5. Re-run against the job's stored posting text and the current profile
    const cleanedDescription = cleanJobDescription(job.raw_description);

    if (!cleanedDescription.trim()) {
      return NextResponse.json(
        {
          error:
            "This job's posting text is empty after removing boilerplate and can't be re-evaluated.",
        },
        { status: 400 },
      );
    }

    const {
      evalResult,
      fullEvaluationSummary,
      droppedTalkingPoints,
    } = await runEvaluation({
      profile: { full_name: profile?.full_name ?? null, resume: resumeUsed },
      stories: stories as unknown as Parameters<typeof runEvaluation>[0]["stories"],
      cleanedDescription,
    });

    if (droppedTalkingPoints.length > 0) {
      console.warn(
        `Dropped ${droppedTalkingPoints.length} talking point(s) with unsupported numbers:`,
        droppedTalkingPoints.map((d) => d.reason),
      );
    }

    // 6. Save the new evaluation row
    let savedEvaluation: Record<string, unknown>;
    try {
      const inserted = await sql`insert into evaluations (job_id, user_id, match_score, evaluation_summary, resume_snapshot)
        values (${job.id}, ${user.id}, ${evalResult.score}, ${JSON.stringify(fullEvaluationSummary)}::jsonb, ${resumeUsed}) returning *`;
      savedEvaluation = inserted[0] as Record<string, unknown>;
    } catch (evalInsertError) {
      if ((evalInsertError as { code?: string })?.code === EVALUATION_LIMIT_SQLSTATE) return limitReachedResponse();
      throw evalInsertError;
    }

    // The limit trigger's error: another request got the last slot while
    // this one was evaluating.

    // 7. Refresh the job's denormalized snapshot from the evaluations table's
    // own latest row (by created_at) rather than this request's own result.
    // Two re-evaluations of the same job can race, and their `jobs` updates
    // can land in either order — reading "latest" back out here means
    // whichever update runs last still writes a snapshot consistent with the
    // newest evaluation row, instead of last-write-wins on stale data.
    const latestEvaluations = await sql`select match_score, evaluation_summary from evaluations where job_id = ${job.id} order by created_at desc limit 1`;
    const latestEvaluation = latestEvaluations[0];
    const updatedJobs = await sql`update jobs set match_score = ${latestEvaluation.match_score},
      evaluation_summary = ${JSON.stringify(latestEvaluation.evaluation_summary)}::jsonb, updated_at = now()
      where id = ${job.id} and user_id = ${user.id} returning *`;
    const updatedJob = updatedJobs[0];

    return NextResponse.json({
      success: true,
      job: updatedJob,
      evaluation: savedEvaluation,
    });
  } catch (error) {
    console.error("Re-evaluation Error:", error);
    if (NoOutputGeneratedError.isInstance(error)) {
      return NextResponse.json(
        { error: "The AI evaluator returned an unexpected response. Please try again." },
        { status: 502 },
      );
    }
    return NextResponse.json({ error: "Evaluation failed" }, { status: 500 });
  }
}
