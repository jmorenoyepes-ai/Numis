CREATE TABLE `budgets` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`deleted_at` text,
	`server_version` integer,
	`sync_status` text DEFAULT 'pending' NOT NULL,
	`local_version` integer DEFAULT 0 NOT NULL,
	`category_id` text NOT NULL,
	`period` text NOT NULL,
	`amount` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `categories` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`deleted_at` text,
	`server_version` integer,
	`sync_status` text DEFAULT 'pending' NOT NULL,
	`local_version` integer DEFAULT 0 NOT NULL,
	`name` text NOT NULL,
	`kind` text NOT NULL,
	`icon` text NOT NULL,
	`color` text NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`archived_at` text
);
--> statement-breakpoint
CREATE INDEX `categories_user_idx` ON `categories` (`user_id`,`kind`,`sort_order`);--> statement-breakpoint
CREATE TABLE `device_settings` (
	`key` text PRIMARY KEY NOT NULL,
	`value` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `goals` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`deleted_at` text,
	`server_version` integer,
	`sync_status` text DEFAULT 'pending' NOT NULL,
	`local_version` integer DEFAULT 0 NOT NULL,
	`name` text NOT NULL,
	`purpose` text,
	`target_amount` integer NOT NULL,
	`deadline` text,
	`icon` text NOT NULL,
	`color` text NOT NULL,
	`archived_at` text
);
--> statement-breakpoint
CREATE TABLE `pending_confirmations` (
	`id` text PRIMARY KEY NOT NULL,
	`recurring_rule_id` text NOT NULL,
	`scheduled_for` text NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `pockets` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`deleted_at` text,
	`server_version` integer,
	`sync_status` text DEFAULT 'pending' NOT NULL,
	`local_version` integer DEFAULT 0 NOT NULL,
	`name` text NOT NULL,
	`kind` text NOT NULL,
	`icon` text NOT NULL,
	`color` text NOT NULL,
	`initial_balance` integer DEFAULT 0 NOT NULL,
	`include_in_total` integer DEFAULT true NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`archived_at` text
);
--> statement-breakpoint
CREATE INDEX `pockets_user_idx` ON `pockets` (`user_id`,`sort_order`);--> statement-breakpoint
CREATE TABLE `profiles` (
	`id` text PRIMARY KEY NOT NULL,
	`username` text NOT NULL,
	`display_name` text NOT NULL,
	`avatar_color` text NOT NULL,
	`prefs` text DEFAULT '{}' NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`server_version` integer,
	`sync_status` text DEFAULT 'pending' NOT NULL,
	`local_version` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE `quick_templates` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`deleted_at` text,
	`server_version` integer,
	`sync_status` text DEFAULT 'pending' NOT NULL,
	`local_version` integer DEFAULT 0 NOT NULL,
	`label` text NOT NULL,
	`type` text NOT NULL,
	`amount` integer NOT NULL,
	`category_id` text NOT NULL,
	`pocket_id` text NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE `recurring_rules` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`deleted_at` text,
	`server_version` integer,
	`sync_status` text DEFAULT 'pending' NOT NULL,
	`local_version` integer DEFAULT 0 NOT NULL,
	`label` text NOT NULL,
	`type` text NOT NULL,
	`amount` integer NOT NULL,
	`category_id` text NOT NULL,
	`pocket_id` text NOT NULL,
	`frequency` text NOT NULL,
	`anchor_date` text NOT NULL,
	`end_date` text,
	`auto_confirm` integer DEFAULT true NOT NULL,
	`paused_at` text
);
--> statement-breakpoint
CREATE TABLE `sync_state` (
	`id` integer PRIMARY KEY NOT NULL,
	`last_pull_cursor` integer DEFAULT 0 NOT NULL,
	`last_sync_at` text,
	`last_error` text
);
--> statement-breakpoint
CREATE TABLE `transactions` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`deleted_at` text,
	`server_version` integer,
	`sync_status` text DEFAULT 'pending' NOT NULL,
	`local_version` integer DEFAULT 0 NOT NULL,
	`type` text NOT NULL,
	`amount` integer NOT NULL,
	`pocket_id` text NOT NULL,
	`to_pocket_id` text,
	`category_id` text,
	`goal_id` text,
	`note` text,
	`occurred_at` text NOT NULL,
	`source` text DEFAULT 'manual' NOT NULL,
	`recurring_rule_id` text
);
--> statement-breakpoint
CREATE INDEX `transactions_user_date_idx` ON `transactions` (`user_id`,`occurred_at`);--> statement-breakpoint
CREATE INDEX `transactions_pending_idx` ON `transactions` (`sync_status`);--> statement-breakpoint
CREATE INDEX `transactions_category_idx` ON `transactions` (`user_id`,`category_id`);