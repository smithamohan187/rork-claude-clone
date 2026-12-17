import qrcode from "qrcode-generator";

// Saves a QR code as a PNG picture (plain black on white, with a white border, 1024px wide) so it can
// be printed or used in a design. Browser only. Drawn with the same package as the on-screen code.
export function downloadQrPng(value: string, fileName: string): boolean {
  const qr = qrcode(0, "Q");
  qr.addData(value);
  qr.make();
  const count = qr.getModuleCount();
  const border = 4;
  const cell = Math.floor(1024 / (count + border * 2));
  const side = cell * (count + border * 2);

  const canvas = document.createElement("canvas");
  canvas.width = side;
  canvas.height = side;
  const ctx = canvas.getContext("2d");
  if (!ctx) return false;
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, side, side);
  ctx.fillStyle = "#1A1A1A";
  for (let r = 0; r < count; r++) {
    for (let c = 0; c < count; c++) {
      if (qr.isDark(r, c)) ctx.fillRect((c + border) * cell, (r + border) * cell, cell, cell);
    }
  }

  const link = document.createElement("a");
  link.href = canvas.toDataURL("image/png");
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  return true;
}
