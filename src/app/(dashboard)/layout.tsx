import { LogOut } from "lucide-react";

import { logout } from "@/lib/actions/auth";
import { requireUser } from "@/lib/auth";
import { canAccessSpecialCare, canEditMonthlyReport, isAdmin, isDirector } from "@/lib/rbac";
import { Sidebar } from "@/components/nav/sidebar";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const canFileMonthlyReport =
    isDirector(user) || (user.schoolId ? canEditMonthlyReport(user, user.schoolId) : false);

  return (
    <div className="flex min-h-screen">
      <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white lg:block">
        <div className="flex h-14 items-center gap-2.5 border-b border-slate-200 px-5">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-600 text-sm font-bold text-white">
            S
          </div>
          <span className="text-sm font-semibold text-slate-900">Academics SODM</span>
        </div>
        <Sidebar
          isAdmin={isAdmin(user)}
          isDirector={isDirector(user)}
          canFileMonthlyReport={canFileMonthlyReport}
          canSeeSpecialCare={canAccessSpecialCare(user)}
        />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 shrink-0 items-center justify-between border-b border-slate-200 bg-white px-5">
          <span className="text-sm font-semibold text-slate-900 lg:hidden">Academics SODM</span>
          <div className="ml-auto flex items-center gap-4">
            <div className="text-right leading-tight">
              <p className="text-sm font-medium text-slate-800">{user.name}</p>
              <p className="text-xs text-slate-500">
                {user.role === "DIRECTOR"
                  ? "Director"
                  : user.role === "ADMIN"
                    ? user.designation ?? "HOD / Admin"
                    : user.designation ?? "Faculty"}
                {user.role !== "ADMIN" && user.specialCareAccess ? " · Counsellor" : ""}
              </p>
            </div>
            <form action={logout}>
              <button
                type="submit"
                className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
              >
                <LogOut className="h-4 w-4" strokeWidth={1.8} />
                <span className="hidden sm:inline">Sign out</span>
              </button>
            </form>
          </div>
        </header>

        <main className="flex-1 px-5 py-6 lg:px-8">
          <div className="mx-auto max-w-6xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
