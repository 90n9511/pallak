/* global XLSX, importScripts */
importScripts("./xlsx-0.20.3.mini.js");

const headers = ["단어", "읽기", "뜻", "그룹"];
const maxRows = 5000;
const invalidFile = "엑셀 파일을 읽을 수 없습니다. Excel 또는 Google Sheets에서 .xlsx로 다시 저장합니다.";

// Check the ZIP directory before decompression, including ignored sheets and images.
function checkArchive(buffer) {
  const bytes = new DataView(buffer);
  if (bytes.byteLength < 22 || bytes.getUint32(0, true) !== 0x04034b50) throw new Error();
  let end = bytes.byteLength - 22;
  for (; end >= Math.max(0, bytes.byteLength - 65557); end--) {
    if (bytes.getUint32(end, true) === 0x06054b50 &&
        end + 22 + bytes.getUint16(end + 20, true) === bytes.byteLength) break;
  }
  if (end < Math.max(0, bytes.byteLength - 65557)) throw new Error();
  const count = bytes.getUint16(end + 10, true);
  let offset = bytes.getUint32(end + 16, true);
  if (offset + bytes.getUint32(end + 12, true) !== end) throw new Error();
  const decoder = new TextDecoder();
  let total = 0;
  let workbook = false;
  for (let i = 0; i < count; i++) {
    if (offset + 46 > end || bytes.getUint32(offset, true) !== 0x02014b50) throw new Error();
    total += bytes.getUint32(offset + 24, true);
    if (total > 32 * 1024 * 1024) throw new Error("압축을 푼 파일이 너무 큽니다. 필요한 단어만 새 .xlsx 파일로 저장합니다.");
    const length = bytes.getUint16(offset + 28, true);
    const name = decoder.decode(new Uint8Array(buffer, offset + 46, length));
    if (name === "xl/workbook.xml") workbook = true;
    if (/vbaProject\.bin$/i.test(name)) throw new Error("매크로가 없는 .xlsx 파일을 선택합니다.");
    offset += 46 + length + bytes.getUint16(offset + 30, true) + bytes.getUint16(offset + 32, true);
  }
  if (!workbook || offset !== end) throw new Error();
}

function readRows(buffer) {
  try {
    checkArchive(buffer);
  } catch (error) {
    return { error: error instanceof RangeError ? invalidFile : error.message || invalidFile };
  }
  let sheet;
  try {
    const book = XLSX.read(buffer, {
      type: "array", sheets: 0, sheetRows: maxRows + 2, cellFormula: false,
      cellText: false, cellHTML: false, bookVBA: false
    });
    sheet = book.Sheets[book.SheetNames[0]];
  } catch {
    return { error: invalidFile };
  }
  if (!sheet?.["!ref"]) return { error: "첫 번째 시트가 비어 있습니다. 1행에 제목과 2행부터 단어를 입력합니다." };
  if (XLSX.utils.decode_range(sheet["!fullref"] ?? sheet["!ref"]).e.r > maxRows) {
    return { error: "첫 번째 시트에는 제목 아래 최대 5,000행을 사용할 수 있습니다." };
  }
  const cells = Object.keys(sheet).filter(address => !address.startsWith("!"));
  const columns = new Map();
  for (const address of cells) {
    const { r, c } = XLSX.utils.decode_cell(address);
    const value = sheet[address].v;
    if (r !== 0 || typeof value !== "string") continue;
    const label = value.normalize("NFKC").trim();
    if (!headers.includes(label)) continue;
    if ([...columns.values()].includes(label)) return { error: `1행에 ‘${label}’ 열 제목이 두 번 있습니다. 한 번만 입력합니다.` };
    columns.set(c, label);
  }
  if (columns.size !== headers.length) {
    const missing = headers.filter(label => ![...columns.values()].includes(label));
    return { error: `1행에 빠진 열 제목을 입력합니다. 빠진 제목은 ${missing.join(", ")}입니다.` };
  }
  const rows = new Map();
  for (const address of cells) {
    const { r, c } = XLSX.utils.decode_cell(address);
    if (!r || !columns.has(c)) continue;
    const cell = sheet[address];
    if (cell.t === "z" || cell.v === undefined || (typeof cell.v === "string" && !cell.v.trim())) continue;
    if (!rows.has(r)) rows.set(r, ["", "", "", ""]);
    const index = headers.indexOf(columns.get(c));
    // Keep numeric and error cells distinct from raw text and bound messages sent to the UI.
    const text = typeof cell.v === "string" && cell.t !== "e" ? cell.v : null;
    rows.get(r)[index] = text === null ? null : (index === 2 ? text : text.normalize("NFKC")).trim().slice(0, 161);
  }
  return { rows: [...rows].sort(([a], [b]) => a - b).map(([r, values]) => ({ number: r + 1, values })) };
}

self.onmessage = async ({ data: file }) => {
  try {
    self.postMessage(readRows(await file.arrayBuffer()));
  } catch {
    self.postMessage({ error: invalidFile });
  }
};
