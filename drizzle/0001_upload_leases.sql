CREATE TABLE `upload_leases` (
	`id` text PRIMARY KEY NOT NULL,
	`actor` text NOT NULL,
	`expires` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `upload_actor` ON `upload_leases` (`actor`,`expires`);--> statement-breakpoint
CREATE INDEX `upload_expiry` ON `upload_leases` (`expires`);