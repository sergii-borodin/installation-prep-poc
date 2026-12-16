-- CreateTable
CREATE TABLE "Measurement" (
    "id" TEXT NOT NULL,
    "photoId" TEXT NOT NULL,
    "points" JSONB NOT NULL,
    "reference" TEXT NOT NULL,
    "referenceMeters" DOUBLE PRECISION NOT NULL,
    "boomMeters" DOUBLE PRECISION NOT NULL,
    "stickMeters" DOUBLE PRECISION NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Measurement_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Measurement_photoId_key" ON "Measurement"("photoId");

-- AddForeignKey
ALTER TABLE "Measurement" ADD CONSTRAINT "Measurement_photoId_fkey" FOREIGN KEY ("photoId") REFERENCES "Photo"("id") ON DELETE CASCADE ON UPDATE CASCADE;
