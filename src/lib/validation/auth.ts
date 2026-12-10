import { z } from "zod";
import { countryField, emailField, passwordField } from "./common";

const founderStatuses = ["founder", "cofounder_seeking", "team_member", "investor", "mentor", "explorer"] as const;
const startupIntents = ["create", "join", "none"] as const;

export const signUpSchema = z
  .object({
    displayName: z.string().trim().min(2, "Enter your name.").max(80, "Use 80 characters or fewer."),
    email: emailField,
    password: passwordField,
    // The redesigned signup has a single password with a show/hide toggle; older clients still send a confirmation.
    confirmPassword: z.string().optional(),
    accountType: z.preprocess((v) => (v === "investor" ? "investor" : "founder_business"), z.enum(["founder_business", "investor"])),
    country: z.preprocess((v) => v ?? "", countryField),
    founderStatus: z.preprocess(
      (v) => v ?? "",
      z.enum(founderStatuses).or(z.literal("")).transform((v) => (v === "" ? null : v)),
    ),
    startupIntent: z.preprocess(
      (v) => v ?? "",
      z.enum(startupIntents).or(z.literal("")).transform((v) => (v === "" ? null : v)),
    ),
    referralCode: z.preprocess((v) => String(v ?? "").trim().toUpperCase(), z.string().max(20).regex(/^$|^[A-Z0-9]{6,20}$/, "Enter a valid referral code.")),
    acceptTerms: z.literal("on", { errorMap: () => ({ message: "Please accept the Terms, Community Guidelines and Privacy Policy to continue." }) }),
  })
  .refine((d) => d.confirmPassword === undefined || d.password === d.confirmPassword, {
    path: ["confirmPassword"],
    message: "The passwords don’t match.",
  });

export const signInSchema = z.object({
  email: emailField,
  password: z.string().min(1, "Enter your password.").max(200),
});

export const forgotPasswordSchema = z.object({ email: emailField });

export const resetPasswordSchema = z
  .object({ password: passwordField, confirmPassword: z.string() })
  .refine((d) => d.password === d.confirmPassword, {
    path: ["confirmPassword"],
    message: "The passwords don’t match.",
  });
