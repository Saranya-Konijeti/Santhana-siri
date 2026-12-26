import {
  CoupleStatus,
  InvestigationStatus,
  PregnancyOutcomeType,
  SectionStatus,
  Sex,
} from '@prisma/client';
import { calculateKpis, type AnalyticsCouple } from './kpi-calculator';

const from = new Date('2024-01-01T00:00:00.000Z');
const to = new Date('2025-01-01T00:00:00.000Z');
const asOf = new Date('2026-01-15T00:00:00.000Z');

function couple(
  id: string,
  fields: Partial<AnalyticsCouple> = {},
): AnalyticsCouple {
  return {
    id,
    status: CoupleStatus.ACTIVE,
    registrationDate: new Date('2024-02-01T00:00:00.000Z'),
    infertilityType: 'UNKNOWN',
    maleHistoryStatus: null,
    femaleHistoryStatus: null,
    examinations: [],
    investigations: [],
    referrals: [],
    treatmentRequired: false,
    treatmentDates: [],
    pregnancyOutcomes: [],
    ...fields,
  };
}

describe('calculateKpis', () => {
  it('matches the hand-calculated fixture for all ten programme KPIs', () => {
    const primary = couple('a', {
      infertilityType: 'PRIMARY',
      maleHistoryStatus: SectionStatus.COMPLETE,
      femaleHistoryStatus: SectionStatus.COMPLETE,
      examinations: [
        { partnerSex: Sex.MALE, status: SectionStatus.COMPLETE },
        { partnerSex: Sex.FEMALE, status: SectionStatus.COMPLETE },
      ],
      investigations: [
        { indicated: true, status: InvestigationStatus.REVIEWED },
      ],
      referrals: [{ status: 'ATTENDED' }],
      treatmentRequired: true,
      treatmentDates: [new Date('2024-01-15T00:00:00.000Z')],
      pregnancyOutcomes: [
        {
          outcome: PregnancyOutcomeType.LIVE_BIRTH,
          achievedDate: new Date('2024-04-15T00:00:00.000Z'),
          outcomeDate: new Date('2024-12-15T00:00:00.000Z'),
        },
      ],
    });
    const secondary = couple('b', {
      infertilityType: 'SECONDARY',
      femaleHistoryStatus: SectionStatus.COMPLETE,
      examinations: [
        { partnerSex: Sex.FEMALE, status: SectionStatus.COMPLETE },
      ],
      investigations: [
        { indicated: true, status: InvestigationStatus.ADVISED },
      ],
      treatmentRequired: true,
      treatmentDates: [new Date('2024-08-01T00:00:00.000Z')],
    });
    const unknown = couple('c', {
      registrationDate: new Date('2024-03-01T00:00:00.000Z'),
      referrals: [{ status: 'CANCELLED' }],
    });
    const cancelled = couple('d', { status: CoupleStatus.CANCELLED });
    const duplicate = couple('e', { status: CoupleStatus.DUPLICATE });

    const kpis = calculateKpis(
      [primary, secondary, unknown, cancelled, duplicate],
      [primary, secondary],
      from,
      to,
      asOf,
    );

    expect(kpis).toEqual([
      {
        code: 'REGISTERED',
        numerator: 3,
        denominator: null,
        rate: null,
        provisional: false,
      },
      {
        code: 'PRIMARY_PERCENT',
        numerator: 1,
        denominator: 2,
        rate: 50,
        provisional: false,
      },
      {
        code: 'SECONDARY_PERCENT',
        numerator: 1,
        denominator: 2,
        rate: 50,
        provisional: false,
      },
      {
        code: 'MALE_EVALUATION',
        numerator: 1,
        denominator: 3,
        rate: 33.3,
        provisional: false,
      },
      {
        code: 'FEMALE_EVALUATION',
        numerator: 2,
        denominator: 3,
        rate: 66.7,
        provisional: false,
      },
      {
        code: 'INVESTIGATION_COMPLETION',
        numerator: 1,
        denominator: 2,
        rate: 50,
        provisional: false,
      },
      {
        code: 'SPECIALIST_REFERRAL',
        numerator: 2,
        denominator: 3,
        rate: 66.7,
        provisional: false,
      },
      {
        code: 'TREATMENT_INITIATION',
        numerator: 2,
        denominator: 2,
        rate: 100,
        provisional: false,
      },
      {
        code: 'CONCEPTION',
        numerator: 1,
        denominator: 2,
        rate: 50,
        provisional: false,
      },
      {
        code: 'LIVE_BIRTH',
        numerator: 1,
        denominator: 1,
        rate: 100,
        provisional: true,
      },
    ]);
  });

  it('returns unavailable rates for empty denominators and changes when records change', () => {
    const baseline = calculateKpis([], [], from, to, asOf);
    expect(baseline.every((kpi) => kpi.rate === null)).toBe(true);
    const registered = couple('new');
    const changed = calculateKpis([registered], [], from, to, asOf);
    expect(changed[0].numerator).toBe(1);
    expect(changed[3].denominator).toBe(1);
  });

  it('uses the registration cohort for treatment initiation and separates conception from birth cohorts', () => {
    const required = couple('required', {
      registrationDate: new Date('2024-02-01T00:00:00.000Z'),
      treatmentRequired: true,
      treatmentDates: [new Date('2025-02-01T00:00:00.000Z')],
    });
    const lateConception = couple('late', {
      treatmentDates: [new Date('2024-02-15T00:00:00.000Z')],
      pregnancyOutcomes: [
        {
          outcome: PregnancyOutcomeType.LIVE_BIRTH,
          achievedDate: new Date('2025-03-01T00:00:00.000Z'),
          outcomeDate: new Date('2025-10-01T00:00:00.000Z'),
        },
      ],
    });
    const timelyConception = couple('timely', {
      treatmentDates: [new Date('2024-03-15T00:00:00.000Z')],
      pregnancyOutcomes: [
        {
          outcome: PregnancyOutcomeType.ONGOING,
          achievedDate: new Date('2024-06-15T00:00:00.000Z'),
          outcomeDate: null,
        },
      ],
    });
    const result = calculateKpis(
      [required],
      [required, lateConception, timelyConception],
      from,
      to,
      new Date('2026-01-15T00:00:00.000Z'),
    );

    expect(
      result.find((item) => item.code === 'TREATMENT_INITIATION'),
    ).toMatchObject({
      numerator: 1,
      denominator: 1,
      rate: 100,
    });
    expect(result.find((item) => item.code === 'CONCEPTION')).toMatchObject({
      numerator: 1,
      denominator: 2,
      rate: 50,
    });
    expect(result.find((item) => item.code === 'LIVE_BIRTH')).toMatchObject({
      numerator: 1,
      denominator: 2,
      rate: 50,
    });
  });
});
