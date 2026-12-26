import { Prisma, PrismaClient, YesNoUnknown } from '@prisma/client';
import { encryptSensitiveJson } from '../src/common/field-encryption';

const prisma = new PrismaClient();

async function main(): Promise<void> {
  const rows = await prisma.sexualHistory.findMany({
    where: {
      OR: [
        { legacyIntercourseFrequency: { not: null } },
        { legacyPainDuringIntercourse: { not: YesNoUnknown.NOT_ASKED } },
        {
          legacyErectileOrEjaculatoryDifficulties: {
            not: YesNoUnknown.NOT_ASKED,
          },
        },
        { legacyVaginalDryness: { not: YesNoUnknown.NOT_ASKED } },
        {
          legacySexualDysfunctionAffectingConception: {
            not: YesNoUnknown.NOT_ASKED,
          },
        },
        { legacyPastContraceptiveUse: { not: null } },
        { legacyTraumaOrSafetyConcern: { not: null } },
        { legacyFemalePrivateNotes: { not: null } },
        { legacyMalePrivateNotes: { not: null } },
      ],
    },
  });

  if (rows.length === 0) {
    console.log('No legacy plaintext sexual-history data requires encryption.');
    return;
  }

  const key = process.env.CASE_SHEET_ENCRYPTION_KEY;
  if (!key && rows.some((row) => !row.encryptedPayload)) {
    throw new Error(
      'Set CASE_SHEET_ENCRYPTION_KEY before migrating legacy sexual-history data.',
    );
  }

  await prisma.$transaction(async (tx) => {
    for (const row of rows) {
      const encryptedPayload =
        row.encryptedPayload ??
        encryptSensitiveJson(
          {
            intercourseFrequency: row.legacyIntercourseFrequency,
            painDuringIntercourse: row.legacyPainDuringIntercourse,
            erectileOrEjaculatoryDifficulties:
              row.legacyErectileOrEjaculatoryDifficulties,
            vaginalDryness: row.legacyVaginalDryness,
            sexualDysfunctionAffectingConception:
              row.legacySexualDysfunctionAffectingConception,
            pastContraceptiveUse: row.legacyPastContraceptiveUse,
            traumaOrSafetyConcern: row.legacyTraumaOrSafetyConcern,
            femalePrivateNotes: row.legacyFemalePrivateNotes,
            malePrivateNotes: row.legacyMalePrivateNotes,
          },
          key!,
        );

      await tx.sexualHistory.update({
        where: { id: row.id },
        data: {
          encryptedPayload: encryptedPayload as Prisma.InputJsonValue,
          encryptedAtRest: true,
          legacyIntercourseFrequency: null,
          legacyPainDuringIntercourse: YesNoUnknown.NOT_ASKED,
          legacyErectileOrEjaculatoryDifficulties: YesNoUnknown.NOT_ASKED,
          legacyVaginalDryness: YesNoUnknown.NOT_ASKED,
          legacySexualDysfunctionAffectingConception:
            YesNoUnknown.NOT_ASKED,
          legacyPastContraceptiveUse: null,
          legacyTraumaOrSafetyConcern: null,
          legacyFemalePrivateNotes: null,
          legacyMalePrivateNotes: null,
        },
      });
    }
  });

  console.log(`Encrypted and cleared ${rows.length} legacy sexual-history rows.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
