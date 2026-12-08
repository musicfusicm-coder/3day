CREATE TABLE `migration` (
	`name` text PRIMARY KEY NOT NULL,
	`cursor` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `records` (
	`key` text PRIMARY KEY NOT NULL,
	`value` text NOT NULL,
	`etag` text NOT NULL,
	`kind` text NOT NULL,
	`model` text,
	`actor` text,
	`created` text NOT NULL,
	`category` text,
	`mode` text,
	`search` text
);
--> statement-breakpoint
CREATE INDEX `catalog_order` ON `records` (`kind`,`created`,`key`);--> statement-breakpoint
CREATE INDEX `author_order` ON `records` (`kind`,`actor`,`created`,`key`);--> statement-breakpoint
CREATE INDEX `model_children` ON `records` (`model`,`kind`,`created`,`key`);