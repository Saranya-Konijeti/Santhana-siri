import { PrismaClient, Role, Sex, CoupleStatus, InfertilityType, YesNoUnknown } from '@prisma/client';
import * as argon2 from 'argon2';
import { generateCoupleId, generatePersonId } from '../src/common/id-generator';

const prisma = new PrismaClient();

const syntheticPasswordHash = () =>
  argon2.hash('SyntheticOnly!2026', {
    type: argon2.argon2id,
    memoryCost: 19456,
    timeCost: 3,
    parallelism: 1,
  });

async function main(): Promise<void> {
  const passwordHash = await syntheticPasswordHash();

  await prisma.$transaction(async (tx) => {
    const phcSeeds = [
      { code: 'PHC-WG-01', name: 'Synthetic PHC One', type: 'PHC' },
      { code: 'PHC-WG-02', name: 'Synthetic PHC Two', type: 'PHC' },
      { code: 'UPHC-WG-01', name: 'Synthetic UPHC One', type: 'UPHC' },
    ];

    const phcs: Array<{ id: string }> = [];
    for (const seed of phcSeeds) {
      phcs.push(
        await tx.pHC.upsert({
          where: { code: seed.code },
          update: { name: seed.name, type: seed.type },
          create: seed,
        }),
      );
    }

    const villageNames = [
      ['Synthetic Village A', 'Synthetic Village B'],
      ['Synthetic Village C', 'Synthetic Village D'],
      ['Synthetic Village E', 'Synthetic Village F'],
    ];
    const villages: Array<{ id: string; phcId: string; name: string }> = [];
    for (let index = 0; index < phcs.length; index += 1) {
      for (const name of villageNames[index]) {
        villages.push(
          await tx.village.upsert({
            where: { phcId_name: { phcId: phcs[index].id, name } },
            update: {},
            create: { phcId: phcs[index].id, name },
          }),
        );
      }
    }

    const staffSeeds = [
      { username: 'synthetic.admin', role: Role.ADMIN, personName: 'Synthetic Administrator', sex: Sex.UNKNOWN },
      { username: 'synthetic.doctor1', role: Role.DOCTOR, personName: 'Synthetic Doctor One', sex: Sex.MALE },
      { username: 'synthetic.doctor2', role: Role.DOCTOR, personName: 'Synthetic Doctor Two', sex: Sex.FEMALE },
      { username: 'synthetic.counsellor1', role: Role.COUNSELLOR, personName: 'Synthetic Counsellor One', sex: Sex.MALE },
      { username: 'synthetic.counsellor2', role: Role.COUNSELLOR, personName: 'Synthetic Counsellor Two', sex: Sex.FEMALE },
      { username: 'synthetic.counsellor3', role: Role.COUNSELLOR, personName: 'Synthetic Counsellor Three', sex: Sex.MALE },
      { username: 'synthetic.counsellor4', role: Role.COUNSELLOR, personName: 'Synthetic Counsellor Four', sex: Sex.FEMALE },
    ];

    const staffProfiles: Record<string, { id: string }> = {};
    for (let index = 0; index < staffSeeds.length; index += 1) {
      const seed = staffSeeds[index];
      const personId = generatePersonId(1000 + index, 2026);
      const person = await tx.person.upsert({
        where: { personId },
        update: { name: seed.personName, sex: seed.sex, active: true },
        create: { personId, name: seed.personName, sex: seed.sex, active: true },
      });
      await tx.user.upsert({
        where: { username: seed.username },
        update: { role: seed.role, passwordHash, active: true, personId: person.id },
        create: { username: seed.username, role: seed.role, passwordHash, active: true, personId: person.id },
      });
    }

    const doctorUsers = await tx.user.findMany({
      where: { role: Role.DOCTOR },
      orderBy: { username: 'asc' },
    });
    for (let index = 0; index < doctorUsers.length; index += 1) {
      const doctor = await tx.doctorProfile.upsert({
        where: { userId: doctorUsers[index].id },
        update: { designation: 'Synthetic Medical Officer' },
        create: { userId: doctorUsers[index].id, designation: 'Synthetic Medical Officer' },
      });
      staffProfiles[doctorUsers[index].username] = doctor;
      await tx.doctorAssignment.upsert({
        where: { doctorId_phcId: { doctorId: doctor.id, phcId: phcs[index % phcs.length].id } },
        update: { active: true },
        create: { doctorId: doctor.id, phcId: phcs[index % phcs.length].id, active: true },
      });
    }

    const counsellorUsers = await tx.user.findMany({
      where: { role: Role.COUNSELLOR },
      orderBy: { username: 'asc' },
    });
    const counsellorProfiles: Array<{ id: string }> = [];
    for (let counsellorIndex = 1; counsellorIndex <= counsellorUsers.length; counsellorIndex += 1) {
      const user = counsellorUsers[counsellorIndex - 1];
      const profile = await tx.counsellorProfile.upsert({
        where: { userId: user.id },
        update: { designation: 'Synthetic Health Supervisor / Health Educator', counsellorId: `COUNSELLOR-${String(counsellorIndex).padStart(6, '0')}` },
        create: { counsellorId: `COUNSELLOR-${String(counsellorIndex).padStart(6, '0')}`, userId: user.id, designation: 'Synthetic Health Supervisor / Health Educator' },
      });
      counsellorProfiles.push(profile);
      await tx.counsellorAssignment.upsert({
        where: {
          counsellorId_phcId: {
            counsellorId: profile.id,
            phcId: phcs[(counsellorIndex - 1) % phcs.length].id,
          },
        },
        update: { active: true },
        create: {
          counsellorId: profile.id,
          phcId: phcs[(counsellorIndex - 1) % phcs.length].id,
          active: true,
        },
      });
    }

    for (let index = 0; index < 2; index += 1) {
      const team = await tx.counsellingTeam.upsert({
        where: { name: `Synthetic Team ${index + 1}` },
        update: { active: true },
        create: { name: `Synthetic Team ${index + 1}`, active: true },
      });
      for (const profile of counsellorProfiles.slice(index * 2, index * 2 + 2)) {
        await tx.counsellingTeamMember.upsert({
          where: { teamId_counsellorId: { teamId: team.id, counsellorId: profile.id } },
          update: {},
          create: { teamId: team.id, counsellorId: profile.id },
        });
      }
    }

    const catalogue = [
      ['TVUS_AFC', 'Transvaginal ultrasound with AFC', 'ట్రాన్స్‌వాజినల్ అల్ట్రాసౌండ్ AFC'],
      ['TSH', 'TSH', 'TSH'],
      ['PROLACTIN_F', 'Prolactin', 'ప్రోలాక్టిన్'],
      ['AMH', 'AMH', 'AMH'],
      ['DAY2_5_FSH_LH_E2', 'Day 2-5 FSH/LH/E2', 'రోజు 2-5 FSH/LH/E2'],
      ['MID_LUTEAL_PROGESTERONE', 'Mid-luteal progesterone', 'మధ్య-ల్యూటల్ ప్రోజెస్టరాన్'],
      ['HSG_HYCosy', 'HSG/HyCoSy', 'HSG/HyCoSy'],
      ['TESTOSTERONE_F', 'Testosterone', 'టెస్టోస్టిరాన్'],
      ['DHEAS', 'DHEAS', 'DHEAS'],
      ['17_OHP', '17-OHP', '17-OHP'],
      ['GLUCOSE_HBA1C', 'Glucose/HbA1c', 'గ్లూకోజ్/HbA1c'],
      ['HYSTEROSCOPY', 'Hysteroscopy', 'హిస్టెరోస్కోపీ'],
      ['LAPARoscopy', 'Laparoscopy', 'లాపరోస్కోపీ'],
      ['SEMEN', 'Semen analysis', 'వీర్య విశ్లేషణ'],
      ['SEMEN_REPEAT', 'Repeat semen analysis', 'పునరావృత వీర్య విశ్లేషణ'],
      ['FSH_M', 'FSH', 'FSH'],
      ['TESTOSTERONE_M', 'Testosterone', 'టెస్టోస్టిరాన్'],
      ['LH_M', 'LH', 'LH'],
      ['PROLACTIN_M', 'Prolactin', 'ప్రోలాక్టిన్'],
      ['E2_M', 'E2', 'E2'],
      ['TSH_M', 'TSH', 'TSH'],
      ['SCROTAL_DOPPLER', 'Scrotal Doppler', 'స్క్రోటల్ డాప్లర్'],
      ['TRUS', 'TRUS', 'TRUS'],
      ['KARYOTYPE', 'Karyotype', 'కార్యోటైప్'],
      ['Y_MICRODELETION', 'Y-microdeletion', 'Y-మైక్రోడిలేషన్'],
      ['CFTR', 'CFTR', 'CFTR'],
      ['SPERM_DNA_FRAGMENTATION', 'Sperm DNA fragmentation', 'స్పెర్మ్ DNA ఫ్రాగ్మెంటేషన్'],
      ['ANTISPERM_ANTIBODY', 'Antisperm antibody', 'ఆంటిస్పెర్మ్ ప్రతిరక్షకం'],
    ] as const;

    for (const [code, english, telugu] of catalogue) {
      const partnerSex = code.includes('_M') || ['SEMEN', 'SEMEN_REPEAT', 'SCROTAL_DOPPLER', 'TRUS', 'KARYOTYPE', 'Y_MICRODELETION', 'CFTR', 'SPERM_DNA_FRAGMENTATION', 'ANTISPERM_ANTIBODY'].includes(code)
        ? Sex.MALE
        : Sex.FEMALE;
      await tx.investigationCatalogue.upsert({
        where: { code },
        update: { nameEnglish: english, nameTelugu: telugu, partnerSex, active: true },
        create: {
          code,
          nameEnglish: english,
          nameTelugu: telugu,
          partnerSex,
          active: true,
          staffNoteEnglish: code === 'SEMEN'
            ? 'A single abnormal semen analysis does not establish sterility.'
            : code === 'AMH'
              ? 'AMH alone does not predict natural conception or diagnose infertility.'
              : code === 'TVUS_AFC'
                ? 'Pelvic ultrasound does not establish tubal patency.'
                : null,
        },
      });
    }

    const statuses = [
      CoupleStatus.REGISTERED,
      CoupleStatus.ASSESSMENT_PENDING,
      CoupleStatus.ACTIVE,
      CoupleStatus.REFERRAL_PENDING,
      CoupleStatus.FOLLOW_UP,
      CoupleStatus.CLOSED,
    ];

    for (let index = 1; index <= 30; index += 1) {
      const phcIndex = (index - 1) % phcs.length;
      const village = villages.filter((item) => item.phcId === phcs[phcIndex].id)[(index - 1) % 2];
      const coupleId = generateCoupleId(100 + index, 2026);
      const femalePersonId = generatePersonId(2000 + index * 2 - 1, 2026);
      const malePersonId = generatePersonId(2000 + index * 2, 2026);
      const femaleName = `Synthetic Female ${String(index).padStart(2, '0')}`;
      const maleName = `Synthetic Male ${String(index).padStart(2, '0')}`;
      const femaleAge = 24 + (index % 18);
      const maleAge = 28 + (index % 18);

      const femalePerson = await tx.person.upsert({
        where: { personId: femalePersonId },
        update: { name: femaleName, sex: Sex.FEMALE, age: femaleAge, active: true },
        create: { personId: femalePersonId, name: femaleName, sex: Sex.FEMALE, age: femaleAge, active: true },
      });
      const malePerson = await tx.person.upsert({
        where: { personId: malePersonId },
        update: { name: maleName, sex: Sex.MALE, age: maleAge, active: true },
        create: { personId: malePersonId, name: maleName, sex: Sex.MALE, age: maleAge, active: true },
      });

      await tx.couple.upsert({
        where: { coupleId },
        update: { status: statuses[index % statuses.length], phcId: phcs[phcIndex].id, villageId: village.id },
        create: {
          coupleId,
          status: statuses[index % statuses.length],
          phcId: phcs[phcIndex].id,
          villageId: village.id,
        },
      });
      const couple = await tx.couple.findUniqueOrThrow({ where: { coupleId } });

      await tx.partnerProfile.upsert({
        where: { coupleId_sex: { coupleId: couple.id, sex: Sex.FEMALE } },
        update: { personId: femalePerson.id, isPrimaryContact: true },
        create: { coupleId: couple.id, personId: femalePerson.id, sex: Sex.FEMALE, isPrimaryContact: true },
      });
      await tx.partnerProfile.upsert({
        where: { coupleId_sex: { coupleId: couple.id, sex: Sex.MALE } },
        update: { personId: malePerson.id, isPrimaryContact: false },
        create: { coupleId: couple.id, personId: malePerson.id, sex: Sex.MALE, isPrimaryContact: false },
      });

      await tx.coupleRegistration.upsert({
        where: { coupleId: couple.id },
        update: {},
        create: {
          coupleId: couple.id,
          registrationDate: new Date(Date.UTC(2026, (index - 1) % 12, 1 + (index % 20))),
          address: `Synthetic address ${index}, ${village.name}`,
          contactNumber: `9000${String(index).padStart(6, '0')}`,
          femaleName,
          femaleAge,
          maleName,
          maleAge,
          femaleOccupation: 'Synthetic occupation',
          maleOccupation: 'Synthetic occupation',
          dateOfMarriage: new Date(Date.UTC(2022, 0, 1)),
          durationOfMarriageMonths: 36 + index,
          durationOfCohabitationMonths: 36 + index,
          consanguineousMarriage: YesNoUnknown.NOT_ASKED,
          infertilityType: index % 4 === 0 ? InfertilityType.SECONDARY : InfertilityType.PRIMARY,
          infertilityDuration: index % 3 === 0 ? '1-2_YEARS' : '2-5_YEARS',
          referredBy: 'Synthetic ANM',
          previousFacilityConsulted: 'Synthetic government facility',
        },
      });

      const username = `synthetic.couple${String(index).padStart(3, '0')}`;
      await tx.user.upsert({
        where: { username },
        update: { role: Role.COUPLE, passwordHash, active: true, personId: femalePerson.id },
        create: { username, role: Role.COUPLE, passwordHash, active: true, personId: femalePerson.id },
      });

      const counsellor = counsellorProfiles[(index - 1) % counsellorProfiles.length];
      const existingAssignment = await tx.coupleAssignment.findFirst({
        where: { coupleId: couple.id, active: true },
      });
      if (!existingAssignment) {
        await tx.coupleAssignment.create({
          data: { coupleId: couple.id, counsellorId: counsellor.id, active: true },
        });
      }
    }

    await tx.announcement.upsert({
      where: { id: 'synthetic-foundation-announcement' },
      update: {},
      create: {
        id: 'synthetic-foundation-announcement',
        titleEnglish: 'Synthetic programme information',
        titleTelugu: 'సింథెటిక్ కార్యక్రమ సమాచారం',
        bodyEnglish: 'This is clearly synthetic foundation seed content.',
        bodyTelugu: 'ఇది స్పష్టంగా సింథెటిక్ ఫౌండేషన్ సీడ్ సమాచారం.',
        published: false,
      },
    });
  });

  await prisma.$queryRaw`
    SELECT
      setval(
        'couple_id_seq',
        GREATEST(
          (SELECT last_value FROM couple_id_seq),
          COALESCE(
            (SELECT MAX(regexp_replace("coupleId", '^SL-WG-[0-9]{4}-([0-9]+)(-[0-9A-Z])?$', '\\1')::BIGINT)
             FROM "Couple"),
            1
          )
        ),
        true
      ),
      setval(
        'person_id_seq',
        GREATEST(
          (SELECT last_value FROM person_id_seq),
          COALESCE(
            (SELECT MAX(regexp_replace("personId", '^SLP-WG-[0-9]{4}-([0-9]+)(-[0-9A-Z])?$', '\\1')::BIGINT)
             FROM "Person"),
            1
          )
        ),
        true
      )
  `;
  console.log('Synthetic seed completed: 3 PHCs, 6 villages, 30 couples and four roles.');
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
