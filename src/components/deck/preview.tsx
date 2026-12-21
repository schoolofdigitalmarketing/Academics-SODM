import { CAMPUS, DATA, NARRATIVE, TITLE, tagSize } from "@/lib/deck/layout";
import { campusAverage } from "@/lib/deck/campus";
import { FONT_STACKS, PALETTE, TYPE, css, px } from "@/lib/deck/theme";
import type { DeckData, SchoolSlide } from "@/lib/deck/types";

import { ColumnChart, Donut, Gauge, LineChart } from "./charts";
import { At, SlideFrame } from "./slide-frame";

/**
 * The on-screen deck.
 *
 * Every box and every type size comes from the same `layout.ts` / `theme.ts`
 * the .pptx builder uses, so what the Director reviews here is what the export
 * contains. Sizes are stored as PowerPoint points and doubled for this frame:
 * 1920px across 13.333in is 144px to the inch, which is exactly 2px a point.
 */

const BAR_LABELS = ["Syllabus Coverage", "Assignment", "Attendance", "Internal Assessment"];
const CARD_SHADOW = "0 6px 18px rgba(80,90,120,0.18)";

export function DeckPreview({ deck }: { deck: DeckData }) {
  return (
    <div className="space-y-6">
      <SlideFrame label="Slide 1 — Title">
        <TitleSlide deck={deck} />
      </SlideFrame>

      <SlideFrame label="Slide 2 — Campus overview">
        <CampusSlide deck={deck} />
      </SlideFrame>

      {deck.schools.map((school, i) => (
        <div key={school.deckGroup} className="space-y-6">
          <SlideFrame label={`Slide ${3 + i * 2} — ${school.tagLabel}`}>
            <SchoolDataSlide school={school} deck={deck} />
          </SlideFrame>
          <SlideFrame label={`Slide ${4 + i * 2} — ${school.tagLabel} focus & challenges`}>
            <SchoolNarrativeSlide school={school} />
          </SlideFrame>
        </div>
      ))}
    </div>
  );
}

