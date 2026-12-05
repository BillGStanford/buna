import { redirect } from "next/navigation";

/** Company creation now happens in the guided setup (which resumes any unfinished draft). */
export default function NewStartupPage() {
  redirect("/onboarding/startup");
}
