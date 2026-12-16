// Writes public/measuring-mark.pdf: the printable measuring mark that staff
// attach to the email with the customer link. One file for every customer,
// because the measuring only uses the 180 mm square.
//
//   npm run mark:pdf
//
// Plain PDF written by hand (no library): an A4 page with vector shapes, so
// the square prints at exactly 180 mm at "Actual size". Text comes from
// strings.ts (Danish and English) and uses the built-in Helvetica fonts.
import { writeFileSync } from "node:fs";
import { MARK_METERS } from "../src/lib/measure";
import { copyFor } from "../src/app/i18n/strings";

const mm = (value: number) => +(value * (72 / 25.4)).toFixed(2);
const PAGE = { width: 210, height: 297 }; // A4 in mm
const MARGIN = 15;
const SQUARE = MARK_METERS * 1000; // 180 mm
const BORDER = 30; // black border; the white centre is 120 mm

// Characters outside Latin-1 that Helvetica's WinAnsi encoding still has.
const WIN_ANSI: Record<string, number> = { "–": 0x96, "—": 0x97, "‘": 0x91, "’": 0x92, "“": 0x93, "”": 0x94, "•": 0x95 };

function pdfText(text: string): string {
  let out = "";
  for (const char of text) {
    const code = WIN_ANSI[char] ?? char.charCodeAt(0);
    if (code > 255) throw new Error(`Character not in WinAnsi: ${char}`);
    const c = String.fromCharCode(code);
    out += c === "(" || c === ")" || c === "\\" ? `\\${c}` : c;
  }
  return `(${out})`;
}

const ops: string[] = [];
const text = (x: number, y: number, size: number, bold: boolean, value: string) =>
  ops.push(`BT /${bold ? "F2" : "F1"} ${size} Tf ${mm(x)} ${mm(y)} Td ${pdfText(value)} Tj ET`);
const rect = (x: number, y: number, w: number, h: number, gray: number) =>
  ops.push(`${gray} g ${mm(x)} ${mm(y)} ${mm(w)} ${mm(h)} re f`);
const line = (x1: number, y1: number, x2: number, y2: number) =>
  ops.push(`0 G 0.8 w ${mm(x1)} ${mm(y1)} m ${mm(x2)} ${mm(y2)} l S`);

const da = copyFor("da").mark;
const en = copyFor("en").mark;

// Title and steps, Danish first (the default language), then English.
let y = PAGE.height - MARGIN - 4;
text(MARGIN, y, 15, true, `${da.title} · ${en.title}`);
for (const steps of [da.steps, en.steps]) {
  y -= 3;
  for (const [i, step] of steps.entries()) {
    y -= 4.6;
    text(MARGIN, y, 9, false, `${i + 1}. ${step}`);
  }
}

// The mark: black square, white centre, centred on the page.
const left = (PAGE.width - SQUARE) / 2;
const bottom = y - 8 - SQUARE;
rect(left, bottom, SQUARE, SQUARE, 0);
rect(left + BORDER, bottom + BORDER, SQUARE - 2 * BORDER, SQUARE - 2 * BORDER, 1);
// "Unicontrol" in Helvetica-Bold is 5.0 em wide.
const nameSize = 28;
const nameWidth = (5.0 * nameSize * 25.4) / 72;
ops.push("0 g");
text(PAGE.width / 2 - nameWidth / 2, bottom + SQUARE / 2 - 3, nameSize, true, "Unicontrol");
text(left, bottom - 6, 8, false, `${SQUARE} mm · Unicontrol`);

// 100 mm check line, to confirm the page printed at actual size.
const checkY = bottom - 16;
const checkLeft = (PAGE.width - 100) / 2;
line(checkLeft, checkY, checkLeft + 100, checkY);
line(checkLeft, checkY - 2, checkLeft, checkY + 2);
line(checkLeft + 100, checkY - 2, checkLeft + 100, checkY + 2);
text(checkLeft, checkY - 6, 8, false, da.check);
text(checkLeft, checkY - 10, 8, false, en.check);
if (checkY - 10 < 8) throw new Error("Page content does not fit on A4");

const content = ops.join("\n");
const objects = [
  "<< /Type /Catalog /Pages 2 0 R >>",
  "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
  `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${mm(PAGE.width)} ${mm(PAGE.height)}] /Contents 4 0 R /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> >>`,
  `<< /Length ${Buffer.byteLength(content, "latin1")} >>\nstream\n${content}\nendstream`,
  "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>",
  "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>",
];

let pdf = "%PDF-1.4\n";
const offsets: number[] = [];
objects.forEach((body, i) => {
  offsets.push(Buffer.byteLength(pdf, "latin1"));
  pdf += `${i + 1} 0 obj\n${body}\nendobj\n`;
});
const xref = Buffer.byteLength(pdf, "latin1");
pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
pdf += offsets.map((offset) => `${String(offset).padStart(10, "0")} 00000 n \n`).join("");
pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;

writeFileSync("public/measuring-mark.pdf", Buffer.from(pdf, "latin1"));
console.log("Wrote public/measuring-mark.pdf");
