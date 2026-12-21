import { Download, Lock, Presentation, Type } from "lucide-react";

import { requireDirector } from "@/lib/auth";
import { campusAverage } from "@/lib/deck/campus";
import { buildDeckData } from "@/lib/deck/data";
import { expectedSlideCount } from "@/lib/deck/types";
import { REQUIRED_FONTS } from "@/lib/deck/theme";
import {
  fromMonthInput,
  periodLongLabel,
  previousPeriod,
  toMonthInput,
  type Period,
} from "@/lib/deck/period";
import { formatDate } from "@/lib/format";
import { loadSubmissionStatus } from "@/lib/monthly-report";
import { prisma } from "@/lib/prisma";
import { Badge, Card, PageHeader, Table, Td } from "@/components/ui";
import { DeckSettingsForm, GroupOverrideForm, LockControl } from "@/components/deck/deck-controls";
import { DeckPreview } from "@/components/deck/preview";

function currentPeriod(): Period {
  // Decks are built for the month just gone, so that is the sensible default.
  const now = new Date();
  return previousPeriod({ year: now.getUTCFullYear(), month: now.getUTCMonth() + 1 });
}

const STATUS_TONE = {
  SUBMITTED: "green",
  DRAFT: "amber",
  RETURNED: "red",
} as const;

