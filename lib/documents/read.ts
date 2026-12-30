import { readFile } from "node:fs/promises";
import ExcelJS from "exceljs";
import { extractText, getDocumentProxy } from "unpdf";

/** One place a value can come from: a page of text, or a single cell. */
export type SourceText =
  | { page: number; text: string }
  | { cell: string; text: string };

/** Reads a sample file into pages or cells, so every source is a real one. */
export async function readDocument(path: string): Promise<SourceText[]> {
  if (path.endsWith(".pdf")) return readPdf(path);
  if (path.endsWith(".xlsx")) return readSpreadsheet(path);
  // An email counts as one page.
  return [{ page: 1, text: await readFile(path, "utf8") }];
}

async function readPdf(path: string): Promise<SourceText[]> {
  const pdf = await getDocumentProxy(new Uint8Array(await readFile(path)));
  const { text } = await extractText(pdf, { mergePages: false });
  return text.map((pageText, i) => ({ page: i + 1, text: pageText }));
}

async function readSpreadsheet(path: string): Promise<SourceText[]> {
  const book = new ExcelJS.Workbook();
  await book.xlsx.readFile(path);
  const cells: SourceText[] = [];
  book.eachSheet((sheet) =>
    sheet.eachRow((row) =>
      row.eachCell((cell) => {
        // For a formula, use the result the broker saw.
        const value = cell.result ?? cell.value;
        const text =
          value instanceof Date ? value.toISOString().slice(0, 10) : String(value);
        cells.push({ cell: `${sheet.name}!${cell.address}`, text });
      }),
    ),
  );
  return cells;
}
