CREATE TABLE `companies` (
	`key` text PRIMARY KEY NOT NULL,
	`slug` text NOT NULL,
	`source_url` text NOT NULL,
	`name` text NOT NULL,
	`short_name` text NOT NULL,
	`headline` text NOT NULL,
	`subheading` text NOT NULL,
	`phone` text NOT NULL,
	`email` text NOT NULL,
	`primary_color` text NOT NULL,
	`service_area` text NOT NULL,
	`hours` text NOT NULL,
	`services` text NOT NULL,
	`greeting` text NOT NULL,
	`published_profile` text NOT NULL,
	`baseline_profile` text NOT NULL,
	`is_live` integer DEFAULT true NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`published_at` text
);
--> statement-breakpoint
CREATE UNIQUE INDEX `companies_slug_unique` ON `companies` (`slug`);--> statement-breakpoint
CREATE TABLE `leads` (
	`key` text PRIMARY KEY NOT NULL,
	`company_key` text NOT NULL,
	`display_id` text NOT NULL,
	`name` text NOT NULL,
	`initials` text NOT NULL,
	`request` text NOT NULL,
	`suburb` text NOT NULL,
	`fit` text NOT NULL,
	`score` integer NOT NULL,
	`channel` text NOT NULL,
	`time` text NOT NULL,
	`booking` text NOT NULL,
	`summary` text NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	FOREIGN KEY (`company_key`) REFERENCES `companies`(`key`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `leads_company_display_unique` ON `leads` (`company_key`,`display_id`);--> statement-breakpoint
CREATE INDEX `leads_company_idx` ON `leads` (`company_key`);