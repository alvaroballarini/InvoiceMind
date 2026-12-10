CREATE TABLE "sessions" (
	"token" varchar(255) NOT NULL UNIQUE,
	"userId" uuid NOT NULL,
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL,
	"userAgent" text NOT NULL,
	"expiresAt" timestamp with time zone DEFAULT now() + interval '7 days' NOT NULL,
	"ip" varchar(45) NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"name" varchar(255) NOT NULL,
	"email" varchar(255) NOT NULL UNIQUE,
	"password" varchar(255) NOT NULL,
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL,
	"productTourSeenAt" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_userId_users_id_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE;