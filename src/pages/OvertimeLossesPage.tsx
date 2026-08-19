import {
  CaretSortIcon,
  ChevronDownIcon,
  ChevronUpIcon,
} from "@radix-ui/react-icons";
import { Box, Flex, Table, Text } from "@radix-ui/themes";
import { useMemo, useState } from "react";
import { OvertimeGoalTimeline } from "../components/OvertimeGoalTimeline/OvertimeGoalTimeline";
import { useIdentity } from "../components/IdentityProvider/IdentityProvider";
import {
  RankedBarChart,
  type RankedBarSegment,
} from "../components/RankedBarChart/RankedBarChart";
import { StatCard, type StatCardSide } from "../components/StatCard/StatCard";
import { ROSTER } from "../data/roster";
import overtimeLossesData from "../data/stats/overtimeLosses.json";
import type {
  OvertimeLossDetailRow,
  OvertimeLossesData,
  OvertimeLossSummaryRow,
  PredictionResultType,
} from "../types/stats/overtimeLosses";
import styles from "./OvertimeLossesPage.module.css";

const { summary, detail, affectedMatches } = overtimeLossesData as OvertimeLossesData;

const DISPLAY_NAME_BY_USER_ID = new Map(
  ROSTER.map((entry) => [entry.userId, entry.displayName]),
);

const SHORT_NAME_BY_USER_ID = new Map(
  ROSTER.map((entry) => [entry.userId, entry.shortName]),
);

const DETAIL_BY_MATCH_ID = new Map<number, OvertimeLossDetailRow[]>();
for (const row of detail) {
  const rows = DETAIL_BY_MATCH_ID.get(row.matchId) ?? [];
  rows.push(row);
  DETAIL_BY_MATCH_ID.set(row.matchId, rows);
}

const SORTED_MATCHES = [...affectedMatches].sort(
  (a, b) => a.matchNumber - b.matchNumber,
);

const MATCH_BY_ID = new Map(
  affectedMatches.map((match) => [match.matchId, match]),
);

const DETAIL_BY_USER_ID = new Map<number, OvertimeLossDetailRow[]>();
for (const row of detail) {
  const rows = DETAIL_BY_USER_ID.get(row.userId) ?? [];
  rows.push(row);
  DETAIL_BY_USER_ID.set(row.userId, rows);
}

const RESULT_TYPE_LABEL_NO: Record<PredictionResultType, string> = {
  correct: "Fulltreffer",
  partiallyCorrect: "Riktig utfall",
  incorrect: "Feil",
};

function segmentsForUser(userId: number): RankedBarSegment[] {
  const rows = DETAIL_BY_USER_ID.get(userId) ?? [];
  return rows.map((row) => {
    const match = MATCH_BY_ID.get(row.matchId);
    if (!match) {
      throw new Error(`Missing affected match ${row.matchId}`);
    }
    return {
      key: String(match.matchNumber).padStart(3, "0"),
      value: row.pointsLost,
      tooltip: (
        <Flex direction="column" gap="1">
          <Text size="1" weight="bold">
            {match.homeCode}–{match.awayCode} ({match.label})
          </Text>
          <Text size="1" color="gray">
            Stilling ved 90 min: {match.homeScoreAt90}–{match.awayScoreAt90} →
            Sluttresultat: {match.homeScoreFinal}–{match.awayScoreFinal}
          </Text>
          <Text size="1">
            −{row.pointsLost} poeng ({RESULT_TYPE_LABEL_NO[row.resultTypeAt90]} →{" "}
            {RESULT_TYPE_LABEL_NO[row.resultTypeFinal]})
          </Text>
        </Flex>
      ),
    };
  });
}

type DisplayRow = OvertimeLossSummaryRow & {
  displayName: string;
  shortName: string;
};
type SortColumn = "totalPointsLost" | "affectedMatchCount";
type SortDirection = "asc" | "desc";

const DEFAULT_DIRECTION: Record<SortColumn, SortDirection> = {
  totalPointsLost: "desc",
  affectedMatchCount: "desc",
};

const displayRows: DisplayRow[] = summary
  .map((row) => ({
    ...row,
    displayName: DISPLAY_NAME_BY_USER_ID.get(row.userId) ?? "",
    shortName: SHORT_NAME_BY_USER_ID.get(row.userId) ?? "",
  }))
  .sort((a, b) => {
    const diff = b.totalPointsLost - a.totalPointsLost;
    return diff !== 0 ? diff : a.userId - b.userId;
  });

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

