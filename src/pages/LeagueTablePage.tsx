import { ResponsiveBar } from "@nivo/bar";
import {
  CaretSortIcon,
  ChevronDownIcon,
  ChevronUpIcon,
} from "@radix-ui/react-icons";
import { Box, Flex, Table, Text } from "@radix-ui/themes";
import { useMemo, useState } from "react";
import { useIdentity } from "../components/IdentityProvider/IdentityProvider";
import { StatCard, type StatCardSide } from "../components/StatCard/StatCard";
import { useTheme } from "../components/ThemeProvider/ThemeProvider";
import { getPlayerDisplayName } from "../data/playerNames";
import leagueTable from "../data/stats/leagueTable.json";
import { getEmphasisColors } from "../theme/nivoPalette";
import { nivoTheme } from "../theme/nivoTheme";
import type { LeagueTableRow } from "../types/stats/leagueTable";
import styles from "./LeagueTablePage.module.css";

type DisplayRow = LeagueTableRow & { displayName: string };

const displayRows: DisplayRow[] = (leagueTable as LeagueTableRow[]).map(
  (row) => ({
    ...row,
    displayName: getPlayerDisplayName(row.userId, row.userName),
  }),
);

type SortColumn = "rank" | "displayName" | "totalPoints" | "fulltreffer";
type SortDirection = "asc" | "desc";

const DEFAULT_DIRECTION: Record<SortColumn, SortDirection> = {
  rank: "asc",
  displayName: "asc",
  totalPoints: "desc",
  fulltreffer: "desc",
};

function compareRows(a: DisplayRow, b: DisplayRow, column: SortColumn): number {
  if (column === "displayName") {
    return a.displayName.localeCompare(b.displayName, "no");
  }
  return a[column] - b[column];
}

interface SortButtonProps {
  label: string;
  active: boolean;
  direction: SortDirection;
  align?: "end";
  onClick: () => void;
}

function SortButton({
  label,
  active,
  direction,
  align,
  onClick,
}: SortButtonProps) {
  return (
    <Flex
      asChild
      align="center"
      gap="1"
      justify={align === "end" ? "end" : "start"}
      width="100%"
    >
      <button type="button" className={styles.resetButton} onClick={onClick}>
        {label}
        {active ? (
          direction === "asc" ? (
            <ChevronUpIcon />
          ) : (
            <ChevronDownIcon />
          )
        ) : (
          <CaretSortIcon className={styles.sortIconInactive} />
        )}
      </button>
    </Flex>
  );
}

function ariaSortFor(
  column: SortColumn,
  sortColumn: SortColumn,
  sortDirection: SortDirection,
): "ascending" | "descending" | "none" {
  if (column !== sortColumn) {
    return "none";
  }
  return sortDirection === "asc" ? "ascending" : "descending";
}

function pointsSpread(rows: DisplayRow[]): number {
  const points = rows.map((row) => row.totalPoints);
  return Math.max(...points) - Math.min(...points);
}

function topFulltrefferRow(rows: DisplayRow[]): DisplayRow {
  return rows.reduce((best, row) =>
    row.fulltreffer > best.fulltreffer ? row : best,
  );
}

