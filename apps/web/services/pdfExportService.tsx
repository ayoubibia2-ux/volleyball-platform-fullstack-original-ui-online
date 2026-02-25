import React from 'react';
import { createRoot } from 'react-dom/client';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

export type PdfOrientation = 'portrait' | 'landscape';

export interface PdfExportOptions {
  orientation?: PdfOrientation;
  // A4 at 96dpi (roughly)
  pageWidthPx?: number;
  pageHeightPx?: number;
  backgroundColor?: string;
  scale?: number; // html2canvas scale
}

/**
 * Export one or more React "pages" to a single PDF (multi-page).
 * This avoids the browser print dialog and allows automatic filenames.
 */
export async function exportReactPagesToPdf(
  pages: React.ReactElement[],
  fileName: string,
  options: PdfExportOptions = {}
) {
  const orientation = options.orientation ?? 'portrait';
  const isLandscape = orientation === 'landscape';

  // A4 dimensions in mm
  const a4WidthMm = 210;
  const a4HeightMm = 297;

  const pdfWidthMm = isLandscape ? a4HeightMm : a4WidthMm;
  const pdfHeightMm = isLandscape ? a4WidthMm : a4HeightMm;

  // Pixels for html2canvas (approx 96 DPI: 1 mm ~ 3.78 px)
  // We encourage using the calculated A4 pixels if not provided
  // 297mm * 3.78 ~ 1123px, 210mm * 3.78 ~ 794px
  const k = 3.7795;
  const calcWidthPx = Math.ceil(pdfWidthMm * k);
  const calcHeightPx = Math.ceil(pdfHeightMm * k);

  const pageWidthPx = options.pageWidthPx ?? calcWidthPx;
  const pageHeightPx = options.pageHeightPx ?? calcHeightPx;

  const backgroundColor = options.backgroundColor ?? '#ffffff';
  // Use a slightly higher scale for better quality, but render at proper PDF size
  const scale = options.scale ?? 2;

  // Offscreen sandbox
  const sandbox = document.createElement('div');
  sandbox.style.position = 'absolute';
  sandbox.style.top = '0';
  sandbox.style.left = '-9999px';
  sandbox.style.width = `${pageWidthPx}px`;
  sandbox.style.height = `${pageHeightPx}px`;
  sandbox.style.overflow = 'hidden';
  sandbox.style.background = backgroundColor;
  sandbox.style.zIndex = '-1';
  document.body.appendChild(sandbox);

  const container = document.createElement('div');
  container.style.width = '100%';
  container.style.height = '100%';
  container.style.background = backgroundColor;
  sandbox.appendChild(container);

  const rootEl = createRoot(container);

  // Initialize jsPDF with mm units and explicit dimensions
  const pdf = new jsPDF({
    orientation: isLandscape ? 'l' : 'p',
    unit: 'mm',
    format: [pdfWidthMm, pdfHeightMm] // Force explicit dimensions
  });

  try {
    for (let i = 0; i < pages.length; i++) {
      // Render page
      rootEl.render(
        <div style={{ width: '100%', height: '100%', background: backgroundColor }}>
          {pages[i]}
        </div>
      );

      // Allow layout/images to settle
      await new Promise(resolve => setTimeout(resolve, 250)); // Increased timeout slightly

      const canvas = await html2canvas(sandbox, {
        scale,
        useCORS: true,
        logging: false,
        backgroundColor,
        width: pageWidthPx,
        height: pageHeightPx,
        windowWidth: pageWidthPx,
        windowHeight: pageHeightPx
      });

      const imgData = canvas.toDataURL('image/jpeg', 0.95);

      if (i > 0) {
        pdf.addPage([pdfWidthMm, pdfHeightMm], isLandscape ? 'l' : 'p');
      }

      // Add image filling the A4 PDF page
      pdf.addImage(imgData, 'JPEG', 0, 0, pdfWidthMm, pdfHeightMm);
    }

    // Styles cleanup for sandbox
    // ...

    // In Electron desktop, we prefer a Save As dialog
    const vbFile = (window as any)?.vbFile;
    if (vbFile?.saveBytes) {
      const blob = pdf.output('blob') as Blob;
      const bytes = new Uint8Array(await blob.arrayBuffer());
      await vbFile.saveBytes(fileName, bytes);
    } else {
      pdf.save(fileName);
    }
  } finally {
    try { rootEl.unmount(); } catch { }
    if (document.body.contains(sandbox)) {
      document.body.removeChild(sandbox);
    }
  }
}

