import "server-only";

import ExcelJS from "exceljs";

/** Rows in, .xlsx buffer out — column headers come from the first row's keys. */
export async function rowsToXlsx(sheetName: string, rows: Record<string, string | number>[]) {
  const workbook = new ExcelJS.Workbook();
  workbook.created = new Date();
  // Excel rejects sheet names over 31 chars or containing []:*?/\
  const sheet = workbook.addWorksheet(sheetName.replace(/[[\]:*?/\\]/g, "").slice(0, 31));

  const headers = Object.keys(rows[0] ?? { "No data": "" });
  sheet.columns = headers.map((header) => ({
    header,
    key: header,
    width: Math.min(Math.max(header.length + 4, 12), 45),
  }));

  sheet.getRow(1).font = { bold: true };
  sheet.getRow(1).fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FFEEF4FF" },
  };
  sheet.views = [{ state: "frozen", ySplit: 1 }];

  rows.forEach((row) => sheet.addRow(row));

  if (rows.length > 0) {
    sheet.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: headers.length } };
  }

  const buffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(buffer);
}
