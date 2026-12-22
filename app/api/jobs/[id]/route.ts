import { NextResponse } from "next/server";
import { auth } from "@/lib/neon/auth";
import { sql } from "@/lib/neon/db";

export async function GET(_request: Request, context: RouteContext<"/api/jobs/[id]">) {
  const { data: session } = await auth.getSession();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await context.params;
  const jobs = await sql`select * from jobs where id = ${id} and user_id = ${session.user.id} limit 1`;
  const job = jobs[0];
  if (!job) return NextResponse.json({ error: "Job evaluation not found" }, { status: 404 });
  const evaluations = await sql`select * from evaluations where job_id = ${id} and user_id = ${session.user.id} order by created_at desc`;
  return NextResponse.json({ job, evaluations });
}

export async function DELETE(_request: Request, context: RouteContext<"/api/jobs/[id]">) {
  const { data: session } = await auth.getSession();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await context.params;
  const deleted = await sql`delete from jobs where id = ${id} and user_id = ${session.user.id} returning id`;
  if (!deleted[0]) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ success: true, id: deleted[0].id });
}