export async function exportReactPagesToPdfBlob(
  pages: React.ReactElement[],
  options: PdfExportOptions = {}
): Promise<Blob> {
  const orientation = options.orientation ?? 'portrait';
  const pageWidthPx = options.pageWidthPx ?? (orientation === 'landscape' ? 1123 : 794);
  const pageHeightPx = options.pageHeightPx ?? (orientation === 'landscape' ? 794 : 1123);
  const backgroundColor = options.backgroundColor ?? '#ffffff';
  const scale = options.scale ?? 2;

  const sandbox = document.createElement('div');
  sandbox.style.position = 'absolute';
  sandbox.style.top = '0';
  sandbox.style.left = '-9999px';
  sandbox.style.width = `${pageWidthPx}px`;
  sandbox.style.height = `${pageHeightPx}px`;
  sandbox.style.overflow = 'hidden';
  sandbox.style.background = backgroundColor;
  sandbox.style.zIndex = '-1';
  document.body.appendChild(sandbox);

  const container = document.createElement('div');
  container.style.width = '100%';
  container.style.height = '100%';
  container.style.background = backgroundColor;
  sandbox.appendChild(container);

  const rootEl = createRoot(container);

  const pdf = new jsPDF({
    orientation: orientation === 'landscape' ? 'l' : 'p',
    unit: 'px',
    format: [pageWidthPx, pageHeightPx]
  });

  try {
    for (let i = 0; i < pages.length; i++) {
      rootEl.render(
        <div style={{ width: '100%', height: '100%', background: backgroundColor }}>
          {pages[i]}
        </div>
      );
      await new Promise(resolve => setTimeout(resolve, 150));
      const canvas = await html2canvas(sandbox, {
        scale,
        useCORS: true,
        logging: false,
        backgroundColor,
        width: pageWidthPx,
        height: pageHeightPx,
        windowWidth: pageWidthPx,
        windowHeight: pageHeightPx
      });

      const imgData = canvas.toDataURL('image/jpeg', 0.92);
      if (i > 0) pdf.addPage([pageWidthPx, pageHeightPx], orientation === 'landscape' ? 'l' : 'p');
      pdf.addImage(imgData, 'JPEG', 0, 0, pageWidthPx, pageHeightPx);
    }

    return pdf.output('blob') as Blob;
  } finally {
    try { rootEl.unmount(); } catch { }
    if (document.body.contains(sandbox)) {
      document.body.removeChild(sandbox);
    }
  }
}

/**
 * Alternative printing method using browser native print.
 * Creates an iframe, renders the content, copies styles, and calls window.print().
 * This offers better layout control (landscape) and vector text quality.
 */
export function printToPdfViaBrowser(
  element: React.ReactElement,
  options: { landscape?: boolean; title?: string } = {}
) {
  // Open a new window
  const printWindow = window.open('', '_blank', 'width=1200,height=800');
  if (!printWindow) {
    alert('Please allow popups to print');
    return;
  }

  // Copy title
  printWindow.document.title = options.title || 'Print';

  // Copy all styles from main document
  const styles = document.querySelectorAll('style, link[rel="stylesheet"]');
  styles.forEach(s => {
    printWindow.document.head.appendChild(s.cloneNode(true));
  });

  // Add print specific styles
  const printStyle = printWindow.document.createElement('style');
  printStyle.textContent = `
    @media print {
      @page { 
        size: ${options.landscape ? 'landscape' : 'portrait'}; 
        margin: 0 !important; 
      }
      body { 
        margin: 0 !important; 
        -webkit-print-color-adjust: exact; 
        print-color-adjust: exact; 
      }
      #print-root {
        padding: 1cm;
      }
    }
    body { 
      background: white; 
      margin: 0; 
      padding: 0; 
    }
    /* Hide scrollbars for cleaner look */
    ::-webkit-scrollbar { display: none; }
  `;
  printWindow.document.head.appendChild(printStyle);

  const container = printWindow.document.createElement('div');
  container.id = 'print-root';
  printWindow.document.body.appendChild(container);

  const rootEl = createRoot(container);
  rootEl.render(element);

  // Wait for resources to load and render
  setTimeout(() => {
    printWindow.focus();
    printWindow.print();

    // Check if we should close? Usually better to leave open for user to decide or retry
    // printWindow.close();
  }, 1000);
}
