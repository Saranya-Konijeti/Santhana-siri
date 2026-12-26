import {
  CoupleStatus,
  InvestigationStatus,
  PregnancyOutcomeType,
  SectionStatus,
  Sex,
} from '@prisma/client';

export type AnalyticsCouple = {
  id: string;
  status: CoupleStatus;
  registrationDate: Date;
  infertilityType: 'PRIMARY' | 'SECONDARY' | 'UNKNOWN';
  maleHistoryStatus: SectionStatus | null;
  femaleHistoryStatus: SectionStatus | null;
  examinations: { partnerSex: Sex; status: SectionStatus }[];
  investigations: { indicated: boolean; status: InvestigationStatus }[];
  referrals: { status: string }[];
  treatmentRequired: boolean;
  treatmentDates: Date[];
  pregnancyOutcomes: {
    outcome: PregnancyOutcomeType;
    achievedDate: Date | null;
    outcomeDate: Date | null;
  }[];
};

export type KpiResult = {
  code:
    | 'REGISTERED'
    | 'PRIMARY_PERCENT'
    | 'SECONDARY_PERCENT'
    | 'MALE_EVALUATION'
    | 'FEMALE_EVALUATION'
    | 'INVESTIGATION_COMPLETION'
    | 'SPECIALIST_REFERRAL'
    | 'TREATMENT_INITIATION'
    | 'CONCEPTION'
    | 'LIVE_BIRTH';
  numerator: number;
  denominator: number | null;
  rate: number | null;
  provisional: boolean;
};

const EXCLUDED_STATUSES = new Set<CoupleStatus>([
  CoupleStatus.CANCELLED,
  CoupleStatus.DUPLICATE,
]);

function uniqueEligible(couples: AnalyticsCouple[]): AnalyticsCouple[] {
  const unique = new Map<string, AnalyticsCouple>();
  for (const couple of couples) {
    if (!EXCLUDED_STATUSES.has(couple.status)) unique.set(couple.id, couple);
  }
  return [...unique.values()];
}

function percentage(numerator: number, denominator: number): number | null {
  return denominator === 0
    ? null
    : Math.round((numerator / denominator) * 1000) / 10;
}

function addCalendarMonths(date: Date, months: number): Date {
  const result = new Date(date);
  const day = result.getUTCDate();
  result.setUTCDate(1);
  result.setUTCMonth(result.getUTCMonth() + months);
  const lastDay = new Date(
    Date.UTC(result.getUTCFullYear(), result.getUTCMonth() + 1, 0),
  ).getUTCDate();
  result.setUTCDate(Math.min(day, lastDay));
  return result;
}

function inWindow(date: Date | null, start: Date, end: Date): boolean {
  return date !== null && date >= start && date <= end;
}

function cohortStarts(
  couples: AnalyticsCouple[],
  from: Date,
  toExclusive: Date,
): Map<string, Date> {
  const starts = new Map<string, Date>();
  for (const couple of uniqueEligible(couples)) {
    const dates = couple.treatmentDates
      .filter((date) => date >= from && date < toExclusive)
      .sort((a, b) => a.getTime() - b.getTime());
    if (dates[0]) starts.set(couple.id, dates[0]);
  }
  return starts;
}

/** Applies the programme's proposed KPI definitions to already-scoped data. */
export function calculateKpis(
  registrationData: AnalyticsCouple[],
  treatmentData: AnalyticsCouple[],
  from: Date,
  toExclusive: Date,
  asOf: Date,
): KpiResult[] {
  const couples = uniqueEligible(registrationData).filter(
    (couple) =>
      couple.registrationDate >= from && couple.registrationDate < toExclusive,
  );
  const count = couples.length;
  const typed = couples.filter(
    (couple) => couple.infertilityType !== 'UNKNOWN',
  );
  const evaluated = (partner: Sex) =>
    couples.filter((couple) => {
      const history =
        partner === Sex.MALE
          ? couple.maleHistoryStatus
          : couple.femaleHistoryStatus;
      return (
        history === SectionStatus.COMPLETE &&
        couple.examinations.some(
          (examination) =>
            examination.partnerSex === partner &&
            examination.status === SectionStatus.COMPLETE,
        )
      );
    }).length;
  const indicated = couples.filter((couple) =>
    couple.investigations.some((investigation) => investigation.indicated),
  );
  const treatmentRequired = couples.filter(
    (couple) => couple.treatmentRequired,
  );
  const treatmentStarted = treatmentRequired.filter(
    (couple) => couple.treatmentDates.length > 0,
  );
  const treatmentCohort = cohortStarts(treatmentData, from, toExclusive);
  const matureConception = [...treatmentCohort].filter(
    ([, start]) => asOf >= addCalendarMonths(start, 12),
  );
  const matureBirth = [...treatmentCohort].filter(
    ([, start]) => asOf >= addCalendarMonths(start, 21),
  );
  const outcomesByCouple = new Map(
    uniqueEligible(treatmentData).map((couple) => [
      couple.id,
      couple.pregnancyOutcomes,
    ]),
  );
  const conceived = matureConception.filter(([coupleId, start]) =>
    (outcomesByCouple.get(coupleId) ?? []).some((outcome) =>
      inWindow(outcome.achievedDate, start, addCalendarMonths(start, 12)),
    ),
  ).length;
  const liveBirths = matureBirth.filter(([coupleId, start]) =>
    (outcomesByCouple.get(coupleId) ?? []).some(
      (outcome) =>
        outcome.outcome === PregnancyOutcomeType.LIVE_BIRTH &&
        inWindow(outcome.outcomeDate, start, addCalendarMonths(start, 21)),
    ),
  ).length;
  const result = (
    code: KpiResult['code'],
    numerator: number,
    denominator: number | null,
    provisional = false,
  ): KpiResult => ({
    code,
    numerator,
    denominator,
    rate: denominator === null ? null : percentage(numerator, denominator),
    provisional,
  });

  return [
    result('REGISTERED', count, null),
    result(
      'PRIMARY_PERCENT',
      typed.filter((couple) => couple.infertilityType === 'PRIMARY').length,
      typed.length,
    ),
    result(
      'SECONDARY_PERCENT',
      typed.filter((couple) => couple.infertilityType === 'SECONDARY').length,
      typed.length,
    ),
    result('MALE_EVALUATION', evaluated(Sex.MALE), count),
    result('FEMALE_EVALUATION', evaluated(Sex.FEMALE), count),
    result(
      'INVESTIGATION_COMPLETION',
      indicated.filter((couple) =>
        couple.investigations
          .filter((investigation) => investigation.indicated)
          .every(
            (investigation) =>
              investigation.status === InvestigationStatus.REVIEWED,
          ),
      ).length,
      indicated.length,
    ),
    result(
      'SPECIALIST_REFERRAL',
      couples.filter((couple) => couple.referrals.length > 0).length,
      count,
    ),
    result(
      'TREATMENT_INITIATION',
      treatmentStarted.length,
      treatmentRequired.length,
    ),
    result(
      'CONCEPTION',
      conceived,
      matureConception.length,
      matureConception.length < treatmentCohort.size,
    ),
    result(
      'LIVE_BIRTH',
      liveBirths,
      matureBirth.length,
      matureBirth.length < treatmentCohort.size,
    ),
  ];
}
