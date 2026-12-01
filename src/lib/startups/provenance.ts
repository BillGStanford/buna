export type CompanySourceStatus = "founder_reported" | "verified" | "publicly_reported" | "estimated" | "disputed" | "not_disclosed";

const LABELS: Record<CompanySourceStatus, string> = {
  founder_reported: "Founder-reported",
  verified: "Evidence reviewed by Buna",
  publicly_reported: "Publicly reported",
  estimated: "Estimated",
  disputed: "Disputed",
  not_disclosed: "Not disclosed",
};

const DESCRIPTIONS: Record<CompanySourceStatus, string> = {
  founder_reported: "Submitted by the startup team. Buna has not independently verified this information.",
  verified: "Buna staff reviewed supporting evidence for this information. This is not an endorsement, investment recommendation or guarantee.",
  publicly_reported: "Based on publicly available reporting. The underlying source may not have been independently audited by Buna.",
  estimated: "An estimate rather than a confirmed audited figure.",
  disputed: "This information has been disputed and should not be treated as established fact.",
  not_disclosed: "The company has not disclosed this information.",
};

export function sourceStatusLabel(status: string): string {
  return LABELS[status as CompanySourceStatus] ?? "Source not classified";
}

export function sourceStatusDescription(status: string): string {
  return DESCRIPTIONS[status as CompanySourceStatus] ?? "The source status for this information has not been classified.";
}
