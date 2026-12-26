-- CreateTable
CREATE TABLE "blocks" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "formation_id" UUID NOT NULL,
    "title" VARCHAR(200) NOT NULL,
    "position" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "blocks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lessons" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "block_id" UUID NOT NULL,
    "title" VARCHAR(200) NOT NULL,
    "description" TEXT,
    "position" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "lessons_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "blocks_formation_id_position_key" ON "blocks"("formation_id", "position");

-- CreateIndex
CREATE UNIQUE INDEX "lessons_block_id_position_key" ON "lessons"("block_id", "position");

-- AddForeignKey
ALTER TABLE "blocks" ADD CONSTRAINT "blocks_formation_id_fkey" FOREIGN KEY ("formation_id") REFERENCES "formations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lessons" ADD CONSTRAINT "lessons_block_id_fkey" FOREIGN KEY ("block_id") REFERENCES "blocks"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddCheckConstraint (añadidas a mano: Prisma no declara CHECK en el esquema).
-- El título debe tener al menos un carácter que String.prototype.trim de
-- JavaScript no elimine, igual que formations_name_not_blank_check.
ALTER TABLE "blocks" ADD CONSTRAINT "blocks_title_not_blank_check"
    CHECK ("title" ~ '[^\t\n\v\f\r \u00A0\u1680\u2000-\u200A\u2028\u2029\u202F\u205F\u3000\uFEFF]');

ALTER TABLE "lessons" ADD CONSTRAINT "lessons_title_not_blank_check"
    CHECK ("title" ~ '[^\t\n\v\f\r \u00A0\u1680\u2000-\u200A\u2028\u2029\u202F\u205F\u3000\uFEFF]');

-- La posición no puede ser negativa.
ALTER TABLE "blocks" ADD CONSTRAINT "blocks_position_check" CHECK ("position" >= 0);

ALTER TABLE "lessons" ADD CONSTRAINT "lessons_position_check" CHECK ("position" >= 0);
