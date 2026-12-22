import { cache } from "react";
import { redirect } from "next/navigation";
import { auth } from "@/lib/neon/auth";

export const requireUser = cache(async () => {
  const { data: session, error } = await auth.getSession();
  if (error || !session?.user) redirect("/login");
  return { user: session.user };
});
