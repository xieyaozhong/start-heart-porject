ALTER TABLE `naming_orders` ADD `amount_usd_cents` integer;--> statement-breakpoint
ALTER TABLE `naming_orders` ADD `paypal_slot` text;--> statement-breakpoint
CREATE UNIQUE INDEX `naming_orders_paypal_slot_unique` ON `naming_orders` (`paypal_slot`);