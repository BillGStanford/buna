/** What kind of account is browsing. */
export const viewerMode = (role: string | null | undefined) =>
  role === "Investor" ? "Investor" : role === "Founder / Co-founder" ? "Business Owner" : "Member";
