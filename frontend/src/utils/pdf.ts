import html2canvas from "html2canvas";
import jsPDF from "jspdf";

export async function downloadPdf(element: HTMLElement, filename = "analysis-report.pdf") {
  const canvas = await html2canvas(element, { backgroundColor: "#0b1020", scale: 2 });
  const imgData = canvas.toDataURL("image/png");
  const pdf = new jsPDF("p", "px", "a4");
  const width = pdf.internal.pageSize.getWidth();
  const height = (canvas.height * width) / canvas.width;
  pdf.addImage(imgData, "PNG", 0, 0, width, height);
  pdf.save(filename);
}
