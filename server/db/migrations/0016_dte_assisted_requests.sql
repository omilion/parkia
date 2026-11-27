CREATE TABLE "dte_assisted_requests" (
	"id" serial PRIMARY KEY NOT NULL,
	"tenant_id" integer NOT NULL,
	"status" text DEFAULT 'requested' NOT NULL,
	"mandate_version" text NOT NULL,
	"mandate_accepted_at" timestamp with time zone DEFAULT now() NOT NULL,
	"mandate_accepted_by_staff_id" integer,
	"mandate_ip" text,
	"contact_name" text NOT NULL,
	"contact_phone" text NOT NULL,
	"notes" text,
	"client_message" text,
	"internal_notes" text,
	"updated_by_staff_id" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"closed_at" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "dte_assisted_requests" ADD CONSTRAINT "dte_assisted_requests_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dte_assisted_requests" ADD CONSTRAINT "dte_assisted_requests_mandate_accepted_by_staff_id_staff_id_fk" FOREIGN KEY ("mandate_accepted_by_staff_id") REFERENCES "public"."staff"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dte_assisted_requests" ADD CONSTRAINT "dte_assisted_requests_updated_by_staff_id_staff_id_fk" FOREIGN KEY ("updated_by_staff_id") REFERENCES "public"."staff"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_dte_assisted_requests_tenant" ON "dte_assisted_requests" USING btree ("tenant_id","created_at");--> statement-breakpoint
CREATE INDEX "idx_dte_assisted_requests_status" ON "dte_assisted_requests" USING btree ("status");