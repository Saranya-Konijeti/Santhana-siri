import { caseSummarySchema } from '@santhana/validation';

describe('clinical summary validation', () => {
  it('normalizes a blank staff-selected referral priority to null', () => {
    const summary = caseSummarySchema.parse({
      provisionalDiagnosis: 'Synthetic diagnosis',
      identifiedRiskFactors: null,
      managementAdvised: null,
      referralRecommendation: null,
      referralPriority: '',
      treatmentRequiredDecision: 'NOT_ASKED',
      nextFollowUpDate: null,
    });

    expect(summary.referralPriority).toBeNull();
  });
});
