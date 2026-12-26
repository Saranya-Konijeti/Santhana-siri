import ExcelJS from 'exceljs';
import { AnalyticsExportService } from './analytics-export.service';
import type { RegisterRow } from './analytics.service';

const row: RegisterRow = {
  coupleId: '=1+1',
  registrationDate: '2026-01-01',
  phc: '+PHC',
  infertilityType: 'PRIMARY',
  maleAssessmentStatus: 'COMPLETE',
  femaleAssessmentStatus: 'COMPLETE',
  investigationStatus: 'COMPLETE',
  referralStatus: 'NONE',
  followUpStatus: 'NOT_SCHEDULED',
};

describe('AnalyticsExportService', () => {
  const service = new AnalyticsExportService();

  it('neutralizes formula-like values in CSV and Excel exports', async () => {
    const csv = await service.generate([row], 'csv', 'en');
    expect(csv.toString('utf8')).toContain(`"'=1+1"`);
    expect(csv.toString('utf8')).toContain(`"'+PHC"`);

    const workbook = new ExcelJS.Workbook();
    // ExcelJS 4.4's Buffer declaration is incompatible with the Node Buffer type.
    // @ts-expect-error ExcelJS 4.4 models its runtime Buffer as an ArrayBuffer.
    await workbook.xlsx.load(await service.generate([row], 'xlsx', 'en'));
    const worksheet = workbook.getWorksheet('PHC Register');
    expect(worksheet?.getCell('A2').value).toBe("'=1+1");
    expect(worksheet?.getCell('C2').value).toBe("'+PHC");
  });

  it('embeds the Telugu-capable font in Telugu PDF exports', async () => {
    const pdf = await service.generate([row], 'pdf', 'te');
    const contents = pdf.toString('latin1');
    expect(contents).toContain('/FontFile2');
    expect(contents).toContain('/ToUnicode');
    expect(contents).toContain('NotoSansTelugu-Regular');
    expect(contents).toContain('<0c2a');
    expect(pdf.byteLength).toBeGreaterThan(3000);
  });
});
