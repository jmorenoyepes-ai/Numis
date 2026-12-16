CREATE TABLE `sync_errors` (
	`row_id` text PRIMARY KEY NOT NULL,
	`table_name` text NOT NULL,
	`reason` text NOT NULL,
	`at` text NOT NULL
);
