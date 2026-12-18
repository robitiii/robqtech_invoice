import { getDocumentHeading } from "./invoice-utils";
import { Invoice } from "@/types/invoice";

export function buildPdfFilename(invoice: Invoice): string {
  const heading = getDocumentHeading(invoice.documentType, invoice.vatRegistered)
    .replace(/\s+/g, "_");
  const num = (invoice.documentNumber || "INV-001").replace(/[^\w-]/g, "");
  const client = invoice.client.name
    ? `_${invoice.client.name.trim().replace(/[^\w\s-]/g, "").replace(/\s+/g, "_")}`
    : "";
  return `${heading}_${num}${client}.pdf`;
}

/**
 * Captures #invoice-a4-sheet at full 210mm x 297mm resolution and returns a PDF File.
 */
export async function generateA4PdfFile(filename: string): Promise<File> {
  const sheet = document.getElementById("invoice-a4-sheet");
  if (!sheet) {
    throw new Error("Invoice preview element not found.");
  }

  // Temporarily reset responsive CSS zoom so capture is exact 1:1 A4
  const prevZoom = sheet.style.zoom;
  const prevTransform = sheet.style.transform;
  sheet.style.zoom = "1";
  sheet.style.transform = "none";

  try {
    const [{ toPng }, { jsPDF }] = await Promise.all([
      import("html-to-image"),
      import("jspdf"),
    ]);

    const dataUrl = await toPng(sheet, {
      quality: 1,
      pixelRatio: 2,
      backgroundColor: "#ffffff",
      cacheBust: true,
    });

    const pdf = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: "a4",
      compress: true,
    });

    pdf.addImage(dataUrl, "PNG", 0, 0, 210, 297, undefined, "FAST");
    const blob = pdf.output("blob");
    return new File([blob], filename, { type: "application/pdf" });
  } finally {
    sheet.style.zoom = prevZoom;
    sheet.style.transform = prevTransform;
  }
}

export function triggerPdfDownload(file: File): void {
  const url = URL.createObjectURL(file);
  const a = document.createElement("a");
  a.href = url;
  a.download = file.name;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
