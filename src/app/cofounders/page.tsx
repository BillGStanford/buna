import type { Metadata } from "next";
import Link from "next/link";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getUser, requireActiveProfile } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Find Co-Founders",
  description: "Browse Buna members who are open to meeting a co-founder.",
  alternates: { canonical: "/cofounders" },
};

async function setCofounderListing(formData: FormData) {
  "use server";
  const profile = await requireActiveProfile();
  const supabase = await createClient();
  const enabled = formData.get("listed") === "true";

  if (!enabled) {
    const { error } = await supabase.from("cofounder_profiles").update({ opted_in: false }).eq("user_id", profile.id);
    if (error) throw new Error("Could not update your Co-Founder listing.");
    revalidatePath("/cofounders");
    return;
  }

  const { data: p, error: profileError } = await supabase.from("profiles")
    .select("id,display_name,username,avatar_url,headline,bio,professional_role,country,city,contact_email,website_url,social_links,expertise,open_to")
    .eq("id", profile.id).single();
  if (profileError || !p) throw new Error("Could not load your profile. Please try again.");

  const socialLinks = p.social_links && typeof p.social_links === "object" && !Array.isArray(p.social_links)
    ? p.social_links as Record<string, string> : {};
  const hasContactLink = Boolean(p.website_url) || Object.values(socialLinks).some((value) => typeof value === "string" && /^https?:\/\//i.test(value));
  if (!p.contact_email || !hasContactLink) {
    redirect("/dashboard/profile?cofounderContactRequired=1");
  }

  const headlineCandidate = String(p.headline || p.professional_role || "").trim();
  const headline = (headlineCandidate.length >= 8 ? headlineCandidate : "Open to meeting a co-founder").slice(0, 120);
  const bioCandidate = String(p.bio || "").trim();
  const bio = (bioCandidate.length >= 40 ? bioCandidate : "I am a Buna member interested in meeting people to explore building a company together.").slice(0, 2400);
  const { error } = await supabase.from("cofounder_profiles").upsert({
    user_id: profile.id, headline, bio, display_name: p.display_name, username: p.username,
    avatar_url: p.avatar_url, professional_role: p.professional_role, country: p.country, city: p.city,
    contact_email: p.contact_email, public_website_url: p.website_url, public_social_links: socialLinks,
    skills: p.expertise || [], role_seeking: p.open_to || [], opted_in: true, approval_status: "approved", is_paused: false,
  }, { onConflict: "user_id" });
  if (error) throw new Error("Could not publish your Co-Founder listing. Please try again.");
  revalidatePath("/cofounders");
}

type DirectoryMember = {
  user_id: string; display_name: string | null; username: string | null; avatar_url: string | null;
  headline: string; bio: string; professional_role: string | null; country: string | null; city: string | null;
  contact_email: string | null; public_website_url: string | null; public_social_links: Record<string, string> | null;
  skills: string[] | null; role_seeking: string[] | null;
};

export default async function CoFoundersPage() {
  const user = await getUser();
  const supabase = await createClient();
  const { data: own } = user
    ? await supabase.from("cofounder_profiles").select("opted_in,approval_status,is_paused").eq("user_id", user.id).maybeSingle()
    : { data: null };
  const canBrowse = Boolean(user && own?.opted_in && own.approval_status === "approved" && !own.is_paused);
  const { data: members } = canBrowse
    ? await supabase.from("cofounder_profiles")
        .select("user_id,display_name,username,avatar_url,headline,bio,professional_role,country,city,contact_email,public_website_url,public_social_links,skills,role_seeking")
        .eq("opted_in", true).eq("approval_status", "approved").eq("is_paused", false)
        .order("updated_at", { ascending: false }).limit(100)
    : { data: [] };

  return <div className="container-page space-y-8 py-10">
    <section className="rounded-2xl border border-line bg-primary-pale px-6 py-10 sm:px-10">
      <p className="text-sm font-semibold uppercase tracking-[.14em] text-primary">Buna community</p>
      <h1 className="mt-3 text-4xl font-bold tracking-tight">Find Co-Founders</h1>
      <p className="mt-4 max-w-2xl text-lg text-muted">Meet people who are open to building something together. Browse profiles, see how to reach them, and start the conversation directly.</p>
    </section>

    {user ? <section className="rounded-xl border border-line p-5 sm:p-6">
      <h2 className="text-xl font-semibold">Do you want to be listed here?</h2>
      <p className="mt-2 max-w-2xl text-sm text-muted">Turn this on to appear in the Find Co-Founders directory. Other opted-in members will be able to see your profile details and contact you using your public email and links. Turning on your listing also unlocks the member directory. You can turn it off whenever you want.</p>
      <p className="mt-3 text-sm">Your listing is currently: <strong>{own?.opted_in ? "On" : "Off"}</strong></p>
      <form action={setCofounderListing} className="mt-4 flex flex-wrap items-center gap-3">
        <input type="hidden" name="listed" value={own?.opted_in ? "false" : "true"} />
        <button className="rounded-lg bg-primary px-5 py-3 font-semibold text-white">{own?.opted_in ? "Turn off my listing" : "Yes, list me here"}</button>
        <Link href="/dashboard/profile" className="rounded-lg border border-line px-5 py-3 font-semibold">Edit my profile and contact links</Link>
      </form>
      <p className="mt-3 text-xs text-muted">To turn listing on, your profile needs a public contact email and at least one website or social profile link. These fields remain optional when your listing is off.</p>
    </section> : <section className="rounded-xl border border-line p-5"><p className="text-sm text-muted">Only members who have opted into the directory can browse participating profiles. <Link className="font-semibold text-primary underline" href="/signup">Create an account</Link> to add your own listing.</p></section>}

    {canBrowse ? (
      <section>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div><h2 className="text-2xl font-bold">People open to co-founding</h2><p className="mt-1 text-sm text-muted">Members who have chosen to make their contact details public.</p></div>
          <p className="text-sm text-muted">{members?.length ?? 0} listed</p>
        </div>
        {!members?.length ? <div className="mt-5 rounded-xl border border-dashed border-line p-10 text-center"><h3 className="font-semibold">No listings yet</h3><p className="mt-2 text-sm text-muted">Be one of the first people to make yourself discoverable.</p></div> :
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            {(members as DirectoryMember[]).map((m) => {
              const links = Object.entries(m.public_social_links || {}).filter(([, url]) => typeof url === "string" && /^https?:\/\//i.test(url));
              return <article key={m.user_id} className="group relative rounded-xl border border-line p-5 transition hover:border-primary/50 hover:shadow-sm">
                {m.username ? <Link
                  href={`/users/${m.username}`}
                  aria-label={`View ${m.display_name || m.username}'s public profile`}
                  className="absolute inset-0 z-0 rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                /> : null}
                <div className="pointer-events-none relative z-10">
                  <div className="flex items-center gap-3">
                    {m.avatar_url ? <img src={m.avatar_url} alt="" className="h-12 w-12 rounded-full object-cover" /> : <div className="h-12 w-12 rounded-full bg-primary-pale" />}
                    <div className="min-w-0">
                      <h3 className="font-semibold group-hover:text-primary">{m.display_name || m.username || "Buna member"}</h3>
                      {m.username ? <p className="text-xs text-muted">@{m.username}</p> : null}
                      <p className="text-sm text-muted">{m.professional_role || m.headline}</p>
                    </div>
                  </div>
                  <p className="mt-4 text-sm leading-6">{m.bio}</p>
                  {(m.city || m.country) ? <p className="mt-3 text-xs text-muted">{[m.city, m.country].filter(Boolean).join(", ")}</p> : null}
                  {m.skills?.length ? <p className="mt-2 text-xs text-muted"><strong>Expertise:</strong> {m.skills.join(", ")}</p> : null}
                  {m.role_seeking?.length ? <p className="mt-1 text-xs text-muted"><strong>Open to:</strong> {m.role_seeking.join(", ")}</p> : null}
                </div>
                <div className="relative z-10 mt-4 flex flex-wrap gap-2 border-t border-line pt-4">
                  {m.contact_email ? <a className="rounded-lg bg-primary px-3 py-2 text-sm font-semibold text-white" href={`mailto:${m.contact_email}`}>Email</a> : null}
                  {m.public_website_url ? <a className="rounded-lg border border-line px-3 py-2 text-sm font-semibold" href={m.public_website_url} target="_blank" rel="noreferrer">Website</a> : null}
                  {links.map(([kind, url]) => <a key={kind} className="rounded-lg border border-line px-3 py-2 text-sm font-semibold capitalize" href={url} target="_blank" rel="noreferrer">{kind.replace("_", " ")}</a>)}
                </div>
              </article>;
            })}
          </div>}
      </section>
    ) : (
      <section className="rounded-xl border border-dashed border-line p-8 text-center">
        <h2 className="text-xl font-semibold">Member-only co-founder discovery</h2>
        <p className="mx-auto mt-2 max-w-xl text-sm text-muted">
          {user ? "Turn on your own listing above to unlock the directory. Only active, opted-in members can browse participating profiles." : "Create an account, opt into the directory, and meet other members who are open to building together."}
        </p>
        {!user ? <Link href="/signup" className="mt-4 inline-flex rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white no-underline">Create an account</Link> : null}
      </section>
    )}
  </div>;
}
