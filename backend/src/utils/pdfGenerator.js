import PDFDocument from 'pdfkit';

/**
 * Generate a multi-page printable PDF buffer for a kids colouring / activity e-book.
 */
export const generateSampleEbookPdfBuffer = ({ title, ageGroup, category, pageCount = 12 }) => {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 50 });
    const chunks = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    // Cover Page
    doc.rect(0, 0, doc.page.width, doc.page.height).fill('#FFFCF7');
    doc.roundedRect(36, 36, doc.page.width - 72, doc.page.height - 72, 24).lineWidth(4).stroke('#8B5CF6');

    doc.fillColor('#8B5CF6').fontSize(16).text('COLOURNEST.IN PRINTABLE E-BOOK', 50, 80, { align: 'center' });
    doc.fillColor('#25233A').fontSize(30).text(title, 60, 150, { align: 'center' });
    doc.fillColor('#6B7280').fontSize(15).text(`Category: ${category}  |  Recommended Ages: ${ageGroup} Years`, 60, 245, {
      align: 'center',
    });

    // Decorative colouring shapes on cover
    doc.circle(200, 400, 55).lineWidth(3).stroke('#F9A8D4');
    doc.circle(300, 400, 55).lineWidth(3).stroke('#8B5CF6');
    doc.circle(400, 400, 55).lineWidth(3).stroke('#F59E0B');

    doc
      .fillColor('#25233A')
      .fontSize(13)
      .text('This Book Belongs To: ____________________________________', 70, 560, { align: 'center' });
    doc
      .fillColor('#6B7280')
      .fontSize(10)
      .text('Printed with love from ColourNest.in • Personal & Family Use Only', 50, 740, { align: 'center' });

    // Activity / Colouring Pages
    const totalInnerPages = Math.min(Math.max(pageCount - 1, 5), 15);
    for (let i = 1; i <= totalInnerPages; i++) {
      doc.addPage();
      doc.roundedRect(30, 30, doc.page.width - 60, doc.page.height - 60, 16).lineWidth(2).stroke('#25233A');
      doc.fillColor('#25233A').fontSize(18).text(`Activity Page ${i}: Colour & Learn!`, 50, 55, { align: 'center' });

      if (category.includes('Alphabet')) {
        const letter = String.fromCharCode(64 + ((i - 1) % 26) + 1);
        doc.fontSize(120).lineWidth(2).strokeColor('#25233A').fillColor('#FFFFFF').text(letter, 245, 160, {
          stroke: true,
          fill: false,
        });
        doc.fillColor('#6B7280').fontSize(14).text(`Trace and colour the letter "${letter}"!`, 50, 340, { align: 'center' });
        for (let row = 0; row < 3; row++) {
          const y = 410 + row * 70;
          doc.moveTo(80, y).lineTo(515, y).dash(5, { space: 5 }).stroke('#9CA3AF');
          doc.undash();
        }
      } else if (category.includes('Number')) {
        doc.fontSize(110).strokeColor('#25233A').text(String(i), 255, 150, { stroke: true, fill: false });
        doc.fillColor('#6B7280').fontSize(14).text(`Count and colour ${i} happy stars!`, 50, 310, { align: 'center' });
        for (let c = 0; c < Math.min(i, 10); c++) {
          const cx = 110 + (c % 5) * 90;
          const cy = 400 + Math.floor(c / 5) * 90;
          doc.circle(cx, cy, 28).lineWidth(2.5).stroke('#25233A');
        }
      } else {
        // Bold outline colouring shapes (Sun, House, Butterfly, Tree, Rocket motifs)
        doc.circle(297, 290, 95).lineWidth(3).stroke('#25233A');
        doc.circle(260, 270, 14).lineWidth(2.5).stroke('#25233A');
        doc.circle(334, 270, 14).lineWidth(2.5).stroke('#25233A');
        doc.roundedRect(210, 420, 174, 130, 20).lineWidth(3).stroke('#25233A');
        doc.fillColor('#6B7280').fontSize(13).text('Use your favourite crayons to bring this page to life!', 50, 610, {
          align: 'center',
        });
      }

      doc.fillColor('#9CA3AF').fontSize(9).text(`ColourNest.in • ${title} • Page ${i + 1}`, 50, 770, { align: 'center' });
    }

    doc.end();
  });
};
