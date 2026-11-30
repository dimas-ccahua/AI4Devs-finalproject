-- CreateEnum
CREATE TYPE "formation_type" AS ENUM ('COURSE', 'SPECIALIZED_PROGRAM', 'DIPLOMA', 'MASTERS', 'DOCTORATE', 'SELF_STUDY_PATH', 'OTHER');

-- CreateTable
CREATE TABLE "formations" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "name" VARCHAR(200) NOT NULL,
    "type" "formation_type" NOT NULL,
    "category" VARCHAR(100),
    "institution" VARCHAR(150),
    "url" VARCHAR(2048),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "formations_pkey" PRIMARY KEY ("id")
);

-- AddCheckConstraint (añadida a mano: Prisma no declara CHECK en el esquema).
-- Exige al menos un carácter que String.prototype.trim de JavaScript no elimine.
ALTER TABLE "formations" ADD CONSTRAINT "formations_name_not_blank_check"
    CHECK ("name" ~ '[^\t\n\v\f\r \u00A0\u1680\u2000-\u200A\u2028\u2029\u202F\u205F\u3000\uFEFF]');
