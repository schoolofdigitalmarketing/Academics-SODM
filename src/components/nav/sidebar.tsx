"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Award,
  BookOpen,
  Building2,
  CalendarDays,
  ClipboardList,
  GraduationCap,
  HeartHandshake,
  LayoutDashboard,
  LifeBuoy,
  Trophy,
  Users,
  UsersRound,
  FileSpreadsheet,
  FileText,
  CalendarClock,
  Palette,
  Presentation,
  School,
} from "lucide-react";

type Item = { href: string; label: string; icon: typeof Award };

/**
 * Nav is filtered by permission for convenience only — hiding a link is never
 * what keeps a module private; the routes and server actions enforce access.
 */
const SECTIONS: { heading: string; items: Item[]; requires?: "admin" | "specialCare" }[] = [
  {
    heading: "Overview",
    items: [{ href: "/dashboard", label: "Dashboard", icon: LayoutDashboard }],
  },
  {
    heading: "People",
    items: [
      { href: "/batches", label: "Batches", icon: UsersRound },
      { href: "/students", label: "Students", icon: GraduationCap },
      { href: "/mentorship", label: "Mentorship", icon: HeartHandshake },
    ],
  },
  {
    heading: "Activity",
    items: [
      { href: "/events", label: "Events", icon: CalendarDays },
      { href: "/achievements", label: "Student Achievements", icon: Trophy },
      { href: "/faculty-achievements", label: "Faculty Achievements", icon: Award },
    ],
  },
  {
    heading: "Academics",
    items: [
      { href: "/academics/subjects", label: "Subjects & Delivery", icon: BookOpen },
      { href: "/timetable", label: "Timetable", icon: CalendarClock },
    ],
  },
  {
    heading: "Outcomes",
    items: [
      { href: "/placements", label: "Placements", icon: Building2 },
      { href: "/alumni", label: "Alumni", icon: Users },
      { href: "/reports", label: "Reports & Export", icon: FileSpreadsheet },
    ],
  },
];

const SPECIAL_CARE: Item = { href: "/special-care", label: "Special Care", icon: LifeBuoy };
const USERS: Item = { href: "/users", label: "Users & Access", icon: ClipboardList };

const DECK: Item = {
  href: "/directors-presentation",
  label: "Director's Presentation",
  icon: Presentation,
};
const MONTHLY_REPORT: Item = { href: "/monthly-report", label: "Monthly Report", icon: FileText };
const SCHOOLS: Item = { href: "/schools", label: "Schools", icon: School };
const BRANDING: Item = { href: "/settings/branding", label: "Branding", icon: Palette };

export function Sidebar({
  isAdmin,
  isDirector,
  canFileMonthlyReport,
  canSeeSpecialCare,
}: {
  isAdmin: boolean;
  isDirector: boolean;
  canFileMonthlyReport: boolean;
  canSeeSpecialCare: boolean;
}) {
  const pathname = usePathname();

  const renderItem = ({ href, label, icon: Icon }: Item) => {
    const active = pathname === href || pathname.startsWith(`${href}/`);
    return (
      <Link
        key={href}
        href={href}
        className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition ${
          active
            ? "bg-brand-50 font-medium text-brand-700"
            : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
        }`}
      >
        <Icon className="h-4 w-4 shrink-0" strokeWidth={1.8} />
        <span className="truncate">{label}</span>
      </Link>
    );
  };

  // The Director's remit is the deck, not SODM's own record modules, so their
  // nav stays on the campus-level pages. Routes still do the enforcing.
  const sections = isDirector ? SECTIONS.filter((s) => s.heading === "Overview") : SECTIONS;

  return (
    <nav className="flex flex-col gap-5 p-4">
      {sections.map((section) => (
        <div key={section.heading}>
          <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            {section.heading}
          </p>
          <div className="space-y-0.5">{section.items.map(renderItem)}</div>
        </div>
      ))}

      {(isDirector || canFileMonthlyReport || isAdmin) && (
        <div>
          <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Campus
          </p>
          <div className="space-y-0.5">
            {isDirector ? renderItem(DECK) : null}
            {canFileMonthlyReport ? renderItem(MONTHLY_REPORT) : null}
            {isAdmin || isDirector ? renderItem(SCHOOLS) : null}
            {isAdmin || isDirector ? renderItem(BRANDING) : null}
          </div>
        </div>
      )}

      {(canSeeSpecialCare || isAdmin) && (
        <div>
          <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Restricted
          </p>
          <div className="space-y-0.5">
            {canSeeSpecialCare ? renderItem(SPECIAL_CARE) : null}
            {isAdmin ? renderItem(USERS) : null}
          </div>
        </div>
      )}
    </nav>
  );
}
