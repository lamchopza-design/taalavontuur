import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
export const family =
  typeof window !== "undefined" && url && key
    ? createClient(url, key, {
        auth: {
          storage: window.sessionStorage,
          storageKey: "taalavontuur-parent",
          detectSessionInUrl: false,
        },
      })
    : null;

export type Avatar = "springbok" | "meerkat";
export async function learnerFor(avatar: Avatar) {
  if (!family) throw Error("Sign-in is unavailable.");
  const learners = family.from("taalavontuur_learners");
  const find = () => learners.select("id").eq("avatar", avatar).maybeSingle();
  let result = await find();
  if (result.error) throw result.error;
  if (!result.data) {
    result = await learners.insert({ avatar }).select("id").single();
    if (result.error?.code === "23505") result = await find();
  }
  if (result.error || !result.data)
    throw Error("Could not open this explorer.");
  return String(result.data.id);
}