function TitleSlide({ deck }: { deck: DeckData }) {
  const faculty = deck.schools.reduce(
    (acc, s) => ({
      teaching: acc.teaching + s.faculty.teaching,
      lab: acc.lab + s.faculty.labAssistants,
      visiting: acc.visiting + s.faculty.visiting,
    }),
    { teaching: 0, lab: 0, visiting: 0 },
  );
  const facultyTotal = faculty.teaching + faculty.lab + faculty.visiting;
  const assignmentAvg = deck.schools.length
    ? Math.round(
        deck.schools.reduce((a, s) => a + s.delivery.assignmentPct, 0) / deck.schools.length,
      )
    : 0;
  const c = TITLE.cards;
  const cardTitle = `600 ${px(TYPE.title.cardTitle)}px ${FONT_STACKS.card}`;
  const cardValue = `700 ${px(TYPE.title.cardValue)}px ${FONT_STACKS.card}`;

  return (
    <>
      <At box={TITLE.circle} style={{ borderRadius: "50%", background: css(PALETTE.brandRed) }} />

      {deck.logo ? (
        <At box={TITLE.logo}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={`data:${deck.logo.mimeType};base64,${deck.logo.base64}`}
            alt="AAFT"
            style={{ width: "100%", height: "100%", objectFit: "contain", objectPosition: "left" }}
          />
        </At>
      ) : (
        <At
          box={TITLE.logoText}
          style={{
            color: css(PALETTE.brandRed),
            font: `800 ${px(TYPE.title.logoText)}px ${FONT_STACKS.display}`,
            letterSpacing: 2,
          }}
        >
          AAFT
        </At>
      )}

      <At
        box={TITLE.headline}
        style={{
          color: css(PALETTE.brandRed),
          font: `700 ${px(TYPE.title.headline)}px ${FONT_STACKS.display}`,
          display: "flex",
          alignItems: "center",
          whiteSpace: "nowrap",
        }}
      >
        Monthly Report
      </At>

      <At
        box={TITLE.subtitle}
        style={{
          color: css(PALETTE.mutedInk),
          font: `400 ${px(TYPE.title.subtitle)}px ${FONT_STACKS.card}`,
          textAlign: "center",
        }}
      >
        {deck.periodLabel}
      </At>

      <At
        box={TITLE.pill}
        style={{
          background: css(PALETTE.brandRed),
          borderRadius: 999,
          color: "#fff",
          font: `700 ${px(TYPE.title.pill)}px ${FONT_STACKS.card}`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          textAlign: "center",
          padding: "0 24px",
          lineHeight: 1.25,
        }}
      >
        Presented By : {deck.directorName}
      </At>

      <Card box={c.attendance}>
        <div style={{ font: cardTitle, color: css(PALETTE.inkNavy), marginTop: 56 }}>
          Attendance
        </div>
        <div style={{ font: `700 ${px(TYPE.title.cardPct)}px ${FONT_STACKS.card}`, color: css(PALETTE.brightRed) }}>
          {deck.campusAttendancePct}%
        </div>
        <div style={{ font: `400 ${px(TYPE.title.cardNote)}px ${FONT_STACKS.card}`, color: css(PALETTE.mutedInk) }}>
          from last month
        </div>
      </Card>

      <Card box={c.facultyDonut} center>
        <div style={{ font: cardTitle, color: css(PALETTE.inkNavy), alignSelf: "flex-start" }}>
          Faculty Strength
        </div>
        <Donut
          size={230}
          values={[faculty.teaching, faculty.lab, faculty.visiting]}
          colors={[PALETTE.brightRed, PALETTE.darkRed, PALETTE.gold]}
        />
      </Card>

      <Card box={c.assignment} center>
        <div style={{ font: cardTitle, color: css(PALETTE.inkNavy), alignSelf: "flex-start" }}>
          Assignment
        </div>
        <div style={{ position: "relative", width: 186, height: 93, marginTop: 20 }}>
          <Gauge size={186} pct={assignmentAvg} color={PALETTE.brightRed} style="fill" />
          <div
            style={{
              position: "absolute",
              inset: "auto 0 6px 0",
              textAlign: "center",
              font: `700 ${px(TYPE.title.cardPct)}px ${FONT_STACKS.card}`,
              color: css(PALETTE.inkNavy),
            }}
          >
            {assignmentAvg}%
          </div>
        </div>
      </Card>

      <Card box={c.facultyStrength}>
        <div style={{ font: cardTitle, color: css(PALETTE.inkNavy) }}>Faculty Strength</div>
        <div style={{ font: cardValue, color: css(PALETTE.brightRed) }}>{facultyTotal}</div>
        <div style={{ marginTop: 24 }}>
          {(
            [
              ["Teaching", faculty.teaching, PALETTE.brightRed],
              ["Lab Assistants", faculty.lab, PALETTE.darkRed],
              ["Visiting", faculty.visiting, PALETTE.gold],
            ] as Array<[string, number, string]>
          ).map(([label, count, color]) => (
            <div key={label} style={{ marginBottom: 24 }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  font: `400 ${px(TYPE.title.cardNote)}px ${FONT_STACKS.card}`,
                  color: css(PALETTE.mutedInk),
                }}
              >
                <span>{label}</span>
                <span style={{ fontWeight: 700, color: css(PALETTE.inkNavy) }}>{count}</span>
              </div>
              <div
                style={{
                  marginTop: 6,
                  height: 10,
                  borderRadius: 5,
                  background: css(PALETTE.gridLine),
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    width: `${facultyTotal > 0 ? (count / facultyTotal) * 100 : 0}%`,
                    minWidth: count > 0 ? 12 : 0,
                    height: "100%",
                    borderRadius: 5,
                    background: css(color),
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </Card>

      <Card box={c.studentStrength} center>
        <div style={{ font: cardTitle, color: css(PALETTE.inkNavy), alignSelf: "flex-start" }}>
          Student Strength
        </div>
        <div style={{ font: cardValue, color: css(PALETTE.brightRed), alignSelf: "flex-start" }}>
          {deck.campusTotalStudents}
        </div>
        <Donut
          size={230}
          values={deck.campusRows.map((r) => r.totalStudents)}
          colors={[
            PALETTE.brightRed,
            PALETTE.gold,
            PALETTE.darkRed,
            PALETTE.orange,
            PALETTE.amber,
            PALETTE.pink,
            PALETTE.lightAmber,
            PALETTE.redOrange,
            PALETTE.brandRed,
            PALETTE.coral,
            PALETTE.inkNavy,
          ]}
        />
      </Card>

      <Card box={c.attendanceData}>
        <div style={{ font: cardTitle, color: css(PALETTE.inkNavy) }}>Attendance Report Data</div>
        <div style={{ font: cardValue, color: css(PALETTE.brightRed), marginTop: 30 }}>
          &gt;{deck.campusAttendancePct}%
        </div>
        <div
          style={{
            marginTop: 36,
            width: c.attendanceData.w - 44,
            height: 22,
            borderRadius: 999,
            background: css(PALETTE.brightRed),
          }}
        >
          <div
            style={{
              width: `${deck.campusAttendancePct}%`,
              height: "100%",
              borderRadius: 999,
              background: css(PALETTE.orange),
            }}
          />
        </div>
      </Card>
    </>
  );
}

function Card({
  box,
  children,
  center = false,
}: {
  box: { x: number; y: number; w: number; h: number };
  children: React.ReactNode;
  center?: boolean;
}) {
  return (
    <At
      box={box}
      style={{
        background: css(PALETTE.cardWhite),
        borderRadius: 18,
        boxShadow: CARD_SHADOW,
        padding: "16px 22px",
        display: "flex",
        flexDirection: "column",
        alignItems: center ? "center" : "flex-start",
        overflow: "hidden",
      }}
    >
      {children}
    </At>
  );
}

function CampusSlide({ deck }: { deck: DeckData }) {
  const rows = deck.campusRows;
  return (
    <>
      <At box={CAMPUS.leftTab} style={{ background: css(PALETTE.redOrange) }} />
      <At
        box={CAMPUS.leftTitle}
        style={{
          color: "#fff",
          font: `700 ${px(TYPE.campus.heading)}px ${FONT_STACKS.accent}`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        Attendance %
      </At>

      <At box={CAMPUS.leftCard} style={{ border: "1px solid #2B2B2B", background: "#fff" }} />
      <At
        box={{ x: CAMPUS.leftCard.x, y: CAMPUS.leftCard.y + 2, w: CAMPUS.leftCard.w, h: 36 }}
        style={{
          textAlign: "center",
          font: `700 ${px(TYPE.campus.legend)}px ${FONT_STACKS.display}`,
          color: css(PALETTE.inkNavy),
        }}
      >
        <span style={{ color: css(PALETTE.pink) }}>●</span> {deck.previousLabel}
        {"      "}
        <span style={{ color: "#000" }}>●</span> {deck.currentLabel}
      </At>

      <At box={CAMPUS.leftChart}>
        <LineChart
          w={CAMPUS.leftChart.w}
          h={CAMPUS.leftChart.h}
          labelSize={px(TYPE.campus.axis)}
          labels={rows.map((r) => r.schoolCode)}
          series={[
            {
              name: deck.previousLabel,
              values: rows.map((r) => r.previousAttendancePct),
              color: PALETTE.pink,
            },
            { name: deck.currentLabel, values: rows.map((r) => r.attendancePct), color: PALETTE.black },
          ]}
        />
      </At>

      <At box={CAMPUS.leftTable}>
        <RedTable
          headers={["S.no", "School", deck.previousLabel, deck.currentLabel]}
          rows={rows.map((r, i) => [
            i + 1,
            r.schoolCode,
            `${r.previousAttendancePct}%`,
            `${r.attendancePct}%`,
          ])}
          total={["", "", `${campusAverage(rows, "previous")}%`, `${deck.campusAttendancePct}%`]}
          fontSize={px(TYPE.campus.table)}
        />
      </At>

      <At box={CAMPUS.rightCard} style={{ border: "1px solid #2B2B2B", background: "#fff" }} />
      <At
        box={CAMPUS.rightTitle}
        style={{
          color: css(PALETTE.brightRed),
          font: `700 ${px(TYPE.campus.headingRight)}px ${FONT_STACKS.accent}`,
          textAlign: "center",
        }}
      >
        Total Student Strength
      </At>
      <At box={CAMPUS.rightChart}>
        <ColumnChart
          w={CAMPUS.rightChart.w}
          h={CAMPUS.rightChart.h}
          labels={rows.map((r) => r.schoolCode)}
          values={rows.map((r) => r.totalStudents)}
        />
      </At>
      <At box={CAMPUS.rightTable}>
        <RedTable
          headers={["S.no", "School", "Strength"]}
          rows={rows.map((r, i) => [i + 1, r.schoolCode, r.totalStudents])}
          total={["", "", deck.campusTotalStudents]}
          fontSize={px(TYPE.campus.table)}
        />
      </At>

      <At
        box={CAMPUS.footer}
        style={{
          color: css(PALETTE.brightRed),
          font: `700 ${px(TYPE.campus.footer)}px ${FONT_STACKS.accent}`,
          textAlign: "center",
          textDecoration: "underline",
        }}
      >
        Average Attendance of {deck.campusLabel} - {deck.campusAttendancePct}%
      </At>
    </>
  );
}

function SchoolDataSlide({ school, deck }: { school: SchoolSlide; deck: DeckData }) {
  const values = [
    school.delivery.syllabusCoveragePct,
    school.delivery.assignmentPct,
    school.delivery.attendancePct,
    school.delivery.internalAssessmentPct,
  ];
  const { total, degree, diploma, certificate } = school.students;
  const share = (n: number) => (total > 0 ? Math.round((n / total) * 100) : 0);
  const gauges = [
    { label: "Degree Students", value: degree, color: PALETTE.brandRed },
    { label: "Diploma Students", value: diploma, color: PALETTE.amber },
    { label: "Certificate Students", value: certificate, color: PALETTE.lightAmber },
  ];
  const legend = [
    { label: "Teaching", value: school.faculty.teaching, color: PALETTE.pink },
    { label: "Lab Assistants", value: school.faculty.labAssistants, color: PALETTE.darkRed },
    { label: "Visiting", value: school.faculty.visiting, color: PALETTE.gold },
  ];
  const split = school.productivity.length > 12;
  const half = Math.ceil(school.productivity.length / 2);
  const blocks = split
    ? [school.productivity.slice(0, half), school.productivity.slice(half)]
    : [school.productivity];

  return (
    <>
      <At
        box={DATA.wordmark}
        style={{
          font: `700 ${px(TYPE.data.wordmark)}px ${FONT_STACKS.wordmark}`,
          color: "#000",
          textAlign: "center",
          whiteSpace: "nowrap",
        }}
      >
        Monthly Report
      </At>
      <At
        box={DATA.tag}
        style={{
          background: css(PALETTE.redOrange),
          color: "#fff",
          font: `700 ${px(tagSize(school.tagLabel))}px ${FONT_STACKS.display}`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          whiteSpace: "nowrap",
        }}
      >
        {school.tagLabel}
      </At>

      {!school.submitted ? (
        <At
          box={{ x: 420, y: 380, w: 1080, h: 280 }}
          style={{
            background: css(PALETTE.cardGrey),
            borderRadius: 16,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 20,
            padding: 40,
            textAlign: "center",
          }}
        >
          <div style={{ font: `700 54px ${FONT_STACKS.display}`, color: css(PALETTE.brandRed) }}>
            Awaiting submission
          </div>
          <div
            style={{
              font: `400 ${px(TYPE.data.notice)}px ${FONT_STACKS.body}`,
              color: css(PALETTE.mutedInk),
            }}
          >
            {school.memberCodes.join(", ")} had not filed a monthly report when this deck was
            exported.
          </div>
        </At>
      ) : (
        <>
          <At
            box={DATA.deliveryCard}
            style={{ background: "#fff", borderRadius: 8, boxShadow: CARD_SHADOW }}
          />
          <At
            box={DATA.deliveryHeading}
            style={{
              color: css(PALETTE.brightRed),
              font: `700 ${px(TYPE.data.sectionHeading)}px ${FONT_STACKS.display}`,
              textAlign: "center",
              textDecoration: "underline",
            }}
          >
            Academic Delivery
          </At>

          {DATA.barRows.map((y, i) => (
            <div key={BAR_LABELS[i]}>
              <At
                box={{ x: DATA.bar.x - 4, y: y + DATA.barLabelDy, w: DATA.bar.w + 60, h: 30 }}
                style={{
                  font: `700 ${px(TYPE.data.barLabel)}px ${FONT_STACKS.serif}`,
                  color: css(PALETTE.inkNavy),
                  display: "flex",
                  alignItems: "center",
                }}
              >
                {BAR_LABELS[i]}
              </At>
              <At
                box={{ x: DATA.bar.x, y, w: DATA.bar.w, h: DATA.bar.h }}
                style={{ background: css(PALETTE.brightRed), borderRadius: 999 }}
              />
              <At
                box={{
                  x: DATA.bar.x,
                  y,
                  w: Math.max(DATA.bar.h, (DATA.bar.w * values[i]) / 100),
                  h: DATA.bar.h,
                }}
                style={{ background: css(PALETTE.orange), borderRadius: 999 }}
              />
              <At
                box={{ x: DATA.bar.x + DATA.barPctDx, y: y - 10, w: 100, h: 42 }}
                style={{
                  font: `700 ${px(TYPE.data.barPct)}px ${FONT_STACKS.serif}`,
                  color: css(PALETTE.inkNavy),
                  display: "flex",
                  alignItems: "center",
                }}
              >
                {values[i]}%
              </At>
            </div>
          ))}

          <At
            box={DATA.totalStudentsCard}
            style={{ background: "#fff", borderRadius: 8, boxShadow: CARD_SHADOW }}
          />
          <At
            box={DATA.totalStudentsLabel}
            style={{
              color: css(PALETTE.brandRed),
              font: `700 ${px(TYPE.data.totalLabel)}px ${FONT_STACKS.serif}`,
              textAlign: "center",
              letterSpacing: 1,
            }}
          >
            TOTAL STUDENTS
          </At>
          <At
            box={DATA.totalStudentsValue}
            style={{
              color: css(PALETTE.inkNavy),
              font: `700 ${px(TYPE.data.totalValue)}px ${FONT_STACKS.serif}`,
              textAlign: "center",
              lineHeight: 1.1,
            }}
          >
            {school.students.totalDisplay}
          </At>
          <At
            box={DATA.totalStudentsPill}
            style={{ background: css(PALETTE.brightRed), borderRadius: 999 }}
          />

          <At
            box={DATA.chartCard}
            style={{ background: "#fff", borderRadius: 6, boxShadow: CARD_SHADOW }}
          />

          {[
            {
              pct: school.productivityAverage.previous,
              label: `${deck.previousLabel} Productivity`,
              color: PALETTE.brightRed,
            },
            {
              pct: school.productivityAverage.current,
              label: `${deck.currentLabel} Productivity`,
              color: PALETTE.black,
            },
          ].map((entry, i) => (
            <div key={entry.label}>
              <At
                box={{ ...DATA.legendPct, x: DATA.legendPct.x + i * DATA.legendGap }}
                style={{
                  font: `700 ${px(TYPE.data.productivityPct)}px ${FONT_STACKS.accent}`,
                  color: css(entry.color),
                  textAlign: "center",
                }}
              >
                {entry.pct}%
              </At>
              <At
                box={{ ...DATA.legendLabel, x: DATA.legendLabel.x + i * DATA.legendGap }}
                style={{
                  font: `700 ${px(TYPE.data.chartHeader)}px ${FONT_STACKS.serif}`,
                  color: css(PALETTE.inkNavy),
                  textAlign: "center",
                }}
              >
                <span style={{ color: css(entry.color) }}>●</span> {entry.label}
              </At>
            </div>
          ))}

          <At box={DATA.chart}>
            {school.productivity.length > 0 ? (
              <LineChart
                w={DATA.chart.w}
                h={DATA.chart.h}
                labelSize={px(TYPE.data.chartAxis)}
                labels={school.productivity.map((r) => r.facultyName)}
                series={[
                  {
                    name: deck.previousLabel,
                    values: school.productivity.map((r) => r.previousPct),
                    color: PALETTE.redOrange,
                  },
                  {
                    name: deck.currentLabel,
                    values: school.productivity.map((r) => r.currentPct),
                    color: PALETTE.black,
                  },
                ]}
              />
            ) : (
              <div
                style={{
                  height: "100%",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: css(PALETTE.mutedInk),
                  font: `italic 400 24px ${FONT_STACKS.body}`,
                }}
              >
                No faculty rows filed for this month.
              </div>
            )}
          </At>

          {school.productivity.length > 0
            ? blocks.map((block, index) => {
                const blockW = split ? DATA.chartTable.w / 2 - 6 : DATA.chartTable.w;
                const offset = split ? index * half : 0;
                return (
                  <At
                    key={index}
                    box={{
                      x: DATA.chartTable.x + index * (blockW + 12),
                      y: DATA.chartTable.y,
                      w: blockW,
                      h: DATA.chartTable.h,
                    }}
                  >
                    <RedTable
                      colWidths={[44, 140, 160, 52, 100, 100]}
                      headers={[
                        "Sr No",
                        "Faculty Name",
                        "Designation",
                        "School",
                        `${deck.previousLabel} Productivity`,
                        `${deck.currentLabel} Productivity`,
                      ]}
                      rows={block.map((r, i) => [
                        offset + i + 1,
                        r.facultyName,
                        r.designation,
                        r.schoolCode,
                        `${r.previousPct}%`,
                        `${r.currentPct}%`,
                      ])}
                      total={
                        index === blocks.length - 1
                          ? [
                              "",
                              "",
                              "",
                              "",
                              `${school.productivityAverage.previous}%`,
                              `${school.productivityAverage.current}%`,
                            ]
                          : undefined
                      }
                      fontSize={px(split ? TYPE.data.tableTight : TYPE.data.table)}
                    />
                  </At>
                );
              })
            : null}

          {gauges.map((g, i) => (
            <div key={g.label}>
              <At
                box={DATA.gaugeCards[i]!}
                style={{ background: "#fff", borderRadius: 10, boxShadow: CARD_SHADOW }}
              />
              <At
                box={{
                  x: DATA.gaugeCards[i]!.x + DATA.gaugeArc.dx,
                  y: DATA.gaugeCards[i]!.y + DATA.gaugeArc.dy,
                  w: DATA.gaugeArc.w,
                  h: DATA.gaugeArc.h,
                }}
              >
                <Gauge size={DATA.gaugeArc.w} pct={share(g.value)} color={g.color} />
              </At>
              <At
                box={{
                  x: DATA.gaugeCards[i]!.x + DATA.gaugeCaption.dx,
                  y: DATA.gaugeCards[i]!.y + DATA.gaugeCaption.dy,
                  w: DATA.gaugeCaption.w,
                  h: DATA.gaugeCaption.h,
                }}
                style={{
                  font: `700 ${px(TYPE.data.gaugeCaption)}px ${FONT_STACKS.serif}`,
                  color: css(PALETTE.inkNavy),
                  textAlign: "center",
                  lineHeight: 1.35,
                }}
              >
                {g.label} -<br />
                {g.value} ({share(g.value)}%)
              </At>
            </div>
          ))}

          <At
            box={DATA.facultyCard}
            style={{ background: "#fff", borderRadius: 6, boxShadow: CARD_SHADOW }}
          />
          <At
            box={DATA.facultyHeading}
            style={{
              color: css(PALETTE.brightRed),
              font: `700 ${px(TYPE.data.facultyHeading)}px ${FONT_STACKS.display}`,
              textAlign: "center",
              textDecoration: "underline",
            }}
          >
            Faculty Details
          </At>
          <At box={{ ...DATA.donut, h: DATA.donut.w }}>
            <Donut
              size={DATA.donut.w}
              values={legend.map((l) => l.value)}
              colors={legend.map((l) => l.color)}
            />
          </At>
          {legend.map((entry, i) => (
            <At
              key={entry.label}
              box={{
                x: DATA.legend.x,
                y: DATA.legend.y + i * DATA.legendRowH,
                w: DATA.legend.w,
                h: DATA.legendRowH,
              }}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 22,
                borderBottom: `1px solid ${css(PALETTE.gridLine)}`,
                font: `700 ${px(TYPE.data.legend)}px ${FONT_STACKS.serif}`,
                color: css(PALETTE.inkNavy),
              }}
            >
              <span
                style={{ width: 22, height: 22, background: css(entry.color), display: "inline-block" }}
              />
              <span>
                {entry.label} - {entry.value}
              </span>
            </At>
          ))}
        </>
      )}
    </>
  );
}

function SchoolNarrativeSlide({ school }: { school: SchoolSlide }) {
  const { dots } = NARRATIVE;
  const heading = (size: number) =>
    `700 ${px(size)}px ${FONT_STACKS.narrativeHeading}` as const;

  return (
    <>
      <At box={NARRATIVE.panel} style={{ background: css(PALETTE.brandRed) }} />

      {Array.from({ length: dots.rows * dots.cols }, (_, i) => (
        <At
          key={i}
          box={{
            x: dots.x + (i % dots.cols) * dots.gap,
            y: dots.y + Math.floor(i / dots.cols) * dots.gap,
            w: dots.r * 2,
            h: dots.r * 2,
          }}
          style={{ background: css(PALETTE.darkGreen), borderRadius: "50%" }}
        />
      ))}

      <At
        box={NARRATIVE.focusHeading}
        style={{
          font: heading(TYPE.narrative.focusHeading),
          color: css(PALETTE.darkGreen),
          lineHeight: 1.1,
        }}
      >
        Focus areas and planning for upcom
        <span style={{ background: css(PALETTE.coral) }}>ing month</span>
      </At>
      <At
        box={NARRATIVE.focusBody}
        style={{
          font: `400 ${px(TYPE.narrative.body)}px ${FONT_STACKS.narrativeBody}`,
          color: css(PALETTE.darkGreen),
          lineHeight: 1.35,
        }}
      >
        {school.narrative.focusAreas || "—"}
      </At>

      <At
        box={NARRATIVE.wipHeading}
        style={{ font: heading(TYPE.narrative.wipHeading), color: css(PALETTE.darkGreen) }}
      >
        Work in <span style={{ background: css(PALETTE.coral) }}>Progress</span>
      </At>
      <At box={NARRATIVE.wipBody}>
        <Bullets
          items={school.narrative.workInProgress}
          color={css(PALETTE.darkGreen)}
          size={px(TYPE.narrative.wipBody)}
        />
      </At>

      <At
        box={NARRATIVE.challengesHeading}
        style={{ font: heading(TYPE.narrative.panelHeading), color: "#fff", textDecoration: "underline" }}
      >
        Challenges
      </At>
      <At box={NARRATIVE.challengesBody}>
        <Bullets
          items={school.narrative.challenges}
          color="#fff"
          size={px(TYPE.narrative.panelBody)}
        />
      </At>

      <At box={NARRATIVE.rule} style={{ background: "#F6A79F" }} />

      <At
        box={NARRATIVE.suggestionsHeading}
        style={{ font: heading(TYPE.narrative.panelHeading), color: "#fff", textDecoration: "underline" }}
      >
        Suggestions
      </At>
      <At box={NARRATIVE.suggestionsBody}>
        <Bullets
          items={school.narrative.suggestions}
          color="#fff"
          size={px(TYPE.narrative.panelBody)}
        />
      </At>
    </>
  );
}

function Bullets({ items, color, size }: { items: string[]; color: string; size: number }) {
  const font = `400 ${size}px ${FONT_STACKS.narrativeBody}`;
  if (items.length === 0) {
    return <div style={{ color, font }}>—</div>;
  }
  return (
    <ul style={{ margin: 0, paddingLeft: 34, color, font, lineHeight: 1.3 }}>
      {items.map((item, i) => (
        <li key={i} style={{ marginBottom: 12 }}>
          {item}
        </li>
      ))}
    </ul>
  );
}

function RedTable({
  headers,
  rows,
  total,
  fontSize,
  colWidths,
}: {
  headers: string[];
  rows: (string | number)[][];
  total?: (string | number)[];
  fontSize: number;
  /** Relative column weights, matching the .pptx table's own proportions. */
  colWidths?: number[];
}) {
  const weightTotal = colWidths?.reduce((a, b) => a + b, 0) ?? 0;
  const cell = { border: "1px solid #3A3A3A", padding: "1px 3px", textAlign: "center" as const };
  return (
    <table
      style={{
        width: "100%",
        borderCollapse: "collapse",
        fontSize,
        lineHeight: 1.15,
        fontFamily: FONT_STACKS.body,
        background: "#fff",
      }}
    >
      <thead>
        <tr>
          {headers.map((h, i) => (
            <th
              key={h}
              style={{
                ...cell,
                background: css(PALETTE.brandRed),
                color: "#fff",
                fontWeight: 700,
                ...(colWidths ? { width: `${(colWidths[i]! / weightTotal) * 100}%` } : {}),
              }}
            >
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row, i) => (
          <tr key={i}>
            {row.map((c, j) => (
              <td key={j} style={{ ...cell, color: css(PALETTE.inkNavy) }}>
                {c}
              </td>
            ))}
          </tr>
        ))}
        {total ? (
          <tr>
            {total.map((c, j) => (
              <td
                key={j}
                style={{ ...cell, background: css(PALETTE.brightRed), color: "#fff", fontWeight: 700 }}
              >
                {c}
              </td>
            ))}
          </tr>
        ) : null}
      </tbody>
    </table>
  );
}
