export const OPERATING_STATUSES = [
  { value: "operating", label: "Operating" },
  { value: "pre_launch", label: "Pre-launch" },
  { value: "acquired", label: "Acquired" },
  { value: "inactive", label: "Inactive" },
  { value: "closed", label: "Closed" },
] as const;
export const operatingLabel = (v: string | null | undefined) => OPERATING_STATUSES.find((s) => s.value === v)?.label ?? null;
