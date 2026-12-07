-- AlterTable
ALTER TABLE `Property` ADD COLUMN `position` INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN `showInCatalogue` BOOLEAN NOT NULL DEFAULT true;

-- CreateIndex
CREATE INDEX `Property_categoryId_position_idx` ON `Property`(`categoryId`, `position`);

-- Backfill
UPDATE `Property` p
JOIN (
    SELECT a.`id`, COUNT(b.`id`) AS `pos`
    FROM `Property` a
    LEFT JOIN `Property` b
        ON b.`categoryId` = a.`categoryId`
        AND (b.`createdAt` < a.`createdAt` OR (b.`createdAt` = a.`createdAt` AND b.`id` < a.`id`))
    GROUP BY a.`id`
) ranked ON ranked.`id` = p.`id`
SET p.`position` = ranked.`pos`;
