import type { Metadata } from "next";
import { Card, CardBody } from "@/components/ui/card";
import { ProfileForm } from "@/components/forms/profile-form";
import { AvatarForm } from "@/components/forms/avatar-form";
import { requireProfile } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import type { Category } from "@/lib/types";

export const metadata: Metadata = { title: "Edit profile" };

export default async function ProfilePage({ searchParams }: { searchParams?: Promise<{ cofounderContactRequired?: string }> }) {
  const profile = await requireProfile("/dashboard/profile");
  const params = searchParams ? await searchParams : {};
  const supabase = await createClient();
  const { data } = await supabase.from("categories").select("id, slug, name").eq("is_active", true).order("sort_order");
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Your profile</h1>
        <p className="mt-1 text-sm text-muted">Control how you appear on Buna.</p>
      </div>
      {params.cofounderContactRequired === "1" ? <div role="alert" className="rounded-lg border border-line bg-primary-pale p-4 text-sm">To be listed in Find Co-Founders, add a public contact email and at least one website or social profile link below. These fields are optional when your listing is off.</div> : null}
      <Card><CardBody><AvatarForm name={profile.display_name} avatarUrl={profile.avatar_url} /></CardBody></Card>
      <Card><CardBody className="py-6"><ProfileForm profile={profile} categories={(data ?? []) as Category[]} /></CardBody></Card>
    </div>
  );
}
