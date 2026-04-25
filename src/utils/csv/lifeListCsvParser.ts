import { LifeListEntry } from "@/types/domain";
import { csvToRows } from "@/utils/csv/csvRuntimeUtils";
import { toLifeListEntry } from "@/utils/csv/lifeListValidators";

interface CsvRow {
  [key: string]: string | undefined;
}

export interface ParseResult {
  entries: LifeListEntry[];
  rejectedRows: number;
}

export const parseLifeListCsv = (csvText: string): ParseResult => {
  const rawRows = csvToRows(csvText);
  if (rawRows.length === 0) {
    return { entries: [], rejectedRows: 0 };
  }

  const headers = rawRows[0];
  const rows: CsvRow[] = rawRows.slice(1).map((rawRow) => {
    return headers.reduce<CsvRow>((acc, header, idx) => {
      acc[header] = rawRow[idx] ?? "";
      return acc;
    }, {});
  });

  const entries: LifeListEntry[] = [];
  let rejectedRows = 0;

  rows.forEach((row) => {
    const entry = toLifeListEntry(row);
    if (entry) {
      entries.push(entry);
    } else {
      rejectedRows += 1;
    }
  });

  return { entries, rejectedRows };
};
