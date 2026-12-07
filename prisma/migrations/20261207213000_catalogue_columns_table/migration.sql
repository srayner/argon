-- CreateTable
CREATE TABLE `CatalogueColumn` (
    `id` VARCHAR(191) NOT NULL,
    `categoryId` VARCHAR(191) NOT NULL,
    `position` INTEGER NOT NULL,
    `propertyId` VARCHAR(191) NULL,
    `productField` ENUM('NAME', 'MANUFACTURER', 'MANUFACTURER_PART_NO', 'SUPPLIER', 'SUPPLIER_PART_NO') NULL,

    UNIQUE INDEX `CatalogueColumn_categoryId_position_key`(`categoryId`, `position`),
    UNIQUE INDEX `CatalogueColumn_categoryId_propertyId_key`(`categoryId`, `propertyId`),
    UNIQUE INDEX `CatalogueColumn_categoryId_productField_key`(`categoryId`, `productField`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `CatalogueSortKey` (
    `id` VARCHAR(191) NOT NULL,
    `categoryId` VARCHAR(191) NOT NULL,
    `position` INTEGER NOT NULL,
    `direction` ENUM('ASC', 'DESC') NOT NULL DEFAULT 'ASC',
    `propertyId` VARCHAR(191) NULL,
    `productField` ENUM('NAME', 'MANUFACTURER', 'MANUFACTURER_PART_NO', 'SUPPLIER', 'SUPPLIER_PART_NO') NULL,

    UNIQUE INDEX `CatalogueSortKey_categoryId_position_key`(`categoryId`, `position`),
    UNIQUE INDEX `CatalogueSortKey_categoryId_propertyId_key`(`categoryId`, `propertyId`),
    UNIQUE INDEX `CatalogueSortKey_categoryId_productField_key`(`categoryId`, `productField`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `CatalogueColumn` ADD CONSTRAINT `CatalogueColumn_categoryId_fkey` FOREIGN KEY (`categoryId`) REFERENCES `Category`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `CatalogueColumn` ADD CONSTRAINT `CatalogueColumn_propertyId_fkey` FOREIGN KEY (`propertyId`) REFERENCES `Property`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `CatalogueSortKey` ADD CONSTRAINT `CatalogueSortKey_categoryId_fkey` FOREIGN KEY (`categoryId`) REFERENCES `Category`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `CatalogueSortKey` ADD CONSTRAINT `CatalogueSortKey_propertyId_fkey` FOREIGN KEY (`propertyId`) REFERENCES `Property`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- Backfill
INSERT INTO `CatalogueColumn` (`id`, `categoryId`, `position`, `propertyId`)
SELECT UUID(), a.`categoryId`, COUNT(b.`id`), a.`id`
FROM `Property` a
LEFT JOIN `Property` b
    ON b.`categoryId` = a.`categoryId`
    AND b.`showInCatalogue` = true
    AND (b.`position` < a.`position`
        OR (b.`position` = a.`position` AND b.`createdAt` < a.`createdAt`)
        OR (b.`position` = a.`position` AND b.`createdAt` = a.`createdAt` AND b.`id` < a.`id`))
WHERE a.`showInCatalogue` = true
GROUP BY a.`id`, a.`categoryId`;

-- DropForeignKey
ALTER TABLE `Property` DROP FOREIGN KEY `Property_categoryId_fkey`;

-- DropIndex
DROP INDEX `Property_categoryId_position_idx` ON `Property`;

-- AlterTable
ALTER TABLE `Property` DROP COLUMN `position`,
    DROP COLUMN `showInCatalogue`;

-- AddForeignKey
ALTER TABLE `Property` ADD CONSTRAINT `Property_categoryId_fkey` FOREIGN KEY (`categoryId`) REFERENCES `Category`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
