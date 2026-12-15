-- CreateEnum
CREATE TYPE "SystemType" AS ENUM ('TWO_D', 'THREE_D');

-- CreateEnum
CREATE TYPE "ScreenSize" AS ENUM ('INCH_8', 'INCH_10');

-- CreateEnum
CREATE TYPE "AntennaPosition" AS ENUM ('CAB_ROOF', 'COUNTERWEIGHT');

-- CreateEnum
CREATE TYPE "MachineLocation" AS ENUM ('YARD', 'SITE', 'DEALER');

-- AlterTable
ALTER TABLE "SalesOrder" DROP COLUMN "antenna",
DROP COLUMN "machine",
ADD COLUMN     "acOnRoof" BOOLEAN,
ADD COLUMN     "antennaPosition" "AntennaPosition" NOT NULL,
ADD COLUMN     "brand" TEXT,
ADD COLUMN     "machineLocation" "MachineLocation",
ADD COLUMN     "model" TEXT,
ADD COLUMN     "operatingWeight" DOUBLE PRECISION,
ADD COLUMN     "swingBoom" BOOLEAN NOT NULL,
ADD COLUMN     "systemType" "SystemType" NOT NULL,
ADD COLUMN     "tiltrotatorBrand" TEXT,
ADD COLUMN     "year" INTEGER,
DROP COLUMN "tiltrotator",
ADD COLUMN     "tiltrotator" BOOLEAN NOT NULL,
DROP COLUMN "screen",
ADD COLUMN     "screen" "ScreenSize" NOT NULL;
