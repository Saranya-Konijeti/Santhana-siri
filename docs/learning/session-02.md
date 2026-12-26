# Session 02 Learning

I built the full database foundation. The Prisma schema now separates organisations, people, couples, clinical history, counselling, referrals, investigations, documents, follow-ups and governance. I also added a migration with PostgreSQL sequences and check-character functions for programme IDs.

A registration is created as a transaction: a couple, two partner profiles and a couple registration are written together. The seed uses upserts, so repeating it does not create duplicate PHCs, villages, users, catalogue rows or couples.

The schema keeps Yes/No clinical questions as `YES`, `NO` or `NOT_ASKED`. This prevents an unanswered question from becoming a false negative. Sensitive sexual and safety data is stored in a separate model and may be field-encrypted later. Audit logs contain IDs and actions, not clinical values.

I chose separate models for female and male histories and examinations because the partners are evaluated independently. Investigation and referral rows remain coupled to the couple but keep status history separately.

## Viva questions

**Why use separate tables instead of JSON for the case sheet?** Separate columns give indexes, validation and clear field-to-spec mapping.

**Why are counselling sessions one-to-many?** A couple may attend many sessions over time.

**Why is a case-sheet version saved for each edit?** It prevents silent overwriting and allows sign-off locking.

**Why does the seed use Argon2?** The synthetic accounts never store plaintext passwords.
