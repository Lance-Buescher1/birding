import { parse } from "csv-parse/sync";
import { LifeListEntry } from "@/types/domain";
import { toLifeListEntry } from "@/utils/csv/lifeListValidators";

interface CsvRow {
  [key: string]: string | undefined;
}

export interface ParseResult {
  entries: LifeListEntry[];
  rejectedRows: number;
}

export const parseLifeListCsv = (csvText: string): ParseResult => {
  const rows = parse(csvText, {
    columns: true,
    skip_empty_lines: true,
    bom: true,
    trim: true,
  }) as CsvRow[];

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
