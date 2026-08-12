import {
  CaretSortIcon,
  ChevronDownIcon,
  ChevronUpIcon,
} from "@radix-ui/react-icons";
import { Box, Container, Flex, Heading, Table } from "@radix-ui/themes";
import { useMemo, useState } from "react";
import { getPlayerDisplayName } from "../data/playerNames";
import leagueTable from "../data/stats/leagueTable.json";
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

export function LeagueTablePage() {
  const [sortColumn, setSortColumn] = useState<SortColumn>("rank");
  const [sortDirection, setSortDirection] = useState<SortDirection>("asc");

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

  return (
    <Container size="2" px="4" py="5">
      <Heading as="h1" size="7" mb="4">
        Ligatabell
      </Heading>
      <Box overflowX="auto">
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
              <Table.Row key={row.userId}>
                <Table.RowHeaderCell>{row.rank}</Table.RowHeaderCell>
                <Table.Cell>{row.displayName}</Table.Cell>
                <Table.Cell justify="end">{row.totalPoints}</Table.Cell>
                <Table.Cell justify="end">{row.fulltreffer}</Table.Cell>
              </Table.Row>
            ))}
          </Table.Body>
        </Table.Root>
      </Box>
    </Container>
  );
}
