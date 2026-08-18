import type { ComponentType } from "react";
import { AccumulatedPointsPage } from "../pages/AccumulatedPointsPage";
import { ComingSoonPage } from "../pages/ComingSoonPage";
import { LeagueOverTimePage } from "../pages/LeagueOverTimePage";
import { LeagueTablePage } from "../pages/LeagueTablePage";
import { OvertimeLossesPage } from "../pages/OvertimeLossesPage";

export interface StatPage {
  slug: string;
  titleNo: string;
  Component: ComponentType;
}

export const STAT_PAGES: StatPage[] = [
  { slug: "ligatabell", titleNo: "Ligatabell", Component: LeagueTablePage },
  {
    slug: "tabell-over-tid",
    titleNo: "Tabell over tid",
    Component: LeagueOverTimePage,
  },
  {
    slug: "poengutvikling",
    titleNo: "Poengutvikling",
    Component: AccumulatedPointsPage,
  },
  {
    slug: "tilleggstid",
    titleNo: "Poeng tapt i overtid",
    Component: OvertimeLossesPage,
  },
  { slug: "kommer-snart", titleNo: "Kommer snart", Component: ComingSoonPage },
];

export type NavigationDirection = "prev" | "next";

export function getFirstStatPage(): StatPage {
  const page = STAT_PAGES[0];
  if (!page) {
    throw new Error("STAT_PAGES must contain at least one page");
  }
  return page;
}

export function getStatIndex(slug: string): number {
  return STAT_PAGES.findIndex((page) => page.slug === slug);
}

export function getStatPageBySlug(slug: string): StatPage | undefined {
  return STAT_PAGES.find((page) => page.slug === slug);
}

export function getAdjacentSlug(
  slug: string,
  direction: NavigationDirection,
): string {
  const currentIndex = getStatIndex(slug);
  const baseIndex = currentIndex === -1 ? 0 : currentIndex;
  const offset = direction === "next" ? 1 : -1;
  const nextIndex =
    (baseIndex + offset + STAT_PAGES.length) % STAT_PAGES.length;
  const page = STAT_PAGES[nextIndex];
  if (!page) {
    throw new Error(`No stat page at index ${nextIndex}`);
  }
  return page.slug;
}
