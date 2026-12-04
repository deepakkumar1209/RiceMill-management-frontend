import * as XLSX from "xlsx";

/**
 * Exports tabular data to a formatted .xlsx workbook with auto-sized columns.
 */
export function exportTableToExcel({
  fileName = "export.xlsx",
  sheetName = "Report",
  title = "",
  subtitle = "",
  columns = [],
  rows = [],
  footerRow = null,
}) {
  const sheetData = [];

  if (title) {
    sheetData.push([title]);
  }
  if (subtitle) {
    sheetData.push([subtitle]);
  }
  if (title || subtitle) {
    sheetData.push([]);
  }

  const headerIndex = sheetData.length;
  sheetData.push(columns.map((col) => col.label));

  rows.forEach((row, index) => {
    sheetData.push(
      columns.map((col) => {
        if (col.value) return col.value(row, index);
        const val = row[col.key];
        return val !== undefined && val !== null && val !== "" ? val : "-";
      })
    );
  });

  if (footerRow && footerRow.length > 0) {
    sheetData.push(footerRow);
  }

  const ws = XLSX.utils.aoa_to_sheet(sheetData);

  // Size each column from the table header onward so title lines don't stretch column A.
  const tableRows = sheetData.slice(headerIndex);
  ws["!cols"] = columns.map((_, colIdx) => {
    const maxLen = tableRows.reduce((max, r) => {
      const cell = r[colIdx] != null ? String(r[colIdx]) : "";
      return Math.max(max, cell.length);
    }, 8);
    return { wch: Math.min(Math.max(maxLen + 3, 10), 36) };
  });

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName.slice(0, 31));
  XLSX.writeFile(wb, fileName);
}

/**
 * Formats an ISO/date value as DD-MM-YYYY for spreadsheet display.
 */
export function formatExcelDate(value) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleDateString("en-GB").replace(/\//g, "-");
}
