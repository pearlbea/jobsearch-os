import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { makeEvaluation, makeInteraction, makeJob, makeProfile, makeStory } from "@/test/fixtures";
import { MAX_EVALUATIONS_PER_USER } from "@/lib/evaluation-engine";

const schema = readFileSync(join(process.cwd(), "neon/schema.sql"), "utf8").replace(/--.*$/gm, "");

function schemaColumns(table: string): string[] {
  const create = schema.match(new RegExp(`create table if not exists ${table} \\(([\\s\\S]*?)\\n\\);`));
  if (!create) throw new Error(`No create table for ${table} in neon/schema.sql`);
  return [...create[1].matchAll(/^ {2}(\w+) /gm)].map(([, column]) => column).sort();
}

describe("neon/schema.sql", () => {
  it.each([
    ["profiles", makeProfile()],
    ["stories", makeStory()],
    ["jobs", makeJob()],
    ["evaluations", makeEvaluation()],
    ["interactions", makeInteraction()],
  ])("defines exactly the %s columns expected by the app", (table, row) => {
    expect(schemaColumns(table)).toEqual(Object.keys(row).sort());
  });

  it("enforces the application evaluation limit", () => {
    const fn = schema.match(/function enforce_evaluation_limit\(\)[\s\S]*?\$\$;/);
    expect(fn?.[0]).toContain(`>= ${MAX_EVALUATIONS_PER_USER} then`);
    expect(fn?.[0]).toContain(`at most ${MAX_EVALUATIONS_PER_USER} evaluations`);
  });

  it("stores Neon Auth user IDs as text", () => {
    expect(schema).toContain("id text primary key");
    expect(schema).toContain("user_id text not null");
    expect(schema).not.toContain("auth.users");
  });
});
