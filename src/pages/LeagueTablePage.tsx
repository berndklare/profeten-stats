import {
  CaretSortIcon,
  ChevronDownIcon,
  ChevronUpIcon,
} from "@radix-ui/react-icons";
import { Box, Flex, Table, Text } from "@radix-ui/themes";
import { useMemo, useState } from "react";
import { useIdentity } from "../components/IdentityProvider/IdentityProvider";
import { RankedBarChart } from "../components/RankedBarChart/RankedBarChart";
import { StatCard, type StatCardSide } from "../components/StatCard/StatCard";
import { getPlayerDisplayName, getPlayerShortName } from "../data/playerNames";
import leagueTable from "../data/stats/leagueTable.json";
import type { LeagueTableRow } from "../types/stats/leagueTable";
import styles from "./LeagueTablePage.module.css";

type DisplayRow = LeagueTableRow & { displayName: string; shortName: string };

const displayRows: DisplayRow[] = (leagueTable as LeagueTableRow[]).map(
  (row) => ({
    ...row,
    displayName: getPlayerDisplayName(row.userId, row.userName),
    shortName: getPlayerShortName(row.userId, row.userName),
  }),
);

type SortColumn = "totalPoints" | "fulltreffer";
type SortDirection = "asc" | "desc";

const DEFAULT_DIRECTION: Record<SortColumn, SortDirection> = {
  totalPoints: "desc",
  fulltreffer: "desc",
};

function compareRows(a: DisplayRow, b: DisplayRow, column: SortColumn): number {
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
  sortColumn: SortColumn | null,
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
  const [sortColumn, setSortColumn] = useState<SortColumn | null>(null);
  const [sortDirection, setSortDirection] = useState<SortDirection>("asc");
  const { selectedUserId } = useIdentity();

  const sortedRows = useMemo(() => {
    if (sortColumn === null) {
      return displayRows;
    }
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

  const spread = pointsSpread(displayRows);
  const topFulltreffer = topFulltrefferRow(displayRows);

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
      <RankedBarChart
        items={displayRows}
        getValue={(row) => row.totalPoints}
        getLabel={(row) => row.shortName}
        isActive={(row) => row.userId === selectedUserId}
        ariaLabel="Poengsum per deltaker"
      />
    ),
  };

  const back: StatCardSide = {
    preheader: "Full tabell",
    header: "Ligatabell",
    description: "Sorter etter poeng eller fulltreffere.",
    footer: (
      <Text size="1" color="gray">
        Flest fulltreffere: {topFulltreffer.displayName} (
        {topFulltreffer.fulltreffer} stk).
      </Text>
    ),
    children: (
      <Box overflowX="auto" width="100%">
        <Table.Root variant="ghost" size="1" style={{ width: "100%" }}>
          <Table.Header>
            <Table.Row>
              <Table.ColumnHeaderCell>Plass</Table.ColumnHeaderCell>
              <Table.ColumnHeaderCell>Spiller</Table.ColumnHeaderCell>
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
