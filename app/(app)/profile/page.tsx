import { requireUser } from "@/lib/neon/require-user";
import { sql } from "@/lib/neon/db";
import { ProfileForm } from "@/components/profile-form";

export default async function ProfilePage() {
  const { user } = await requireUser();
  const [profile] = await sql`select * from profiles where id = ${user.id} limit 1`;

  return (
    <ProfileForm
      initialProfile={(profile as import("@/types/database").Profile | undefined) ?? null}
      userEmail={user.email || ""}
    />
  );
}
