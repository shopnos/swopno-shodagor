export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;
  let afterQuote = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (inQuotes) {
      if (char === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (char === '"') {
        inQuotes = false;
        afterQuote = true;
      } else {
        cell += char;
      }
      continue;
    }

    if (afterQuote) {
      if (char === ",") {
        row.push(cell); cell = ""; afterQuote = false;
      } else if (char === "\n") {
        row.push(cell); rows.push(row); row = []; cell = ""; afterQuote = false;
      } else if (char === "\r" && text[i + 1] === "\n") {
        row.push(cell); rows.push(row); row = []; cell = ""; afterQuote = false; i++;
      } else {
        throw new Error("CSV_QUOTE_ERROR");
      }
      continue;
    }

    if (char === '"') {
      if (cell.length !== 0) throw new Error("CSV_QUOTE_ERROR");
      inQuotes = true;
    } else if (char === ",") {
      row.push(cell); cell = "";
    } else if (char === "\n") {
      row.push(cell); rows.push(row); row = []; cell = "";
    } else if (char === "\r" && text[i + 1] === "\n") {
      row.push(cell); rows.push(row); row = []; cell = ""; i++;
    } else {
      cell += char;
    }
  }

  if (inQuotes) throw new Error("CSV_QUOTE_ERROR");
  if (cell.length > 0 || row.length > 0 || afterQuote) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}

export function serializeCsvCell(value: unknown): string {
  return '"' + String(value ?? "").replace(/"/g, '""') + '"';
}

export function serializeCsv(rows: unknown[][]): string {
  return "\uFEFF" + rows.map((row) => row.map(serializeCsvCell).join(",")).join("\r\n");
}