export default async function DirectorsPresentationPage({
  searchParams,
}: {
  searchParams: Promise<{ period?: string }>;
}) {
  await requireDirector();

  const { period: periodParam } = await searchParams;
  const period = fromMonthInput(periodParam) ?? currentPeriod();
  const monthInput = toMonthInput(period);

  const [rows, deck, deckRow] = await Promise.all([
    loadSubmissionStatus(period),
    buildDeckData(period),
    prisma.monthlyDeck.findUnique({
      where: { periodYear_periodMonth: { periodYear: period.year, periodMonth: period.month } },
      include: { groupOverrides: true },
    }),
  ]);

  const submitted = rows.filter((r) => r.report?.status === "SUBMITTED").length;
  const outstanding = rows.filter((r) => r.report?.status !== "SUBMITTED");
  const locked = Boolean(deckRow?.lockedAt);
  const overrides = new Map((deckRow?.groupOverrides ?? []).map((o) => [o.deckGroup, o]));
  const sharedSlides = deck.schools.filter((slide) => slide.memberCodes.length > 1);

  const computedCampusAttendance = campusAverage(deck.campusRows, "current");

  return (
    <>
      <PageHeader
        title="Director's Presentation"
        description="The monthly deck, built from what the Deans and HODs have filed. Review it here, then export the PowerPoint."
        action={
          <a
            href={`/api/export/pptx?period=${monthInput}`}
            className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-3.5 py-2 text-sm font-medium text-white transition hover:bg-brand-700"
          >
            <Download className="h-4 w-4" strokeWidth={1.8} />
            Export PowerPoint
          </a>
        }
      />

      <Card className="mb-6 p-5">
        <form method="get" className="flex flex-wrap items-end gap-3">
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-slate-700">Report month</span>
            <input
              type="month"
              name="period"
              defaultValue={monthInput}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
            />
          </label>
          <button
            type="submit"
            className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
          >
            Show month
          </button>
          <div className="ml-auto flex items-center gap-3 text-sm text-slate-500">
            <Presentation className="h-4 w-4" strokeWidth={1.8} />
            <span>
              {periodLongLabel(period)} · {expectedSlideCount(deck)} slides ·{" "}
              <strong className="font-medium text-slate-700">
                {submitted} of {rows.length}
              </strong>{" "}
              schools submitted
            </span>
            {locked ? (
              <span className="inline-flex items-center gap-1 text-amber-700">
                <Lock className="h-3.5 w-3.5" strokeWidth={2} />
                Locked
              </span>
            ) : null}
          </div>
        </form>
      </Card>

      <Card className="mb-6 p-5">
        <h2 className="text-sm font-semibold text-slate-800">Submissions</h2>
        <p className="mt-1 mb-4 text-sm text-slate-500">
          {outstanding.length === 0
            ? "Every school has submitted for this month."
            : `Still waiting on ${outstanding.map((r) => r.school.code).join(", ")}. You can export anyway — an unsubmitted school prints a clearly marked placeholder rather than vanishing from the deck.`}
        </p>
        <Table head={["School", "Status", "Students", "Submitted by", "Last change"]}>
          {rows.map(({ school, report }) => (
            <tr key={school.id}>
              <Td className="font-medium text-slate-900">
                {school.code}
                {school.name !== school.code ? (
                  <span className="ml-2 font-normal text-slate-400">{school.name}</span>
                ) : null}
              </Td>
              <Td>
                {report ? (
                  <Badge tone={STATUS_TONE[report.status]}>
                    {report.status === "SUBMITTED"
                      ? "Submitted"
                      : report.status === "RETURNED"
                        ? "Sent back"
                        : "Draft"}
                  </Badge>
                ) : (
                  <Badge tone="slate">Not started</Badge>
                )}
              </Td>
              <Td>{report?.totalStudents ?? "—"}</Td>
              <Td>{report?.submittedBy?.name ?? "—"}</Td>
              <Td className="whitespace-nowrap text-slate-500">
                {report ? formatDate(report.submittedAt ?? report.updatedAt) : "—"}
              </Td>
            </tr>
          ))}
        </Table>
      </Card>

      <div className="mb-6 space-y-4">
        <DeckSettingsForm
          period={monthInput}
          directorName={deckRow?.directorName ?? deck.directorName}
          campusLabel={deckRow?.campusLabel ?? deck.campusLabel}
          campusAttendanceOverride={deckRow?.campusAttendanceOverride ?? null}
          computedAttendance={computedCampusAttendance}
        />

        {sharedSlides.length > 0 ? (
          <Card className="p-5">
            <h2 className="text-sm font-semibold text-slate-800">Shared slides</h2>
            <p className="mt-1 mb-4 text-sm text-slate-500">
              Where two schools share one slide, the Academic Delivery bars need a single figure.
            </p>
            <div className="space-y-4">
              {sharedSlides.map((slide) => (
                <GroupOverrideForm
                  key={slide.deckGroup}
                  period={monthInput}
                  deckGroup={slide.deckGroup}
                  tagLabel={slide.tagLabel}
                  memberCodes={slide.memberCodes}
                  current={slide.delivery}
                  override={overrides.get(slide.deckGroup) ?? null}
                />
              ))}
            </div>
          </Card>
        ) : null}

        <Card className="p-5">
          <h2 className="mb-3 text-sm font-semibold text-slate-800">Lock the month</h2>
          <LockControl period={monthInput} locked={locked} />
        </Card>
      </div>

      <Card className="mb-6 p-5">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-800">
          <Type className="h-4 w-4 text-slate-400" strokeWidth={1.8} />
          Fonts
        </h2>
        <p className="mt-1 mb-3 text-sm text-slate-500">
          PowerPoint stores font names, not the fonts themselves, so the exported deck looks right
          only on a machine that has them. Georgia and Comic Sans MS are already on every Windows
          and Office-for-Mac machine; these are the one-time installs:
        </p>
        <ul className="flex flex-wrap gap-2">
          {REQUIRED_FONTS.map((font) => (
            <li
              key={font.name}
              className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm text-slate-700"
            >
              <span className="font-medium text-slate-900">{font.name}</span>
              <span className="ml-2 text-xs text-slate-400">{font.source}</span>
            </li>
          ))}
        </ul>
      </Card>

      <Card className="p-5">
        <h2 className="text-sm font-semibold text-slate-800">Slide preview</h2>
        <p className="mt-1 mb-5 text-sm text-slate-500">
          Exactly what the export contains — the preview and the PowerPoint are drawn from the same
          layout, so they cannot drift apart.
        </p>
        <DeckPreview deck={deck} />
      </Card>
    </>
  );
}
