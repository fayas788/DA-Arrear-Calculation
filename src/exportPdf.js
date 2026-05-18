import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { numberToWords } from './utils';

export const exportPdf = (data) => {
  const { schoolName, billTitle, goDetails, globalDuePercent, globalDrawnPercent, employees } = data;
  const doc = new jsPDF('landscape');
  
  const EMPLOYEES_PER_PAGE = 3;
  let pageNumber = 1;
  const abstracts = [];

  const drawHeaders = (doc) => {
    doc.setFontSize(14);
    doc.setFont("helvetica", "bold");
    doc.text(schoolName, doc.internal.pageSize.getWidth() / 2, 15, { align: 'center' });
    doc.setFontSize(12);
    doc.text(billTitle, doc.internal.pageSize.getWidth() / 2, 22, { align: 'center' });
    doc.setFontSize(11);
    doc.text(goDetails, doc.internal.pageSize.getWidth() / 2, 29, { align: 'center' });
  };

  const getTableHead = () => [
    [
      { content: 'S.NO', rowSpan: 2, styles: { halign: 'center', valign: 'middle' } },
      { content: 'NAME & Designation', rowSpan: 2, styles: { halign: 'center', valign: 'middle' } },
      { content: 'Basic\nPay Rs', rowSpan: 2, styles: { halign: 'center', valign: 'middle' } },
      { content: 'MONTH\nYEAR', rowSpan: 2, styles: { halign: 'center', valign: 'middle' } },
      { content: 'Due', styles: { halign: 'center' } },
      { content: 'Drawn', styles: { halign: 'center' } },
      { content: 'DIFFRANCE\nAMOUNT', rowSpan: 2, styles: { halign: 'center', valign: 'middle' } },
      { content: 'GROSS\nAMOUNT', rowSpan: 2, styles: { halign: 'center', valign: 'middle' } },
      { content: 'CPS\nDEDU 10%', rowSpan: 2, styles: { halign: 'center', valign: 'middle' } },
      { content: 'NET\nAMOUNT', rowSpan: 2, styles: { halign: 'center', valign: 'middle' } }
    ],
    [
      { content: `DA ${globalDuePercent}%`, styles: { halign: 'center' } },
      { content: `DA ${globalDrawnPercent}%`, styles: { halign: 'center' } }
    ],
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'].map(n => ({ content: n, styles: { halign: 'center' } }))
  ];

  for (let i = 0; i < employees.length; i += EMPLOYEES_PER_PAGE) {
    if (i > 0) doc.addPage();
    drawHeaders(doc);

    const pageEmployees = employees.slice(i, i + EMPLOYEES_PER_PAGE);
    const body = [];
    let pageTotals = { due: 0, drawn: 0, diff: 0, gross: 0, cps: 0, net: 0 };

    pageEmployees.forEach((emp, idx) => {
      let empTotals = { due: 0, drawn: 0, diff: 0, gross: 0, cps: 0, net: 0 };
      const numMonths = emp.months.length;

      emp.months.forEach((m, mIdx) => {
        const due = Math.round((m.basicPay * m.duePercent) / 100);
        const drawn = Math.round((m.basicPay * m.drawnPercent) / 100);
        const diff = due - drawn;
        const cps = emp.isCps ? Math.round(diff * 0.1) : 0;
        const net = diff - cps;

        empTotals.due += due;
        empTotals.drawn += drawn;
        empTotals.diff += diff;
        empTotals.gross += diff;
        empTotals.cps += cps;
        empTotals.net += net;

        const row = [];
        if (mIdx === 0) {
          row.push({ content: i + idx + 1, rowSpan: Math.max(1, numMonths), styles: { halign: 'center', valign: 'middle' } });
          row.push({ content: `${emp.name}\n${emp.designation}\n${emp.level}\nID: ${emp.empId}`, rowSpan: Math.max(1, numMonths), styles: { valign: 'middle' }, isNameCell: true, emp: emp });
        }
        
        row.push({ content: m.basicPay, styles: { halign: 'center' } });
        row.push({ content: m.monthStr, styles: { halign: 'center' } });
        row.push({ content: due, styles: { halign: 'right' } });
        row.push({ content: drawn, styles: { halign: 'right' } });
        row.push({ content: diff, styles: { halign: 'right' } });
        row.push({ content: diff, styles: { halign: 'right' } });
        row.push({ content: cps, styles: { halign: 'right' } });
        row.push({ content: net, styles: { halign: 'right' } });

        body.push(row);
      });

      if (numMonths > 0) {
        body.push([
          { content: 'TOTAL', colSpan: 4, styles: { halign: 'right', fontStyle: 'bold', fillColor: [248, 250, 252] } },
          { content: empTotals.due, styles: { halign: 'right', fontStyle: 'bold', fillColor: [248, 250, 252] } },
          { content: empTotals.drawn, styles: { halign: 'right', fontStyle: 'bold', fillColor: [248, 250, 252] } },
          { content: empTotals.diff, styles: { halign: 'right', fontStyle: 'bold', fillColor: [248, 250, 252] } },
          { content: empTotals.gross, styles: { halign: 'right', fontStyle: 'bold', fillColor: [248, 250, 252] } },
          { content: empTotals.cps, styles: { halign: 'right', fontStyle: 'bold', fillColor: [248, 250, 252] } },
          { content: empTotals.net, styles: { halign: 'right', fontStyle: 'bold', fillColor: [248, 250, 252] } }
        ]);
      }

      pageTotals.due += empTotals.due;
      pageTotals.drawn += empTotals.drawn;
      pageTotals.diff += empTotals.diff;
      pageTotals.gross += empTotals.gross;
      pageTotals.cps += empTotals.cps;
      pageTotals.net += empTotals.net;
    });

    body.push([
      { content: `PAGE - ${pageNumber} TOTAL`, colSpan: 4, styles: { halign: 'center', fontStyle: 'bold' } },
      { content: pageTotals.due, styles: { halign: 'right', fontStyle: 'bold' } },
      { content: pageTotals.drawn, styles: { halign: 'right', fontStyle: 'bold' } },
      { content: pageTotals.diff, styles: { halign: 'right', fontStyle: 'bold' } },
      { content: pageTotals.gross, styles: { halign: 'right', fontStyle: 'bold' } },
      { content: pageTotals.cps, styles: { halign: 'right', fontStyle: 'bold' } },
      { content: pageTotals.net, styles: { halign: 'right', fontStyle: 'bold' } }
    ]);

    abstracts.push({ page: `PAGE - ${pageNumber}`, ...pageTotals });

    autoTable(doc, {
      startY: 35,
      head: getTableHead(),
      body: body,
      theme: 'grid',
      styles: { fontSize: 9, cellPadding: 2, textColor: [0, 0, 0], lineColor: [0, 0, 0], lineWidth: 0.1 },
      headStyles: { fillColor: [255, 255, 255], textColor: [0, 0, 0], fontStyle: 'bold' },
      willDrawCell: function(data) {
        if (data.section === 'body' && data.column.index === 1 && data.cell.raw && data.cell.raw.isNameCell) {
          data.cell.text = []; 
        }
      },
      didDrawCell: function(data) {
        if (data.section === 'body' && data.column.index === 1 && data.cell.raw && data.cell.raw.isNameCell) {
          const doc = data.doc;
          const emp = data.cell.raw.emp;
          const textX = data.cell.x + data.cell.padding('left');
          const lineHeight = doc.getFontSize() * doc.getLineHeightFactor() / doc.internal.scaleFactor;
          const totalHeight = lineHeight * 4;
          const textY = data.cell.y + (data.cell.height / 2) - (totalHeight / 2) + (lineHeight / 1.5);
          
          doc.setFont("helvetica", "bold");
          doc.text(emp.name, textX, textY);
          doc.text(emp.designation, textX, textY + lineHeight);
          doc.setFont("helvetica", "normal");
          doc.text(emp.level, textX, textY + lineHeight * 2);
          doc.text(`ID: ${emp.empId}`, textX, textY + lineHeight * 3);
        }
      }
    });

    pageNumber++;
  }

  if (employees.length === 0) {
     doc.text("No employees to export.", doc.internal.pageSize.getWidth() / 2, 40, { align: 'center' });
  }

  // Abstract Page
  doc.addPage();
  drawHeaders(doc);
  doc.setFontSize(14);
  doc.text('ABSTRACT', doc.internal.pageSize.getWidth() / 2, 38, { align: 'center' });

  const absHead = [
    [
      { content: 'S.NO', rowSpan: 2, styles: { halign: 'center', valign: 'middle' } },
      { content: 'PAGE NO', rowSpan: 2, styles: { halign: 'center', valign: 'middle' } },
      { content: 'Due', styles: { halign: 'center' } },
      { content: 'Drawn', styles: { halign: 'center' } },
      { content: 'DIFFRANCE\nAMOUNT', rowSpan: 2, styles: { halign: 'center', valign: 'middle' } },
      { content: 'GROSS\nAMOUNT', rowSpan: 2, styles: { halign: 'center', valign: 'middle' } },
      { content: 'CPS\nDEDU 10%', rowSpan: 2, styles: { halign: 'center', valign: 'middle' } },
      { content: 'NET\nAMOUNT', rowSpan: 2, styles: { halign: 'center', valign: 'middle' } }
    ],
    [
      { content: `DA ${globalDuePercent}%`, styles: { halign: 'center' } },
      { content: `DA ${globalDrawnPercent}%`, styles: { halign: 'center' } }
    ]
  ];

  const absBody = [];
  let absGrandTotals = { due: 0, drawn: 0, diff: 0, gross: 0, cps: 0, net: 0 };

  abstracts.forEach((abs, idx) => {
    absBody.push([
      { content: idx + 1, styles: { halign: 'center' } },
      { content: abs.page, styles: { halign: 'center' } },
      { content: abs.due, styles: { halign: 'right' } },
      { content: abs.drawn, styles: { halign: 'right' } },
      { content: abs.diff, styles: { halign: 'right' } },
      { content: abs.gross, styles: { halign: 'right' } },
      { content: abs.cps, styles: { halign: 'right' } },
      { content: abs.net, styles: { halign: 'right' } }
    ]);
    absGrandTotals.due += abs.due;
    absGrandTotals.drawn += abs.drawn;
    absGrandTotals.diff += abs.diff;
    absGrandTotals.gross += abs.gross;
    absGrandTotals.cps += abs.cps;
    absGrandTotals.net += abs.net;
  });

  absBody.push([
    { content: 'TOTAL', colSpan: 2, styles: { halign: 'center', fontStyle: 'bold' } },
    { content: absGrandTotals.due, styles: { halign: 'right', fontStyle: 'bold' } },
    { content: absGrandTotals.drawn, styles: { halign: 'right', fontStyle: 'bold' } },
    { content: absGrandTotals.diff, styles: { halign: 'right', fontStyle: 'bold' } },
    { content: absGrandTotals.gross, styles: { halign: 'right', fontStyle: 'bold' } },
    { content: absGrandTotals.cps, styles: { halign: 'right', fontStyle: 'bold' } },
    { content: absGrandTotals.net, styles: { halign: 'right', fontStyle: 'bold' } }
  ]);

  autoTable(doc, {
    startY: 45,
    head: absHead,
    body: absBody,
    theme: 'grid',
    styles: { fontSize: 10, cellPadding: 3, textColor: [0, 0, 0], lineColor: [0, 0, 0], lineWidth: 0.1 },
    headStyles: { fillColor: [255, 255, 255], textColor: [0, 0, 0], fontStyle: 'bold' }
  });

  const finalY = doc.lastAutoTable ? doc.lastAutoTable.finalY + 15 : 60;
  doc.setFontSize(12);
  doc.setFont("helvetica", "bold");
  doc.text(`Rs.${absGrandTotals.net}/- (Rupees ${numberToWords(absGrandTotals.net)})`, doc.internal.pageSize.getWidth() / 2, finalY, { align: 'center' });

  doc.save('DA_Arrear.pdf');
};