export function LeagueTablePage() {
  const [flipped, setFlipped] = useState(false);
  const [sortColumn, setSortColumn] = useState<SortColumn>("rank");
  const [sortDirection, setSortDirection] = useState<SortDirection>("asc");
  const { theme } = useTheme();
  const { selectedUserId } = useIdentity();

  const sortedRows = useMemo(() => {
    const directionMultiplier = sortDirection === "asc" ? 1 : -1;
    return [...displayRows].sort(
      (a, b) => compareRows(a, b, sortColumn) * directionMultiplier,
    );
  }, [sortColumn, sortDirection]);

  function handleSort(column: SortColumn) {
    if (column === sortColumn) {
      setSortDirection((direction) => (direction === "asc" ? "desc" : "asc"));
    } else {
      setSortColumn(column);
      setSortDirection(DEFAULT_DIRECTION[column]);
    }
  }

  const emphasis = getEmphasisColors(theme);
  const spread = pointsSpread(displayRows);
  const topFulltreffer = topFulltrefferRow(displayRows);

  const chartData = [...displayRows]
    .sort((a, b) => a.totalPoints - b.totalPoints)
    .map((row) => ({
      player: row.displayName,
      points: row.totalPoints,
      isYou: row.userId === selectedUserId ? 1 : 0,
    }));

  const front: StatCardSide = {
    preheader: "Sluttstilling",
    header: "Ligatabell",
    description: "Poengsum for alle 12 deltakere i Garmannstun VM-tipping.",
    footer: (
      <Text size="1" color="gray">
        {spread} poeng skiller 1. og 12. plass.
      </Text>
    ),
    children: (
      <Box height="100%" minHeight="280px">
        <ResponsiveBar
          data={chartData}
          keys={["points"]}
          indexBy="player"
          layout="horizontal"
          margin={{ top: 8, right: 32, bottom: 24, left: 110 }}
          padding={0.35}
          borderRadius={4}
          colors={(bar) =>
            bar.data.isYou === 1 ? emphasis.accent : emphasis.muted
          }
          theme={nivoTheme}
          enableGridX
          enableGridY={false}
          axisLeft={{ tickSize: 0 }}
          axisBottom={{ tickValues: 4 }}
          label={(bar) => (bar.data.isYou === 1 ? String(bar.value) : "")}
          labelPosition="end"
          role="img"
          ariaLabel="Poengsum per deltaker"
        />
      </Box>
    ),
  };

  const back: StatCardSide = {
    preheader: "Full tabell",
    header: "Ligatabell",
    description: "Sorter etter plass, spiller, poeng eller fulltreffere.",
    footer: (
      <Text size="1" color="gray">
        Flest fulltreffere: {topFulltreffer.displayName} (
        {topFulltreffer.fulltreffer} stk).
      </Text>
    ),
    children: (
      <Box overflowX="auto" width="100%">
        <Table.Root variant="surface" style={{ width: "100%" }}>
          <Table.Header>
            <Table.Row>
              <Table.ColumnHeaderCell
                aria-sort={ariaSortFor("rank", sortColumn, sortDirection)}
              >
                <SortButton
                  label="Plass"
                  active={sortColumn === "rank"}
                  direction={sortDirection}
                  onClick={() => handleSort("rank")}
                />
              </Table.ColumnHeaderCell>
              <Table.ColumnHeaderCell
                aria-sort={ariaSortFor(
                  "displayName",
                  sortColumn,
                  sortDirection,
                )}
              >
                <SortButton
                  label="Spiller"
                  active={sortColumn === "displayName"}
                  direction={sortDirection}
                  onClick={() => handleSort("displayName")}
                />
              </Table.ColumnHeaderCell>
              <Table.ColumnHeaderCell
                justify="end"
                aria-sort={ariaSortFor(
                  "totalPoints",
                  sortColumn,
                  sortDirection,
                )}
              >
                <SortButton
                  label="Poeng"
                  active={sortColumn === "totalPoints"}
                  direction={sortDirection}
                  align="end"
                  onClick={() => handleSort("totalPoints")}
                />
              </Table.ColumnHeaderCell>
              <Table.ColumnHeaderCell
                justify="end"
                aria-sort={ariaSortFor(
                  "fulltreffer",
                  sortColumn,
                  sortDirection,
                )}
              >
                <SortButton
                  label="Fulltreffere"
                  active={sortColumn === "fulltreffer"}
                  direction={sortDirection}
                  align="end"
                  onClick={() => handleSort("fulltreffer")}
                />
              </Table.ColumnHeaderCell>
            </Table.Row>
          </Table.Header>
          <Table.Body>
            {sortedRows.map((row) => (
              <Table.Row
                key={row.userId}
                className={styles.row}
                data-own-row={row.userId === selectedUserId}
              >
                <Table.RowHeaderCell>{row.rank}</Table.RowHeaderCell>
                <Table.Cell>{row.displayName}</Table.Cell>
                <Table.Cell justify="end">{row.totalPoints}</Table.Cell>
                <Table.Cell justify="end">{row.fulltreffer}</Table.Cell>
              </Table.Row>
            ))}
          </Table.Body>
        </Table.Root>
      </Box>
    ),
  };

  return (
    <StatCard
      front={front}
      back={back}
      flipped={flipped}
      onFlip={() => setFlipped((value) => !value)}
    />
  );
}
