import { Injectable } from '@nestjs/common';
import ExcelJS from 'exceljs';
import PDFDocument from 'pdfkit';
import type { RegisterRow } from './analytics.service';

export type RegisterExportFormat = 'csv' | 'xlsx' | 'pdf';
export type ExportLanguage = 'en' | 'te';

export const REGISTER_COLUMNS = [
  'coupleId',
  'registrationDate',
  'phc',
  'infertilityType',
  'maleAssessmentStatus',
  'femaleAssessmentStatus',
  'investigationStatus',
  'referralStatus',
  'followUpStatus',
] as const satisfies readonly (keyof RegisterRow)[];

const headers: Record<ExportLanguage, string[]> = {
  en: [
    'Couple ID',
    'Registration date',
    'PHC',
    'Infertility type',
    'Male assessment status',
    'Female assessment status',
    'Investigation status',
    'Referral status',
    'Follow-up status',
  ],
  te: [
    'దంపతుల ఐడీ',
    'నమోదు తేదీ',
    'పీహెచ్‌సీ',
    'సంతానలేమి రకం',
    'పురుష మూల్యాంకనం',
    'స్త్రీ మూల్యాంకనం',
    'పరీక్షల స్థితి',
    'రిఫరల్ స్థితి',
    'ఫాలో-అప్ స్థితి',
  ],
};

const teluguValues: Record<string, string> = {
  PRIMARY: 'ప్రాథమిక',
  SECONDARY: 'ద్వితీయ',
  UNKNOWN: 'తెలియదు',
  COMPLETE: 'పూర్తి',
  INCOMPLETE: 'అసంపూర్ణం',
  NOT_STARTED: 'ప్రారంభం కాలేదు',
  PENDING: 'పెండింగ్',
  NOT_INDICATED: 'సూచించలేదు',
  NONE: 'ఏదీ లేదు',
  COMPLETED: 'పూర్తయింది',
  SCHEDULED: 'షెడ్యూల్ చేయబడింది',
  CANCELLED: 'రద్దు',
  NOT_SCHEDULED: 'షెడ్యూల్ చేయలేదు',
  CREATED: 'సృష్టించబడింది',
  SENT: 'పంపబడింది',
  APPOINTMENT_BOOKED: 'అపాయింట్‌మెంట్ బుక్ చేయబడింది',
  ATTENDED: 'హాజరయ్యారు',
  OUTCOME_RECORDED: 'ఫలితం నమోదు చేయబడింది',
  NOT_ATTENDED: 'హాజరు కాలేదు',
};

function escapeSpreadsheetValue(value: string): string {
  return /^\s*[=+\-@]/.test(value) ? `'${value}` : value;
}

function csvCell(value: string): string {
  return `"${escapeSpreadsheetValue(value).replaceAll('"', '""')}"`;
}

function rowValues(row: RegisterRow): string[] {
  return REGISTER_COLUMNS.map((column) => row[column]);
}

function teluguValue(value: string): string {
  return value
    .split(', ')
    .map((part) => teluguValues[part] ?? part)
    .join(', ');
}

function pdfValues(row: RegisterRow, language: ExportLanguage): string[] {
  return rowValues(row).map((value) =>
    language === 'te' ? teluguValue(value) : value,
  );
}

function csv(rows: RegisterRow[]): Buffer {
  const contents = [
    headers.en.map(csvCell).join(','),
    ...rows.map((row) => rowValues(row).map(csvCell).join(',')),
  ].join('\r\n');
  return Buffer.from(`\uFEFF${contents}`, 'utf8');
}

function excel(rows: RegisterRow[]): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet('PHC Register');
  worksheet.addRow(headers.en);
  worksheet.getRow(1).font = { bold: true };
  worksheet.views = [{ state: 'frozen', ySplit: 1 }];
  worksheet.autoFilter = {
    from: 'A1',
    to: `${String.fromCharCode(64 + REGISTER_COLUMNS.length)}1`,
  };
  worksheet.columns = REGISTER_COLUMNS.map((key, index) => ({
    key,
    width: index === 2 ? 32 : 22,
  }));
  for (const row of rows) {
    worksheet.addRow(rowValues(row).map(escapeSpreadsheetValue));
  }
  return workbook.xlsx.writeBuffer().then((buffer) => Buffer.from(buffer));
}

function pdf(rows: RegisterRow[], language: ExportLanguage): Promise<Buffer> {
  const fontPath =
    require.resolve('@fontsource/noto-sans-telugu/files/noto-sans-telugu-telugu-400-normal.woff');
  const columnWidths = [76, 70, 100, 62, 88, 88, 92, 100, 98];
  const rowHeight = 32;
  return new Promise((resolve, reject) => {
    const document = new PDFDocument({
      size: 'A4',
      layout: 'landscape',
      margin: 24,
      compress: false,
    });
    const chunks: Buffer[] = [];
    document.on('data', (chunk: Buffer) => chunks.push(chunk));
    document.on('error', reject);
    document.on('end', () => resolve(Buffer.concat(chunks)));
    document.registerFont('NotoSansTelugu', fontPath);

    const drawHeader = () => {
      const top = document.y;
      let x = 24;
      document.font('NotoSansTelugu').fontSize(7).fillColor('#183b56');
      headers[language].forEach((header, index) => {
        document.rect(x, top, columnWidths[index], rowHeight).stroke('#9aa9b5');
        document.text(header, x + 3, top + 6, {
          width: columnWidths[index] - 6,
          height: rowHeight - 8,
          ellipsis: true,
        });
        x += columnWidths[index];
      });
      document.y = top + rowHeight;
    };

    document.font('NotoSansTelugu').fontSize(13).fillColor('#183b56');
    document.text(
      language === 'te'
        ? 'పీహెచ్‌సీ వంధ్యత్వ నమోదు పుస్తకం'
        : 'PHC Infertility Register',
    );
    document.moveDown(0.6);
    drawHeader();
    for (const row of rows) {
      if (document.y + rowHeight > document.page.height - 24) {
        document.addPage({ size: 'A4', layout: 'landscape', margin: 24 });
        drawHeader();
      }
      const top = document.y;
      let x = 24;
      document.font('NotoSansTelugu').fontSize(6).fillColor('#263746');
      pdfValues(row, language).forEach((value, index) => {
        document.rect(x, top, columnWidths[index], rowHeight).stroke('#cbd5dc');
        document.text(value, x + 3, top + 5, {
          width: columnWidths[index] - 6,
          height: rowHeight - 8,
          ellipsis: true,
        });
        x += columnWidths[index];
      });
      document.y = top + rowHeight;
    }
    document.end();
  });
}

@Injectable()
export class AnalyticsExportService {
  /** Exports only the approved register projection and embeds Noto Sans Telugu in PDFs. */
  async generate(
    rows: RegisterRow[],
    format: RegisterExportFormat,
    language: ExportLanguage,
  ): Promise<Buffer> {
    if (format === 'csv') return csv(rows);
    if (format === 'xlsx') return excel(rows);
    return pdf(rows, language);
  }
}

export const spreadsheetEscaping = { escapeSpreadsheetValue };
