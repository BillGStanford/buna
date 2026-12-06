import type { Metadata } from "next";
import { AdminSidebar, AdminTopbar } from "@/components/admin/admin-sidebar";
import { AdminPageHelp } from "@/components/admin/admin-page-help";
import { requireStaff } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const staff = await requireStaff();

  return (
    <div className="flex min-h-dvh flex-col bg-[#f3f5f4] lg:flex-row">
      <AdminSidebar role={staff.role} />
      <div className="min-w-0 flex-1">
        <AdminTopbar role={staff.role} name={staff.display_name || staff.username || "Staff"} />
        <div className="console mx-auto w-full max-w-[1400px] px-4 py-6 sm:px-6">
          {children}
          <AdminPageHelp />
        </div>
      </div>
    </div>
  );
}
