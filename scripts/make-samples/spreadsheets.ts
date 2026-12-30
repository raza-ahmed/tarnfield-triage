import ExcelJS from "exceljs";

const money = '"$"#,##0';
type Cell = string | number | Date | null;

/** Halden's schedule: a title, a coloured header on row 4, and a total. */
export function haldenSchedule(insured: string, rows: Cell[][]) {
  const book = new ExcelJS.Workbook();
  const sheet = book.addWorksheet("Locations");
  sheet.getCell("A1").value = `${insured}: schedule of locations`;
  sheet.getCell("A1").font = { bold: true, size: 14 };
  sheet.getCell("A2").value = "Prepared by Halden Brokerage, December 2026";

  sheet.getRow(4).values = [
    "Loc", "Address", "City", "State", "Occupancy", "Construction",
    "Year built", "Wiring updated", "Roof updated", "Sprinklers", "Total insured value",
  ];
  sheet.getRow(4).eachCell((cell) => {
    cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1F3A5F" } };
    cell.alignment = { wrapText: true, vertical: "middle" };
  });

  rows.forEach((row, i) => (sheet.getRow(5 + i).values = row));
  const last = 4 + rows.length;
  sheet.getCell(`J${last + 1}`).value = "Total";
  sheet.getCell(`K${last + 1}`).value = {
    formula: `SUM(K5:K${last})`,
    result: rows.reduce((sum, row) => sum + Number(row[10]), 0),
  };
  sheet.getRow(last + 1).font = { bold: true };
  sheet.getColumn("K").numFmt = money;
  [6, 28, 14, 8, 22, 16, 11, 11, 11, 12, 20].forEach((w, i) => (sheet.getColumn(i + 1).width = w));
  return book;
}

/** Pike and Lowe's schedule: a plain list with short headings and no total. */
export function pikeSchedule(rows: Cell[][], losses?: Cell[][]) {
  const book = new ExcelJS.Workbook();
  const sheet = book.addWorksheet("SOV");
  sheet.addRow(["#", "Street", "City", "ST", "TIV", "Yr Blt", "Const", "Spklr", "Occupancy", "Wiring", "Roof"]);
  sheet.getRow(1).font = { bold: true };
  rows.forEach((row) => sheet.addRow(row));
  sheet.getColumn("E").numFmt = "#,##0";
  [4, 26, 15, 5, 13, 8, 15, 8, 18, 10, 10].forEach((w, i) => (sheet.getColumn(i + 1).width = w));

  if (losses) {
    const history = book.addWorksheet("Loss history");
    history.addRow(["Date of loss", "Description", "Paid", "Status"]);
    losses.forEach((row) => history.addRow(row));
    history.getColumn("A").numFmt = "mm/dd/yyyy";
    history.getColumn("C").numFmt = money;
    [14, 44, 12, 10].forEach((w, i) => (history.getColumn(i + 1).width = w));
  }
  return book;
}

/** Carrow's schedule runs sideways: one column for each property. */
export function carrowSchedule(title: string, rows: [label: string, ...values: Cell[]][]) {
  const book = new ExcelJS.Workbook();
  const sheet = book.addWorksheet("Property schedule");
  sheet.getCell("A1").value = title;
  sheet.getCell("A1").font = { italic: true, size: 13 };
  rows.forEach((row, i) => {
    sheet.getRow(3 + i).values = row;
    sheet.getCell(3 + i, 1).font = { bold: true };
    if (row[0] === "Insured value") {
      const columns = "BCDEFGH".slice(0, row.length - 1);
      const total = sheet.getCell(3 + i, row.length + 1);
      total.value = {
        formula: `SUM(B${3 + i}:${columns.at(-1)}${3 + i})`,
        result: row.slice(1).reduce((sum: number, v) => sum + Number(v), 0),
      };
      sheet.getCell(3, row.length + 1).value = "Total";
      sheet.getRow(3 + i).numFmt = money;
    }
  });
  sheet.getColumn(1).width = 18;
  for (let i = 2; i <= 6; i++) {
    sheet.getColumn(i).width = 24;
    sheet.getColumn(i).alignment = { horizontal: "left" };
  }
  return book;
}
