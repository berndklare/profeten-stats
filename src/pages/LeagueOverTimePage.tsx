import {
  CaretSortIcon,
  ChevronDownIcon,
  ChevronUpIcon,
} from "@radix-ui/react-icons";
import { Box, Flex, Table } from "@radix-ui/themes";
import { useEffect, useMemo, useState } from "react";
import { useIdentity } from "../components/IdentityProvider/IdentityProvider";
import { LeagueBumpChart } from "../components/LeagueBumpChart/LeagueBumpChart";
import { RoundScrubber } from "../components/RoundScrubber/RoundScrubber";
import { StatCard, type StatCardSide } from "../components/StatCard/StatCard";
import { ROSTER } from "../data/roster";
import overTimeData from "../data/stats/leagueTableOverTime.json";
import type {
  LeagueTableOverTimeData,
  OverTimeStanding,
} from "../types/stats/leagueTableOverTime";
import styles from "./LeagueOverTimePage.module.css";

const { matches, standings } = overTimeData as LeagueTableOverTimeData;

const DISPLAY_NAME_BY_USER_ID = new Map(
  ROSTER.map((entry) => [entry.userId, entry.displayName]),
);

const STANDINGS_BY_MATCH = new Map<number, OverTimeStanding[]>();
for (const row of standings) {
  const rows = STANDINGS_BY_MATCH.get(row.matchNumber) ?? [];
  rows.push(row);
  STANDINGS_BY_MATCH.set(row.matchNumber, rows);
}

const LAST_MATCH_NUMBER = matches.length;
const PLAY_INTERVAL_MS = 350;

type DisplayRow = OverTimeStanding & { displayName: string };
type SortColumn = "cumulativePoints" | "fulltreffer";
type SortDirection = "asc" | "desc";

const DEFAULT_DIRECTION: Record<SortColumn, SortDirection> = {
  cumulativePoints: "desc",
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

export function LeagueOverTimePage() {
  const [flipped, setFlipped] = useState(false);
  const [matchNumber, setMatchNumber] = useState(1);
  const [isPlaying, setIsPlaying] = useState(true);
  const [sortColumn, setSortColumn] = useState<SortColumn | null>(null);
  const [sortDirection, setSortDirection] = useState<SortDirection>("asc");
  const { selectedUserId } = useIdentity();

  useEffect(() => {
    if (!isPlaying) {
      return;
    }
    const interval = window.setInterval(() => {
      setMatchNumber((current) => {
        if (current >= LAST_MATCH_NUMBER) {
          setIsPlaying(false);
          return current;
        }
        return current + 1;
      });
    }, PLAY_INTERVAL_MS);
    return () => window.clearInterval(interval);
  }, [isPlaying]);

  const currentMatch = matches[matchNumber - 1];

  const displayRows: DisplayRow[] = useMemo(() => {
    const rows = STANDINGS_BY_MATCH.get(matchNumber) ?? [];
    return rows
      .map((row) => ({
        ...row,
        displayName: DISPLAY_NAME_BY_USER_ID.get(row.userId) ?? "",
      }))
      .sort((a, b) => a.rank - b.rank);
  }, [matchNumber]);

  const sortedRows = useMemo(() => {
    if (sortColumn === null) {
      return displayRows;
    }
    const directionMultiplier = sortDirection === "asc" ? 1 : -1;
    return [...displayRows].sort(
      (a, b) => compareRows(a, b, sortColumn) * directionMultiplier,
    );
  }, [displayRows, sortColumn, sortDirection]);

  function handleSort(column: SortColumn) {
    if (column === sortColumn) {
      setSortDirection((direction) => (direction === "asc" ? "desc" : "asc"));
    } else {
      setSortColumn(column);
      setSortDirection(DEFAULT_DIRECTION[column]);
    }
  }

  function handleScrub(value: number) {
    setIsPlaying(false);
    setMatchNumber(value);
  }

  function handleTogglePlay() {
    if (!isPlaying && matchNumber >= LAST_MATCH_NUMBER) {
      setMatchNumber(1);
    }
    setIsPlaying((playing) => !playing);
  }

  const caption = currentMatch
    ? `Kamp ${matchNumber} av ${LAST_MATCH_NUMBER} — ${currentMatch.homeCode}–${currentMatch.awayCode} (${currentMatch.label})`
    : "";

  const front: StatCardSide = {
    preheader: "Utvikling",
    header: "Tabell over tid",
    description: "Se hvordan ligatabellen endret seg kamp for kamp.",
    footer: (
      <RoundScrubber
        value={matchNumber}
        max={LAST_MATCH_NUMBER}
        playing={isPlaying}
        onChange={handleScrub}
        onTogglePlay={handleTogglePlay}
        label={caption}
      />
    ),
    children: (
      <LeagueBumpChart
        standings={standings}
        players={ROSTER}
        upToMatchNumber={matchNumber}
        isActive={(userId) => userId === selectedUserId}
        ariaLabel="Utvikling i ligatabellen"
      />
    ),
  };

  const back: StatCardSide = {
    preheader: "Stillingen da",
    header: "Tabell over tid",
    description: "Sorter etter poeng eller fulltreffere.",
    footer: (
      <RoundScrubber
        value={matchNumber}
        max={LAST_MATCH_NUMBER}
        playing={isPlaying}
        onChange={handleScrub}
        onTogglePlay={handleTogglePlay}
        label={caption}
      />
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
                  "cumulativePoints",
                  sortColumn,
                  sortDirection,
                )}
              >
                <SortButton
                  label="Poeng"
                  active={sortColumn === "cumulativePoints"}
                  direction={sortDirection}
                  align="end"
                  onClick={() => handleSort("cumulativePoints")}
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
                <Table.Cell justify="end">{row.cumulativePoints}</Table.Cell>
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
