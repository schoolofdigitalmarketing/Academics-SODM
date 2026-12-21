import type { CSSProperties, ReactNode } from "react";

import type { Box } from "@/lib/deck/layout";
import { FONT_STACKS } from "@/lib/deck/theme";

/** One 16:9 slide, scaled to its container but laid out in 1920x1080 units. */
export function SlideFrame({
  children,
  label,
  background = "#ffffff",
}: {
  children: ReactNode;
  label: string;
  background?: string;
}) {
  return (
    <figure className="m-0 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="deck-slide" style={{ background }}>
        <div className="deck-canvas" style={{ fontFamily: FONT_STACKS.body }}>
          {children}
        </div>
      </div>
      <figcaption className="border-t border-slate-100 px-4 py-2 text-xs text-slate-500">
        {label}
      </figcaption>
    </figure>
  );
}

/** Absolutely positions a child using the shared layout boxes. */
export function At({
  box,
  children,
  style,
}: {
  box: Box;
  children?: ReactNode;
  style?: CSSProperties;
}) {
  return (
    <div
      style={{
        position: "absolute",
        left: box.x,
        top: box.y,
        width: box.w,
        height: box.h,
        ...style,
      }}
    >
      {children}
    </div>
  );
}
