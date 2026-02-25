import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

export const generatePDF = async (elementId: string, fileName: string = 'fixtures.pdf') => {
  const originalElement = document.getElementById(elementId);
  if (!originalElement) {
    console.error(`Element with id ${elementId} not found`);
    return;
  }

  try {
    // 1. Create a dedicated "sandbox" container for PDF generation
    // This container is invisible to the user but exists in the DOM
    const sandbox = document.createElement('div');
    sandbox.style.position = 'absolute';
    sandbox.style.top = '0';
    sandbox.style.left = '-9999px'; // Move off-screen
    sandbox.style.width = '794px'; // Exact A4 width at 96 DPI
    sandbox.style.height = '1123px'; // Exact A4 height at 96 DPI
    sandbox.style.overflow = 'hidden';
    sandbox.style.zIndex = '-1';
    document.body.appendChild(sandbox);

    // 2. Clone the element into the sandbox
    const clone = originalElement.cloneNode(true) as HTMLElement;
    
    // Reset any transformations that might be on the original element (like scaling for preview)
    clone.style.transform = 'none';
    clone.style.margin = '0';
    clone.style.width = '100%';
    clone.style.height = '100%';
    
    sandbox.appendChild(clone);

    // Wait a brief moment for any images in the clone to "settle" (optional but helps)
    await new Promise(resolve => setTimeout(resolve, 100));

    // 3. Capture the sandbox
    // scale: 2 gives us excellent quality (1588x2246 px) without being too heavy
    const canvas = await html2canvas(sandbox, {
      scale: 2,
      useCORS: true,
      logging: false,
      backgroundColor: '#e5e7eb',
      width: 794,
      height: 1123,
      windowWidth: 794,
      windowHeight: 1123
    });

    // 4. Clean up the sandbox
    document.body.removeChild(sandbox);

    // 5. Create PDF
    // We use points (pt) or pixels to ensure 1:1 mapping of the image
    const imgData = canvas.toDataURL('image/jpeg', 0.90);
    const pdf = new jsPDF({
      orientation: 'p',
      unit: 'px',
      format: [794, 1123] // Match the canvas dimensions exactly
    });
    
    pdf.addImage(imgData, 'JPEG', 0, 0, 794, 1123);
    pdf.save(fileName);

  } catch (error) {
    console.error('Error generating PDF:', error);
    alert('حدث خطأ أثناء إنشاء ملف PDF. يرجى التأكد من الصور والمحاولة مرة أخرى.');
  }
};