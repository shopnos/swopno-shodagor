import assert from "node:assert/strict";
import test from "node:test";
import { parseCsv, serializeCsv } from "../src/lib/server/csv.ts";

test("CSV export and import round-trip preserves commas, quotes, newlines and Unicode", () => {
  const source = [
    ["name", "description", "tags", "price"],
    ["জ্যাকেট, প্রিমিয়াম", 'Soft "cotton" jacket', "winter|men", 879],
    ["Line two", "First line\nSecond line", "বাংলা,English", 1200],
  ];
  const exported = serializeCsv(source);
  assert.ok(exported.startsWith("\uFEFF"));
  const imported = parseCsv(exported.replace(/^\uFEFF/, ""));
  assert.deepEqual(imported, source.map((row) => row.map(String)));
});

test("CSV parser rejects malformed quote placement and unterminated cells", () => {
  assert.throws(() => parseCsv('name,description\nTest,ab"cd'), /CSV_QUOTE_ERROR/);
  assert.throws(() => parseCsv('name,description\nTest,"unfinished'), /CSV_QUOTE_ERROR/);
  assert.throws(() => parseCsv('name,description\nTest,"closed"x'), /CSV_QUOTE_ERROR/);
});

test("CSV parser handles CRLF, escaped quotes and trailing newline", () => {
  assert.deepEqual(parseCsv('name,description\r\nTest,"a ""quoted"" value"\r\n'), [
    ["name", "description"],
    ["Test", 'a "quoted" value'],
  ]);
});
