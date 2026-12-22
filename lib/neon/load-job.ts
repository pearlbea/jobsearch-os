import { notFound } from "next/navigation";
import { sql } from "@/lib/neon/db";
import type { Job } from "@/types/database";

export async function loadJob(userId: string, jobId: string): Promise<Job | null> {
  const rows = await sql`select * from jobs where id = ${jobId} and user_id = ${userId} limit 1`;
  return (rows[0] as Job | undefined) ?? null;
}

export function unwrapJob(job: Job | null): Job {
  if (!job) notFound();
  return job;
}
