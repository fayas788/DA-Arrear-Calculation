import ExcelJS from 'exceljs';
import { saveAs } from 'file-saver';
import { numberToWords } from './utils';

export const exportExcel = async (data) => {
  const { schoolName, billTitle, goDetails, globalDuePercent, globalDrawnPercent, employees } = data;
  
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet('DA Arrear');

  let pageNumber = 1;
  const EMPLOYEES_PER_PAGE = 3; 
  let currentRow = 1;
  
  const abstracts = [];

  const addHeader = () => {
    sheet.mergeCells(`A${currentRow}:J${currentRow}`);
    const title1 = sheet.getCell(`A${currentRow}`);
    title1.value = schoolName;
    title1.font = { bold: true, size: 14 };
    title1.alignment = { horizontal: 'center' };
    currentRow++;

    sheet.mergeCells(`A${currentRow}:J${currentRow}`);
    const title2 = sheet.getCell(`A${currentRow}`);
    title2.value = billTitle;
    title2.font = { bold: true, size: 12 };
    title2.alignment = { horizontal: 'center' };
    currentRow++;

    sheet.mergeCells(`A${currentRow}:J${currentRow}`);
    const title3 = sheet.getCell(`A${currentRow}`);
    title3.value = goDetails;
    title3.font = { bold: true, size: 11 };
    title3.alignment = { horizontal: 'center' };
    currentRow++;

    const headerRow1 = currentRow;
    sheet.mergeCells(`A${headerRow1}:A${headerRow1 + 1}`);
    sheet.getCell(`A${headerRow1}`).value = 'S.NO';
    
    sheet.mergeCells(`B${headerRow1}:B${headerRow1 + 1}`);
    sheet.getCell(`B${headerRow1}`).value = 'NAME & Designation';

    sheet.mergeCells(`C${headerRow1}:C${headerRow1 + 1}`);
    sheet.getCell(`C${headerRow1}`).value = 'Basic\nPay Rs';

    sheet.mergeCells(`D${headerRow1}:D${headerRow1 + 1}`);
    sheet.getCell(`D${headerRow1}`).value = 'MONTH\nYEAR';

    sheet.getCell(`E${headerRow1}`).value = 'Due';
    sheet.getCell(`E${headerRow1 + 1}`).value = `DA ${globalDuePercent}%`;

    sheet.getCell(`F${headerRow1}`).value = 'Drawn';
    sheet.getCell(`F${headerRow1 + 1}`).value = `DA ${globalDrawnPercent}%`;

    sheet.mergeCells(`G${headerRow1}:G${headerRow1 + 1}`);
    sheet.getCell(`G${headerRow1}`).value = 'DIFFRANCE\nAMOUNT'; // Using the user's spelling from the image

    sheet.mergeCells(`H${headerRow1}:H${headerRow1 + 1}`);
    sheet.getCell(`H${headerRow1}`).value = 'GROSS\nAMOUNT';

    sheet.mergeCells(`I${headerRow1}:I${headerRow1 + 1}`);
    sheet.getCell(`I${headerRow1}`).value = 'CPS\nDEDU 10%';

    sheet.mergeCells(`J${headerRow1}:J${headerRow1 + 1}`);
    sheet.getCell(`J${headerRow1}`).value = 'NET\nAMOUNT';

    currentRow += 2;
    for (let i = 1; i <= 10; i++) {
      sheet.getCell(currentRow, i).value = i;
      sheet.getCell(currentRow, i).alignment = { horizontal: 'center' };
    }
    
    for (let r = headerRow1; r <= currentRow; r++) {
      for (let c = 1; c <= 10; c++) {
        const cell = sheet.getCell(r, c);
        cell.font = { bold: true };
        cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
        cell.border = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } };
      }
    }
    currentRow++;
  };

  const drawEmployee = (emp, sno) => {
    const startRow = currentRow;
    const numMonths = emp.months.length;
    
    sheet.mergeCells(`A${startRow}:A${startRow + numMonths}`);
    sheet.getCell(`A${startRow}`).value = sno;
    
    sheet.mergeCells(`B${startRow}:B${startRow + numMonths}`);
    sheet.getCell(`B${startRow}`).value = `${emp.name}\n${emp.designation}\n${emp.level}\n${emp.empId}`;

    let empDueTotal = 0;
    let empDrawnTotal = 0;
    let empDiffTotal = 0;
    let empGrossTotal = 0;
    let empCpsTotal = 0;
    let empNetTotal = 0;

    emp.months.forEach((m, idx) => {
      const r = startRow + idx;
      
      sheet.getCell(`C${r}`).value = m.basicPay;
      sheet.getCell(`D${r}`).value = m.monthStr;
      
      const due = Math.round((m.basicPay * m.duePercent) / 100);
      const drawn = Math.round((m.basicPay * m.drawnPercent) / 100);
      const diff = due - drawn;
      const cps = emp.isCps ? Math.round(diff * 0.1) : 0;
      const net = diff - cps;

      empDueTotal += due;
      empDrawnTotal += drawn;
      empDiffTotal += diff;
      empGrossTotal += diff;
      empCpsTotal += cps;
      empNetTotal += net;

      sheet.getCell(`E${r}`).value = { formula: `ROUND((C${r}*${m.duePercent})/100,0)`, result: due };
      sheet.getCell(`F${r}`).value = { formula: `ROUND((C${r}*${m.drawnPercent})/100,0)`, result: drawn };
      sheet.getCell(`G${r}`).value = { formula: `E${r}-F${r}`, result: diff };
      sheet.getCell(`H${r}`).value = { formula: `G${r}`, result: diff };
      if (emp.isCps) {
          sheet.getCell(`I${r}`).value = { formula: `ROUND(H${r}*0.1,0)`, result: cps };
      } else {
          sheet.getCell(`I${r}`).value = 0;
      }
      sheet.getCell(`J${r}`).value = { formula: `H${r}-I${r}`, result: net };
    });

    const totalRow = startRow + numMonths;
    sheet.mergeCells(`C${totalRow}:D${totalRow}`);
    sheet.getCell(`C${totalRow}`).value = 'TOTAL';
    sheet.getCell(`C${totalRow}`).font = { bold: true };
    sheet.getCell(`C${totalRow}`).alignment = { horizontal: 'right' };
    
    sheet.getCell(`E${totalRow}`).value = { formula: `SUM(E${startRow}:E${totalRow-1})`, result: empDueTotal };
    sheet.getCell(`F${totalRow}`).value = { formula: `SUM(F${startRow}:F${totalRow-1})`, result: empDrawnTotal };
    sheet.getCell(`G${totalRow}`).value = { formula: `SUM(G${startRow}:G${totalRow-1})`, result: empDiffTotal };
    sheet.getCell(`H${totalRow}`).value = { formula: `SUM(H${startRow}:H${totalRow-1})`, result: empGrossTotal };
    sheet.getCell(`I${totalRow}`).value = { formula: `SUM(I${startRow}:I${totalRow-1})`, result: empCpsTotal };
    sheet.getCell(`J${totalRow}`).value = { formula: `SUM(J${startRow}:J${totalRow-1})`, result: empNetTotal };
    
    for(let c of ['E','F','G','H','I','J']) {
      sheet.getCell(`${c}${totalRow}`).font = { bold: true };
    }

    for (let r = startRow; r <= totalRow; r++) {
      for (let c = 1; c <= 10; c++) {
        const cell = sheet.getCell(r, c);
        cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
        cell.border = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } };
      }
    }
    
    currentRow = totalRow + 1;
    return { empDueTotal, empDrawnTotal, empDiffTotal, empGrossTotal, empCpsTotal, empNetTotal };
  };

  for (let i = 0; i < employees.length; i += EMPLOYEES_PER_PAGE) {
    if (i > 0) {
      sheet.getRow(currentRow).addPageBreak();
    }
    addHeader();
    
    const pageEmployees = employees.slice(i, i + EMPLOYEES_PER_PAGE);
    let pageTotals = { due: 0, drawn: 0, diff: 0, gross: 0, cps: 0, net: 0 };
    
    let startEmpRows = [];

    pageEmployees.forEach((emp, idx) => {
      startEmpRows.push(currentRow);
      const totals = drawEmployee(emp, i + idx + 1);
      pageTotals.due += totals.empDueTotal;
      pageTotals.drawn += totals.empDrawnTotal;
      pageTotals.diff += totals.empDiffTotal;
      pageTotals.gross += totals.empGrossTotal;
      pageTotals.cps += totals.empCpsTotal;
      pageTotals.net += totals.empNetTotal;
    });

    sheet.mergeCells(`A${currentRow}:D${currentRow}`);
    sheet.getCell(`A${currentRow}`).value = `PAGE - ${pageNumber} TOTAL`;
    sheet.getCell(`A${currentRow}`).font = { bold: true };
    sheet.getCell(`A${currentRow}`).alignment = { horizontal: 'center' };

    const formulaSum = (col) => {
      if (pageEmployees.length === 0) return '0';
      const parts = pageEmployees.map((emp, idx) => `${col}${startEmpRows[idx] + emp.months.length}`);
      return parts.join('+');
    };

    if (pageEmployees.length > 0) {
      sheet.getCell(`E${currentRow}`).value = { formula: formulaSum('E'), result: pageTotals.due };
      sheet.getCell(`F${currentRow}`).value = { formula: formulaSum('F'), result: pageTotals.drawn };
      sheet.getCell(`G${currentRow}`).value = { formula: formulaSum('G'), result: pageTotals.diff };
      sheet.getCell(`H${currentRow}`).value = { formula: formulaSum('H'), result: pageTotals.gross };
      sheet.getCell(`I${currentRow}`).value = { formula: formulaSum('I'), result: pageTotals.cps };
      sheet.getCell(`J${currentRow}`).value = { formula: formulaSum('J'), result: pageTotals.net };
    }

    for(let c=1; c<=10; c++) {
      const cell = sheet.getCell(currentRow, c);
      cell.font = { bold: true };
      cell.border = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } };
    }

    abstracts.push({
      page: `PAGE - ${pageNumber}`,
      ...pageTotals
    });

    currentRow += 2;
    pageNumber++;
  }

  // Add Abstract Page
  sheet.getRow(currentRow).addPageBreak();
  
  sheet.mergeCells(`A${currentRow}:J${currentRow}`);
  sheet.getCell(`A${currentRow}`).value = schoolName;
  sheet.getCell(`A${currentRow}`).font = { bold: true, size: 14 };
  sheet.getCell(`A${currentRow}`).alignment = { horizontal: 'center' };
  currentRow++;

  sheet.mergeCells(`A${currentRow}:J${currentRow}`);
  sheet.getCell(`A${currentRow}`).value = billTitle;
  sheet.getCell(`A${currentRow}`).font = { bold: true, size: 12 };
  sheet.getCell(`A${currentRow}`).alignment = { horizontal: 'center' };
  currentRow++;

  sheet.mergeCells(`A${currentRow}:J${currentRow}`);
  sheet.getCell(`A${currentRow}`).value = goDetails;
  sheet.getCell(`A${currentRow}`).font = { bold: true, size: 11 };
  sheet.getCell(`A${currentRow}`).alignment = { horizontal: 'center' };
  currentRow++;

  sheet.mergeCells(`A${currentRow}:J${currentRow}`);
  sheet.getCell(`A${currentRow}`).value = 'ABSTRACT';
  sheet.getCell(`A${currentRow}`).font = { bold: true, size: 14 };
  sheet.getCell(`A${currentRow}`).alignment = { horizontal: 'center' };
  currentRow++;

  const absHeaderRow = currentRow;
  sheet.mergeCells(`A${absHeaderRow}:A${absHeaderRow + 1}`);
  sheet.getCell(`A${absHeaderRow}`).value = 'S.NO';
  
  sheet.mergeCells(`B${absHeaderRow}:D${absHeaderRow + 1}`);
  sheet.getCell(`B${absHeaderRow}`).value = 'PAGE NO';

  sheet.getCell(`E${absHeaderRow}`).value = 'Due';
  sheet.getCell(`E${absHeaderRow + 1}`).value = `DA ${globalDuePercent}%`;

  sheet.getCell(`F${absHeaderRow}`).value = 'Drawn';
  sheet.getCell(`F${absHeaderRow + 1}`).value = `DA ${globalDrawnPercent}%`;

  sheet.mergeCells(`G${absHeaderRow}:G${absHeaderRow + 1}`);
  sheet.getCell(`G${absHeaderRow}`).value = 'DIFFRANCE\nAMOUNT';

  sheet.mergeCells(`H${absHeaderRow}:H${absHeaderRow + 1}`);
  sheet.getCell(`H${absHeaderRow}`).value = 'GROSS\nAMOUNT';

  sheet.mergeCells(`I${absHeaderRow}:I${absHeaderRow + 1}`);
  sheet.getCell(`I${absHeaderRow}`).value = 'CPS\nDEDU 10%';

  sheet.mergeCells(`J${absHeaderRow}:J${absHeaderRow + 1}`);
  sheet.getCell(`J${absHeaderRow}`).value = 'NET\nAMOUNT';

  for (let r = absHeaderRow; r <= absHeaderRow + 1; r++) {
    for (let c = 1; c <= 10; c++) {
      const cell = sheet.getCell(r, c);
      cell.font = { bold: true };
      cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
      cell.border = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } };
    }
  }
  currentRow += 2;

  let absGrandTotals = { due: 0, drawn: 0, diff: 0, gross: 0, cps: 0, net: 0 };
  const absStartRow = currentRow;

  abstracts.forEach((abs, idx) => {
    sheet.getCell(`A${currentRow}`).value = idx + 1;
    sheet.mergeCells(`B${currentRow}:D${currentRow}`);
    sheet.getCell(`B${currentRow}`).value = abs.page;
    
    sheet.getCell(`E${currentRow}`).value = abs.due;
    sheet.getCell(`F${currentRow}`).value = abs.drawn;
    sheet.getCell(`G${currentRow}`).value = abs.diff;
    sheet.getCell(`H${currentRow}`).value = abs.gross;
    sheet.getCell(`I${currentRow}`).value = abs.cps;
    sheet.getCell(`J${currentRow}`).value = abs.net;

    for (let c = 1; c <= 10; c++) {
      const cell = sheet.getCell(currentRow, c);
      cell.alignment = { horizontal: 'center' };
      cell.border = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } };
    }

    absGrandTotals.due += abs.due;
    absGrandTotals.drawn += abs.drawn;
    absGrandTotals.diff += abs.diff;
    absGrandTotals.gross += abs.gross;
    absGrandTotals.cps += abs.cps;
    absGrandTotals.net += abs.net;

    currentRow++;
  });

  const absTotalRow = currentRow;
  sheet.mergeCells(`A${absTotalRow}:D${absTotalRow}`);
  sheet.getCell(`A${absTotalRow}`).value = 'TOTAL';
  sheet.getCell(`A${absTotalRow}`).font = { bold: true };
  sheet.getCell(`A${absTotalRow}`).alignment = { horizontal: 'center' };

  if (abstracts.length > 0) {
    sheet.getCell(`E${absTotalRow}`).value = { formula: `SUM(E${absStartRow}:E${absTotalRow-1})`, result: absGrandTotals.due };
    sheet.getCell(`F${absTotalRow}`).value = { formula: `SUM(F${absStartRow}:F${absTotalRow-1})`, result: absGrandTotals.drawn };
    sheet.getCell(`G${absTotalRow}`).value = { formula: `SUM(G${absStartRow}:G${absTotalRow-1})`, result: absGrandTotals.diff };
    sheet.getCell(`H${absTotalRow}`).value = { formula: `SUM(H${absStartRow}:H${absTotalRow-1})`, result: absGrandTotals.gross };
    sheet.getCell(`I${absTotalRow}`).value = { formula: `SUM(I${absStartRow}:I${absTotalRow-1})`, result: absGrandTotals.cps };
    sheet.getCell(`J${absTotalRow}`).value = { formula: `SUM(J${absStartRow}:J${absTotalRow-1})`, result: absGrandTotals.net };
  }

  for (let c = 1; c <= 10; c++) {
    const cell = sheet.getCell(absTotalRow, c);
    cell.font = { bold: true };
    cell.border = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } };
  }

  currentRow += 2;
  sheet.mergeCells(`A${currentRow}:J${currentRow}`);
  const wordsCell = sheet.getCell(`A${currentRow}`);
  wordsCell.value = `Rs.${absGrandTotals.net}/- (Rupees ${numberToWords(absGrandTotals.net)})`;
  wordsCell.font = { bold: true, size: 12 };
  wordsCell.alignment = { horizontal: 'center' };

  sheet.getColumn(1).width = 5;
  sheet.getColumn(2).width = 30;
  sheet.getColumn(3).width = 12;
  sheet.getColumn(4).width = 12;
  sheet.getColumn(5).width = 12;
  sheet.getColumn(6).width = 12;
  sheet.getColumn(7).width = 15;
  sheet.getColumn(8).width = 15;
  sheet.getColumn(9).width = 15;
  sheet.getColumn(10).width = 15;

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  saveAs(blob, 'DA_Arrear.xlsx');
};
