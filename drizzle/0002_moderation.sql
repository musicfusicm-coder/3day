CREATE TABLE `blocked_authors` (
	`actor` text PRIMARY KEY NOT NULL
);
--> statement-breakpoint
CREATE TABLE `moderation_log` (
	`id` text PRIMARY KEY NOT NULL,
	`actor` text NOT NULL,
	`action` text NOT NULL,
	`target` text NOT NULL,
	`date` text NOT NULL
);
--> statement-breakpoint
ALTER TABLE `records` ADD `hidden` integer DEFAULT 0 NOT NULL;
--> statement-breakpoint
UPDATE records SET hidden=1 WHERE kind IN ('hidden-catalog','hidden-comments');
--> statement-breakpoint
INSERT INTO moderation_log(id,actor,action,target,date) SELECT key,COALESCE(json_extract(value,'$.moderator'),'unknown'),json_extract(value,'$.action'),COALESCE(model,key),created FROM records WHERE kind='moderation-log';
--> statement-breakpoint
DELETE FROM records WHERE kind='moderation-log';