export function OvertimeLossesPage() {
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

  const front: StatCardSide = {
    preheader: "Uheldig",
    header: "Poeng tapt i overtid",
    description:
      "Poeng spillerne tapte fordi et mål i tilleggstiden (etter 90 min i 2. omgang) endret utfallet. Hold over (eller trykk på) en del av søylen for å se hvilken kamp den gjelder.",
    children: (
      <RankedBarChart
        items={displayRows}
        getSegments={(row) => segmentsForUser(row.userId)}
        getLabel={(row) => row.shortName}
        isActive={(row) => row.userId === selectedUserId}
        ariaLabel="Poeng tapt i overtid per deltaker"
      />
    ),
  };

  const back: StatCardSide = {
    preheader: "Historien",
    header: "Poeng tapt i overtid",
    description: "Sorter etter poeng tapt eller antall kamper.",
    children: (
      <Flex direction="column" gap="4" width="100%">
        <Box overflowX="auto" width="100%">
          <Table.Root variant="ghost" size="1" style={{ width: "100%" }}>
            <Table.Header>
              <Table.Row>
                <Table.ColumnHeaderCell>Spiller</Table.ColumnHeaderCell>
                <Table.ColumnHeaderCell
                  justify="end"
                  aria-sort={ariaSortFor(
                    "totalPointsLost",
                    sortColumn,
                    sortDirection,
                  )}
                >
                  <SortButton
                    label="Poeng tapt"
                    active={sortColumn === "totalPointsLost"}
                    direction={sortDirection}
                    align="end"
                    onClick={() => handleSort("totalPointsLost")}
                  />
                </Table.ColumnHeaderCell>
                <Table.ColumnHeaderCell
                  justify="end"
                  aria-sort={ariaSortFor(
                    "affectedMatchCount",
                    sortColumn,
                    sortDirection,
                  )}
                >
                  <SortButton
                    label="Antall kamper"
                    active={sortColumn === "affectedMatchCount"}
                    direction={sortDirection}
                    align="end"
                    onClick={() => handleSort("affectedMatchCount")}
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
                  <Table.Cell>{row.displayName}</Table.Cell>
                  <Table.Cell justify="end">{row.totalPointsLost}</Table.Cell>
                  <Table.Cell justify="end">{row.affectedMatchCount}</Table.Cell>
                </Table.Row>
              ))}
            </Table.Body>
          </Table.Root>
        </Box>

        <Flex direction="column" gap="3" width="100%">
          {SORTED_MATCHES.map((match) => {
            const matchDetailRows = (DETAIL_BY_MATCH_ID.get(match.matchId) ?? [])
              .map((row) => ({
                ...row,
                displayName: DISPLAY_NAME_BY_USER_ID.get(row.userId) ?? "",
              }))
              .sort((a, b) => b.pointsLost - a.pointsLost);

            return (
              <Box key={match.matchId} className={styles.matchCard}>
                <Text as="p" size="1" color="gray" mb="2">
                  Kamp {match.matchNumber} av 104 — {match.homeCode}–
                  {match.awayCode} ({match.label})
                </Text>
                <Text as="p" size="2" mb="3">
                  Stilling ved 90 min:{" "}
                  <Text color="gray">
                    {match.homeScoreAt90}–{match.awayScoreAt90}
                  </Text>{" "}
                  →{" "}
                  <Text weight="bold" style={{ color: "var(--accent-11)" }}>
                    {match.homeScoreFinal}–{match.awayScoreFinal}
                  </Text>
                </Text>
                <OvertimeGoalTimeline
                  goals={match.goals}
                  homeCode={match.homeCode}
                  awayCode={match.awayCode}
                  ariaLabel={`Måltidslinje for ${match.homeCode}–${match.awayCode}`}
                />
                <Box overflowX="auto" width="100%" mt="3">
                  <Table.Root variant="ghost" size="1" style={{ width: "100%" }}>
                    <Table.Header>
                      <Table.Row>
                        <Table.ColumnHeaderCell>Spiller</Table.ColumnHeaderCell>
                        <Table.ColumnHeaderCell>Endring</Table.ColumnHeaderCell>
                        <Table.ColumnHeaderCell justify="end">
                          Poeng tapt
                        </Table.ColumnHeaderCell>
                      </Table.Row>
                    </Table.Header>
                    <Table.Body>
                      {matchDetailRows.map((row) => (
                        <Table.Row
                          key={row.userId}
                          className={styles.row}
                          data-own-row={row.userId === selectedUserId}
                        >
                          <Table.Cell>{row.displayName}</Table.Cell>
                          <Table.Cell>
                            {RESULT_TYPE_LABEL_NO[row.resultTypeAt90]} →{" "}
                            {RESULT_TYPE_LABEL_NO[row.resultTypeFinal]}
                          </Table.Cell>
                          <Table.Cell justify="end">
                            −{row.pointsLost}
                          </Table.Cell>
                        </Table.Row>
                      ))}
                    </Table.Body>
                  </Table.Root>
                </Box>
              </Box>
            );
          })}
        </Flex>
      </Flex>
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
