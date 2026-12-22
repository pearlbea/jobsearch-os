import Link from "next/link";
import { redirect } from "next/navigation";
import { TriangleAlert } from "lucide-react";
import { auth } from "@/lib/neon/auth";
import { sql } from "@/lib/neon/db";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/logo";
import { bandStyles, getScoreBand } from "@/lib/score-band";
import { cn } from "@/lib/utils";

const PREVIEW_BARS = [
  { label: "Technical Match", value: 60 },
  { label: "Domain Match", value: 20 },
  { label: "Leadership / Scope", value: 30 },
];
const PREVIEW_OVERALL = bandStyles[getScoreBand(37)];

export default async function Home() {
  const { data: session } = await auth.getSession();
  const loggedIn = session?.user ?? null;
  const profiles = loggedIn ? await sql`select * from profiles where id = ${loggedIn.id} limit 1` : [];
  const profile = profiles[0] ?? null;

  if (!loggedIn || !profile) {
    return (
      <div className="min-h-screen flex items-center justify-center px-6 py-12">
        <div className="max-w-[1040px] w-full">
          <Logo className="mb-10" />

          <div className="grid grid-cols-1 md:grid-cols-[1.1fr_0.9fr] gap-7 md:gap-12 items-center mb-11">
            <div>
              <h1 className="text-[26px] md:text-[34px] font-extrabold leading-[1.3] tracking-tight mb-4 text-foreground">
                Know where you stand before you apply
              </h1>
              <p className="text-base text-muted-foreground-strong leading-relaxed">
                JobFit Scorecard evaluates your resume against any job posting
                to score your fit and flag gaps. Identify high-fit roles, tailor
                your resume with confidence, and spot the keywords it&apos;s missing.
              </p>
            </div>

            <div className="rounded-2xl border border-border bg-card p-5 shadow-card-lifted -rotate-1">
              <div className="flex justify-between items-center mb-3.5">
                <div>
                  <div className="text-[13px] font-bold text-foreground">
                    Software Developer
                  </div>
                  <div className="text-xs text-muted-foreground">
                    Tulsa City-County Library
                  </div>
                </div>
                <div
                  className={cn(
                    "text-center rounded-lg border px-3 py-1.5",
                    PREVIEW_OVERALL.badgeClassName,
                  )}
                >
                  <div className="text-[15px] font-extrabold leading-none">
                    {PREVIEW_OVERALL.label}
                  </div>
                </div>
              </div>
              {PREVIEW_BARS.map((bar) => {
                const band = bandStyles[getScoreBand(bar.value)];
                return (
                  <div key={bar.label} className="mb-2.5">
                    <div className="flex justify-between text-[11px] text-muted-foreground mb-1">
                      <span>{bar.label}</span>
                      <span>{band.shortLabel}</span>
                    </div>
                    <div className="h-[5px] bg-border rounded-full overflow-hidden">
                      <div
                        className={cn("h-full rounded-full", band.barClassName)}
                        style={{ width: `${bar.value}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-card py-9 px-8 md:px-10 shadow-card mb-6">
            <h2 className="text-[22px] font-extrabold tracking-tight mb-2 text-foreground">
              First, let&apos;s set up your profile
            </h2>
            <p className="text-[15px] text-muted-foreground mb-[22px]">
              Add your resume so the AI evaluator can score your fit against job
              postings.
            </p>
            <div className="flex items-center gap-4">
              <Button
                render={
                  <Link href={loggedIn ? "/profile" : "/login?mode=sign-up"} />
                }
                nativeButton={false}
                size="lg"
                className="px-6"
              >
                Create your profile
              </Button>
              {!loggedIn && (
                <Link
                  href="/login"
                  className="text-sm text-muted-foreground hover:text-foreground"
                >
                  Already have a profile? Sign in
                </Link>
              )}
            </div>
          </div>

          <div className="flex gap-2 items-start px-1">
            <TriangleAlert className="h-[15px] w-[15px] shrink-0 mt-0.5 text-warning" />
            <p className="text-[13px] text-muted-foreground leading-relaxed">
              This is a demo with a limited token budget. Each user is limited
              to 5 evaluations. You are welcome to clone{" "}
              <Link
                href="https://github.com/pearlbea/jobsearch-os"
                target="_blank"
                rel="noopener noreferrer"
                className="text-muted-foreground underline underline-offset-2"
              >
                the repo
              </Link>{" "}
              and run your own instance if you want to evaluate more jobs.
            </p>
          </div>
        </div>
      </div>
    );
  }

  redirect("/tracker");
}
