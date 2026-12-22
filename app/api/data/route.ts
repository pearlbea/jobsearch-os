import { NextResponse } from "next/server";
import { auth } from "@/lib/neon/auth";
import { sql } from "@/lib/neon/db";

type Payload = { action?: string; id?: string; jobId?: string; data?: Record<string, unknown> };
const jsonError = (error: string, status = 400) => NextResponse.json({ error }, { status });

export async function POST(request: Request) {
  const { data: session } = await auth.getSession();
  const user = session?.user;
  if (!user) return jsonError("Unauthorized", 401);

  try {
    const body = (await request.json()) as Payload;
    const data = body.data ?? {};
    const userId = user.id;

    switch (body.action) {
      case "profile.save": {
        const hasFullName = Object.hasOwn(data, "full_name");
        const hasResume = Object.hasOwn(data, "resume");
        const [row] = await sql`
          insert into profiles (id, full_name, email, resume, updated_at)
          values (${userId}, ${data.full_name ?? null}, ${user.email ?? null}, ${data.resume ?? null}, now())
          on conflict (id) do update set
            full_name = case when ${hasFullName} then excluded.full_name else profiles.full_name end,
            email = excluded.email,
            resume = case when ${hasResume} then excluded.resume else profiles.resume end,
            updated_at = now()
          returning *`;
        return NextResponse.json({ data: row });
      }
      case "job.create": {
        const [row] = await sql`
          insert into jobs (user_id, role_title, company_name, job_url, raw_description)
          values (${userId}, ${data.role_title}, ${data.company_name}, ${data.job_url ?? null}, ${data.raw_description ?? null})
          returning id`;
        return NextResponse.json({ data: row });
      }
      case "job.update": {
        const [row] = await sql`
          update jobs set company_name = ${data.company_name}, role_title = ${data.role_title},
            location = ${data.location ?? null}, job_url = ${data.job_url ?? null}, raw_description = ${data.raw_description ?? null},
            status = ${data.status ?? null}, work_mode = ${data.work_mode ?? null}, application_date = ${data.application_date ?? null},
            recruiter_initiated = ${data.recruiter_initiated ?? false}, source = ${data.source ?? null},
            referral_name = ${data.referral_name ?? null}, contact_person = ${data.contact_person ?? null}, salary_range = ${data.salary_range ?? null},
            next_action = ${data.next_action ?? null}, next_action_date = ${data.next_action_date ?? null},
            closed_reason = ${data.closed_reason ?? null}, notes = ${data.notes ?? null}, updated_at = now()
          where id = ${body.id} and user_id = ${userId} returning id`;
        if (!row) return jsonError("Job not found", 404);
        return NextResponse.json({ data: row });
      }
      case "job.saveResume": {
        const [row] = await sql`update jobs set tailored_resume = ${data.tailored_resume ?? null}, updated_at = now()
          where id = ${body.id} and user_id = ${userId} returning id`;
        if (!row) return jsonError("Job not found", 404);
        return NextResponse.json({ data: row });
      }
      case "interaction.create": {
        const [job] = await sql`select id from jobs where id = ${body.jobId} and user_id = ${userId}`;
        if (!job) return jsonError("Job not found", 404);
        const [row] = await sql`insert into interactions
          (job_id, user_id, kind, occurred_at, interviewer_names, outcome, notes, story_ids)
          values (${body.jobId}, ${userId}, ${data.kind}, ${data.occurred_at ?? null}, ${data.interviewer_names ?? null},
            ${data.outcome ?? null}, ${data.notes ?? null}, ${data.story_ids ?? null}) returning *`;
        return NextResponse.json({ data: row });
      }
      case "interaction.update": {
        const [row] = await sql`update interactions set kind = ${data.kind}, occurred_at = ${data.occurred_at ?? null},
          interviewer_names = ${data.interviewer_names ?? null}, outcome = ${data.outcome ?? null}, notes = ${data.notes ?? null},
          story_ids = ${data.story_ids ?? null}, updated_at = now()
          where id = ${body.id} and user_id = ${userId} returning *`;
        if (!row) return jsonError("Interaction not found", 404);
        return NextResponse.json({ data: row });
      }
      case "interaction.delete": {
        const [row] = await sql`delete from interactions where id = ${body.id} and user_id = ${userId} returning id`;
        if (!row) return jsonError("Interaction not found", 404);
        return NextResponse.json({ data: row });
      }
      case "job.transition": {
        const from = Array.isArray(data.from) ? data.from : [];
        const [row] = await sql`update jobs set status = ${data.to}, updated_at = now()
          where id = ${body.id} and user_id = ${userId} and status = any(${from}::text[]) returning id`;
        return NextResponse.json({ data: row ?? null });
      }
      default:
        return jsonError("Unknown data operation");
    }
  } catch (error) {
    console.error("Neon data request failed", error);
    return jsonError("Database request failed", 500);
  }
}
