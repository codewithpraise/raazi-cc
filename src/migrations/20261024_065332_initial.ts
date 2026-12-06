import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."_locales" AS ENUM('en', 'ur');
  CREATE TYPE "public"."enum_admin_users_role" AS ENUM('super_admin', 'content_admin', 'editor', 'viewer');
  CREATE TYPE "public"."enum_facilities_phones_type" AS ENUM('main', 'emergency', 'opd', 'admin', 'whatsapp');
  CREATE TYPE "public"."enum_facilities_emails_type" AS ENUM('general', 'appointments', 'admin');
  CREATE TYPE "public"."enum_facilities_facility_type" AS ENUM('main_hospital', 'childrens_hospital', 'medical_centre', 'diagnostic_centre', 'clinic', 'outreach');
  CREATE TYPE "public"."verif_status_enum" AS ENUM('pending_hospital_confirmation', 'verified_by_hospital', 'verified_by_admin', 'unverified', 'disputed', 'stale');
  CREATE TYPE "public"."enum_facilities_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__facilities_v_version_phones_type" AS ENUM('main', 'emergency', 'opd', 'admin', 'whatsapp');
  CREATE TYPE "public"."enum__facilities_v_version_emails_type" AS ENUM('general', 'appointments', 'admin');
  CREATE TYPE "public"."enum__facilities_v_version_facility_type" AS ENUM('main_hospital', 'childrens_hospital', 'medical_centre', 'diagnostic_centre', 'clinic', 'outreach');
  CREATE TYPE "public"."enum__facilities_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__facilities_v_published_locale" AS ENUM('en', 'ur');
  CREATE TYPE "public"."enum_rooms_room_type" AS ENUM('consultation', 'opd', 'emergency', 'lab', 'radiology', 'pharmacy', 'ward', 'icu', 'ot', 'reception', 'waiting', 'other');
  CREATE TYPE "public"."enum_departments_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__departments_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__departments_v_published_locale" AS ENUM('en', 'ur');
  CREATE TYPE "public"."enum_specialties_aliases_language" AS ENUM('en', 'ur');
  CREATE TYPE "public"."enum_doctors_opd_schedule_days" AS ENUM('mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun');
  CREATE TYPE "public"."enum_doctors_languages" AS ENUM('urdu', 'english', 'punjabi', 'pashto', 'arabic');
  CREATE TYPE "public"."enum_doctors_title" AS ENUM('Dr.', 'Prof. Dr.', 'Assoc. Prof. Dr.', 'Asst. Prof. Dr.', 'Mr.', 'Ms.');
  CREATE TYPE "public"."enum_doctors_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__doctors_v_version_opd_schedule_days" AS ENUM('mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun');
  CREATE TYPE "public"."enum__doctors_v_version_languages" AS ENUM('urdu', 'english', 'punjabi', 'pashto', 'arabic');
  CREATE TYPE "public"."enum__doctors_v_version_title" AS ENUM('Dr.', 'Prof. Dr.', 'Assoc. Prof. Dr.', 'Asst. Prof. Dr.', 'Mr.', 'Ms.');
  CREATE TYPE "public"."enum__doctors_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__doctors_v_published_locale" AS ENUM('en', 'ur');
  CREATE TYPE "public"."enum_services_category" AS ENUM('cardiology', 'diagnostic', 'laboratory', 'surgery', 'pediatrics', 'obs_gynae', 'orthopedics', 'dermatology', 'neurology', 'psychiatry', 'ophthalmology', 'ent', 'dental', 'physiotherapy', 'emergency', 'general_medicine', 'other');
  CREATE TYPE "public"."enum_services_patient_info_appointment_required" AS ENUM('required', 'recommended', 'walk_in', 'emergency', 'call_to_confirm');
  CREATE TYPE "public"."enum_services_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__services_v_version_category" AS ENUM('cardiology', 'diagnostic', 'laboratory', 'surgery', 'pediatrics', 'obs_gynae', 'orthopedics', 'dermatology', 'neurology', 'psychiatry', 'ophthalmology', 'ent', 'dental', 'physiotherapy', 'emergency', 'general_medicine', 'other');
  CREATE TYPE "public"."enum__services_v_version_patient_info_appointment_required" AS ENUM('required', 'recommended', 'walk_in', 'emergency', 'call_to_confirm');
  CREATE TYPE "public"."enum__services_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__services_v_published_locale" AS ENUM('en', 'ur');
  CREATE TYPE "public"."enum_contact_points_type" AS ENUM('phone', 'email', 'whatsapp', 'address', 'social');
  CREATE TYPE "public"."enum_pages_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__pages_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__pages_v_published_locale" AS ENUM('en', 'ur');
  CREATE TYPE "public"."enum_news_articles_category" AS ENUM('hospital_news', 'health_tips', 'community', 'announcement');
  CREATE TYPE "public"."enum_news_articles_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__news_articles_v_version_category" AS ENUM('hospital_news', 'health_tips', 'community', 'announcement');
  CREATE TYPE "public"."enum__news_articles_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__news_articles_v_published_locale" AS ENUM('en', 'ur');
  CREATE TYPE "public"."enum_faqs_category" AS ENUM('general', 'appointments', 'payments', 'patient_guide', 'emergency', 'donations');
  CREATE TYPE "public"."enum_notices_type" AS ENUM('info', 'warning', 'emergency');
  CREATE TYPE "public"."enum_legal_documents_document_type" AS ENUM('privacy', 'terms', 'disclaimer', 'patient_rights', 'accessibility', 'complaints', 'cookies', 'donation_terms');
  CREATE TYPE "public"."enum_legal_documents_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__legal_documents_v_version_document_type" AS ENUM('privacy', 'terms', 'disclaimer', 'patient_rights', 'accessibility', 'complaints', 'cookies', 'donation_terms');
  CREATE TYPE "public"."enum__legal_documents_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__legal_documents_v_published_locale" AS ENUM('en', 'ur');
  CREATE TYPE "public"."enum_donation_campaigns_cause_type" AS ENUM('general', 'zakat', 'project');
  CREATE TYPE "public"."enum_search_aliases_language" AS ENUM('en', 'ur');
  CREATE TYPE "public"."enum_search_aliases_target_type" AS ENUM('department', 'service', 'doctor', 'facility');
  CREATE TYPE "public"."enum_impact_reports_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__impact_reports_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__impact_reports_v_published_locale" AS ENUM('en', 'ur');
  CREATE TYPE "public"."enum_careers_employment_type" AS ENUM('full_time', 'part_time', 'contract', 'visiting', 'internship');
  CREATE TYPE "public"."enum_careers_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__careers_v_version_employment_type" AS ENUM('full_time', 'part_time', 'contract', 'visiting', 'internship');
  CREATE TYPE "public"."enum__careers_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__careers_v_published_locale" AS ENUM('en', 'ur');
  CREATE TYPE "public"."enum_emergency_banner_type" AS ENUM('info', 'warning', 'emergency');
  CREATE TYPE "public"."enum_homepage_banner_type" AS ENUM('info', 'warning', 'success');
  CREATE TABLE "admin_users_sessions" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"created_at" timestamp(3) with time zone,
  	"expires_at" timestamp(3) with time zone NOT NULL
  );
  
  CREATE TABLE "admin_users" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"role" "enum_admin_users_role" DEFAULT 'editor' NOT NULL,
  	"is_active" boolean DEFAULT true,
  	"department" varchar,
  	"phone" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"email" varchar NOT NULL,
  	"reset_password_token" varchar,
  	"reset_password_expiration" timestamp(3) with time zone,
  	"salt" varchar,
  	"hash" varchar,
  	"reset_password_requested_at" timestamp(3) with time zone,
  	"login_attempts" numeric DEFAULT 0,
  	"lock_until" timestamp(3) with time zone
  );
  
  CREATE TABLE "media" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"alt" varchar NOT NULL,
  	"alt_urdu" varchar,
  	"caption" varchar,
  	"credit" varchar,
  	"is_approved" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"url" varchar,
  	"thumbnail_u_r_l" varchar,
  	"filename" varchar,
  	"mime_type" varchar,
  	"filesize" numeric,
  	"width" numeric,
  	"height" numeric,
  	"focal_x" numeric,
  	"focal_y" numeric,
  	"sizes_thumbnail_url" varchar,
  	"sizes_thumbnail_width" numeric,
  	"sizes_thumbnail_height" numeric,
  	"sizes_thumbnail_mime_type" varchar,
  	"sizes_thumbnail_filesize" numeric,
  	"sizes_thumbnail_filename" varchar,
  	"sizes_card_url" varchar,
  	"sizes_card_width" numeric,
  	"sizes_card_height" numeric,
  	"sizes_card_mime_type" varchar,
  	"sizes_card_filesize" numeric,
  	"sizes_card_filename" varchar,
  	"sizes_hero_url" varchar,
  	"sizes_hero_width" numeric,
  	"sizes_hero_height" numeric,
  	"sizes_hero_mime_type" varchar,
  	"sizes_hero_filesize" numeric,
  	"sizes_hero_filename" varchar,
  	"sizes_og_url" varchar,
  	"sizes_og_width" numeric,
  	"sizes_og_height" numeric,
  	"sizes_og_mime_type" varchar,
  	"sizes_og_filesize" numeric,
  	"sizes_og_filename" varchar
  );
  
  CREATE TABLE "facilities_phones" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"number" varchar,
  	"type" "enum_facilities_phones_type",
  	"label" varchar,
  	"verified" boolean DEFAULT false
  );
  
  CREATE TABLE "facilities_emails" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"address" varchar,
  	"type" "enum_facilities_emails_type",
  	"verified" boolean DEFAULT false
  );
  
  CREATE TABLE "facilities_images" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"image_id" integer,
  	"caption" varchar
  );
  
  CREATE TABLE "facilities" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar,
  	"name_urdu" varchar,
  	"short_name" varchar,
  	"slug" varchar,
  	"facility_type" "enum_facilities_facility_type",
  	"is_active" boolean DEFAULT false,
  	"address_line1" varchar,
  	"address_line1_urdu" varchar,
  	"address_city" varchar DEFAULT 'Rawalpindi',
  	"address_province" varchar DEFAULT 'Punjab',
  	"address_postal_code" varchar,
  	"address_country" varchar DEFAULT 'Pakistan',
  	"address_address_verified" boolean DEFAULT false,
  	"gps_lat" numeric,
  	"gps_lng" numeric,
  	"gps_google_maps_url" varchar,
  	"gps_gps_verified" boolean DEFAULT false,
  	"hours_is_open24_hours" boolean DEFAULT false,
  	"hours_opd_hours" varchar,
  	"hours_opd_hours_urdu" varchar,
  	"hours_emergency_hours" varchar DEFAULT '24/7',
  	"hours_visiting_hours" varchar,
  	"hours_visiting_hours_urdu" varchar,
  	"hours_holiday_note" varchar,
  	"accessibility_wheelchair_access" boolean DEFAULT false,
  	"accessibility_accessible_parking" boolean DEFAULT false,
  	"accessibility_accessible_entrance" varchar,
  	"accessibility_lift" boolean DEFAULT false,
  	"amenities_pharmacy" boolean,
  	"amenities_laboratory" boolean,
  	"amenities_radiology" boolean,
  	"amenities_cafeteria" boolean,
  	"amenities_parking" boolean,
  	"amenities_prayer_room" boolean,
  	"hero_image_id" integer,
  	"short_description" varchar,
  	"short_description_urdu" varchar,
  	"description" jsonb,
  	"verification_metadata_source" varchar,
  	"verification_metadata_source_url" varchar,
  	"verification_metadata_verification_status" "verif_status_enum" DEFAULT 'pending_hospital_confirmation',
  	"verification_metadata_verified_by" varchar,
  	"verification_metadata_last_verified_at" timestamp(3) with time zone,
  	"verification_metadata_effective_from" timestamp(3) with time zone,
  	"verification_metadata_effective_until" timestamp(3) with time zone,
  	"verification_metadata_internal_notes" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_facilities_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "facilities_locales" (
  	"meta_title" varchar,
  	"meta_description" varchar,
  	"meta_image_id" integer,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_facilities_v_version_phones" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"number" varchar,
  	"type" "enum__facilities_v_version_phones_type",
  	"label" varchar,
  	"verified" boolean DEFAULT false,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_facilities_v_version_emails" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"address" varchar,
  	"type" "enum__facilities_v_version_emails_type",
  	"verified" boolean DEFAULT false,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_facilities_v_version_images" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"image_id" integer,
  	"caption" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_facilities_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_name" varchar,
  	"version_name_urdu" varchar,
  	"version_short_name" varchar,
  	"version_slug" varchar,
  	"version_facility_type" "enum__facilities_v_version_facility_type",
  	"version_is_active" boolean DEFAULT false,
  	"version_address_line1" varchar,
  	"version_address_line1_urdu" varchar,
  	"version_address_city" varchar DEFAULT 'Rawalpindi',
  	"version_address_province" varchar DEFAULT 'Punjab',
  	"version_address_postal_code" varchar,
  	"version_address_country" varchar DEFAULT 'Pakistan',
  	"version_address_address_verified" boolean DEFAULT false,
  	"version_gps_lat" numeric,
  	"version_gps_lng" numeric,
  	"version_gps_google_maps_url" varchar,
  	"version_gps_gps_verified" boolean DEFAULT false,
  	"version_hours_is_open24_hours" boolean DEFAULT false,
  	"version_hours_opd_hours" varchar,
  	"version_hours_opd_hours_urdu" varchar,
  	"version_hours_emergency_hours" varchar DEFAULT '24/7',
  	"version_hours_visiting_hours" varchar,
  	"version_hours_visiting_hours_urdu" varchar,
  	"version_hours_holiday_note" varchar,
  	"version_accessibility_wheelchair_access" boolean DEFAULT false,
  	"version_accessibility_accessible_parking" boolean DEFAULT false,
  	"version_accessibility_accessible_entrance" varchar,
  	"version_accessibility_lift" boolean DEFAULT false,
  	"version_amenities_pharmacy" boolean,
  	"version_amenities_laboratory" boolean,
  	"version_amenities_radiology" boolean,
  	"version_amenities_cafeteria" boolean,
  	"version_amenities_parking" boolean,
  	"version_amenities_prayer_room" boolean,
  	"version_hero_image_id" integer,
  	"version_short_description" varchar,
  	"version_short_description_urdu" varchar,
  	"version_description" jsonb,
  	"version_verification_metadata_source" varchar,
  	"version_verification_metadata_source_url" varchar,
  	"version_verification_metadata_verification_status" "verif_status_enum" DEFAULT 'pending_hospital_confirmation',
  	"version_verification_metadata_verified_by" varchar,
  	"version_verification_metadata_last_verified_at" timestamp(3) with time zone,
  	"version_verification_metadata_effective_from" timestamp(3) with time zone,
  	"version_verification_metadata_effective_until" timestamp(3) with time zone,
  	"version_verification_metadata_internal_notes" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__facilities_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"snapshot" boolean,
  	"published_locale" "enum__facilities_v_published_locale",
  	"latest" boolean
  );
  
  CREATE TABLE "_facilities_v_locales" (
  	"version_meta_title" varchar,
  	"version_meta_description" varchar,
  	"version_meta_image_id" integer,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "buildings" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name_urdu" varchar,
  	"slug" varchar NOT NULL,
  	"facility_id" integer NOT NULL,
  	"label" varchar,
  	"floor_count" numeric,
  	"description" varchar,
  	"image_id" integer,
  	"is_active" boolean DEFAULT true,
  	"verification_metadata_source" varchar,
  	"verification_metadata_source_url" varchar,
  	"verification_metadata_verification_status" "verif_status_enum" DEFAULT 'pending_hospital_confirmation',
  	"verification_metadata_verified_by" varchar,
  	"verification_metadata_last_verified_at" timestamp(3) with time zone,
  	"verification_metadata_effective_from" timestamp(3) with time zone,
  	"verification_metadata_effective_until" timestamp(3) with time zone,
  	"verification_metadata_internal_notes" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "buildings_locales" (
  	"name" varchar NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "floors" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"name_urdu" varchar,
  	"number" numeric NOT NULL,
  	"building_id" integer NOT NULL,
  	"floor_plan_image_id" integer,
  	"landmarks" varchar,
  	"is_active" boolean DEFAULT true,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "rooms" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"room_number" varchar,
  	"floor_id" integer NOT NULL,
  	"room_type" "enum_rooms_room_type",
  	"service_id" integer,
  	"department_id" integer,
  	"coordinate_x" numeric,
  	"coordinate_y" numeric,
  	"is_active" boolean DEFAULT true,
  	"verification_metadata_source" varchar,
  	"verification_metadata_source_url" varchar,
  	"verification_metadata_verification_status" "verif_status_enum" DEFAULT 'pending_hospital_confirmation',
  	"verification_metadata_verified_by" varchar,
  	"verification_metadata_last_verified_at" timestamp(3) with time zone,
  	"verification_metadata_effective_from" timestamp(3) with time zone,
  	"verification_metadata_effective_until" timestamp(3) with time zone,
  	"verification_metadata_internal_notes" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "departments" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name_urdu" varchar,
  	"slug" varchar,
  	"icon" varchar,
  	"color" varchar,
  	"facility_id" integer,
  	"head_of_department_id" integer,
  	"hero_image_id" integer,
  	"is_active" boolean DEFAULT false,
  	"sort_order" numeric DEFAULT 100,
  	"verification_metadata_source" varchar,
  	"verification_metadata_source_url" varchar,
  	"verification_metadata_verification_status" "verif_status_enum" DEFAULT 'pending_hospital_confirmation',
  	"verification_metadata_verified_by" varchar,
  	"verification_metadata_last_verified_at" timestamp(3) with time zone,
  	"verification_metadata_effective_from" timestamp(3) with time zone,
  	"verification_metadata_effective_until" timestamp(3) with time zone,
  	"verification_metadata_internal_notes" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_departments_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "departments_locales" (
  	"name" varchar,
  	"description" jsonb,
  	"short_description" varchar,
  	"meta_title" varchar,
  	"meta_description" varchar,
  	"meta_image_id" integer,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_departments_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_name_urdu" varchar,
  	"version_slug" varchar,
  	"version_icon" varchar,
  	"version_color" varchar,
  	"version_facility_id" integer,
  	"version_head_of_department_id" integer,
  	"version_hero_image_id" integer,
  	"version_is_active" boolean DEFAULT false,
  	"version_sort_order" numeric DEFAULT 100,
  	"version_verification_metadata_source" varchar,
  	"version_verification_metadata_source_url" varchar,
  	"version_verification_metadata_verification_status" "verif_status_enum" DEFAULT 'pending_hospital_confirmation',
  	"version_verification_metadata_verified_by" varchar,
  	"version_verification_metadata_last_verified_at" timestamp(3) with time zone,
  	"version_verification_metadata_effective_from" timestamp(3) with time zone,
  	"version_verification_metadata_effective_until" timestamp(3) with time zone,
  	"version_verification_metadata_internal_notes" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__departments_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"snapshot" boolean,
  	"published_locale" "enum__departments_v_published_locale",
  	"latest" boolean
  );
  
  CREATE TABLE "_departments_v_locales" (
  	"version_name" varchar,
  	"version_description" jsonb,
  	"version_short_description" varchar,
  	"version_meta_title" varchar,
  	"version_meta_description" varchar,
  	"version_meta_image_id" integer,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "specialties_aliases" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"alias" varchar NOT NULL,
  	"language" "enum_specialties_aliases_language"
  );
  
  CREATE TABLE "specialties" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name_urdu" varchar,
  	"slug" varchar NOT NULL,
  	"is_active" boolean DEFAULT true,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "specialties_locales" (
  	"name" varchar NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "doctors_subspecialties" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"name" varchar
  );
  
  CREATE TABLE "doctors_qualifications" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"degree" varchar,
  	"institution" varchar,
  	"year" numeric
  );
  
  CREATE TABLE "doctors_opd_schedule_days" (
  	"order" integer NOT NULL,
  	"parent_id" varchar NOT NULL,
  	"value" "enum_doctors_opd_schedule_days",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "doctors_opd_schedule" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"start_time" varchar,
  	"end_time" varchar,
  	"schedule_note" varchar,
  	"schedule_verified" boolean DEFAULT false
  );
  
  CREATE TABLE "doctors_clinical_interests" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"interest" varchar
  );
  
  CREATE TABLE "doctors_languages" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_doctors_languages",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "doctors" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" "enum_doctors_title" DEFAULT 'Dr.',
  	"slug" varchar,
  	"is_active" boolean DEFAULT false,
  	"designation" varchar,
  	"designation_urdu" varchar,
  	"specialty_id" integer,
  	"pmdc" varchar,
  	"show_pmdc" boolean DEFAULT false,
  	"department_id" integer,
  	"facility_id" integer,
  	"clinic_location_building_id" integer,
  	"clinic_location_floor_id" integer,
  	"clinic_location_room_id" integer,
  	"clinic_location_location_note" varchar,
  	"photo_id" integer,
  	"phase2_scheduling_note" varchar,
  	"verification_metadata_source" varchar,
  	"verification_metadata_source_url" varchar,
  	"verification_metadata_verification_status" "verif_status_enum" DEFAULT 'pending_hospital_confirmation',
  	"verification_metadata_verified_by" varchar,
  	"verification_metadata_last_verified_at" timestamp(3) with time zone,
  	"verification_metadata_effective_from" timestamp(3) with time zone,
  	"verification_metadata_effective_until" timestamp(3) with time zone,
  	"verification_metadata_internal_notes" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_doctors_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "doctors_locales" (
  	"name" varchar,
  	"appointment_note" varchar,
  	"biography" jsonb,
  	"meta_title" varchar,
  	"meta_description" varchar,
  	"meta_image_id" integer,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_doctors_v_version_subspecialties" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_doctors_v_version_qualifications" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"degree" varchar,
  	"institution" varchar,
  	"year" numeric,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_doctors_v_version_opd_schedule_days" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum__doctors_v_version_opd_schedule_days",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "_doctors_v_version_opd_schedule" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"start_time" varchar,
  	"end_time" varchar,
  	"schedule_note" varchar,
  	"schedule_verified" boolean DEFAULT false,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_doctors_v_version_clinical_interests" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"interest" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_doctors_v_version_languages" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum__doctors_v_version_languages",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "_doctors_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_title" "enum__doctors_v_version_title" DEFAULT 'Dr.',
  	"version_slug" varchar,
  	"version_is_active" boolean DEFAULT false,
  	"version_designation" varchar,
  	"version_designation_urdu" varchar,
  	"version_specialty_id" integer,
  	"version_pmdc" varchar,
  	"version_show_pmdc" boolean DEFAULT false,
  	"version_department_id" integer,
  	"version_facility_id" integer,
  	"version_clinic_location_building_id" integer,
  	"version_clinic_location_floor_id" integer,
  	"version_clinic_location_room_id" integer,
  	"version_clinic_location_location_note" varchar,
  	"version_photo_id" integer,
  	"version_phase2_scheduling_note" varchar,
  	"version_verification_metadata_source" varchar,
  	"version_verification_metadata_source_url" varchar,
  	"version_verification_metadata_verification_status" "verif_status_enum" DEFAULT 'pending_hospital_confirmation',
  	"version_verification_metadata_verified_by" varchar,
  	"version_verification_metadata_last_verified_at" timestamp(3) with time zone,
  	"version_verification_metadata_effective_from" timestamp(3) with time zone,
  	"version_verification_metadata_effective_until" timestamp(3) with time zone,
  	"version_verification_metadata_internal_notes" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__doctors_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"snapshot" boolean,
  	"published_locale" "enum__doctors_v_published_locale",
  	"latest" boolean
  );
  
  CREATE TABLE "_doctors_v_locales" (
  	"version_name" varchar,
  	"version_appointment_note" varchar,
  	"version_biography" jsonb,
  	"version_meta_title" varchar,
  	"version_meta_description" varchar,
  	"version_meta_image_id" integer,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "services" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name_urdu" varchar,
  	"slug" varchar,
  	"category" "enum_services_category",
  	"department_id" integer,
  	"facility_id" integer,
  	"building_id" integer,
  	"floor_id" integer,
  	"room_id" integer,
  	"patient_info_appointment_required" "enum_services_patient_info_appointment_required",
  	"patient_info_price_display" boolean DEFAULT false,
  	"patient_info_price" varchar,
  	"hero_image_id" integer,
  	"is_active" boolean DEFAULT false,
  	"sort_order" numeric DEFAULT 100,
  	"verification_metadata_source" varchar,
  	"verification_metadata_source_url" varchar,
  	"verification_metadata_verification_status" "verif_status_enum" DEFAULT 'pending_hospital_confirmation',
  	"verification_metadata_verified_by" varchar,
  	"verification_metadata_last_verified_at" timestamp(3) with time zone,
  	"verification_metadata_effective_from" timestamp(3) with time zone,
  	"verification_metadata_effective_until" timestamp(3) with time zone,
  	"verification_metadata_internal_notes" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_services_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "services_locales" (
  	"name" varchar,
  	"short_description" varchar,
  	"description" jsonb,
  	"patient_info_what_to_bring" jsonb,
  	"patient_info_preparation" jsonb,
  	"patient_info_availability_note" varchar,
  	"meta_title" varchar,
  	"meta_description" varchar,
  	"meta_image_id" integer,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "services_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"doctors_id" integer
  );
  
  CREATE TABLE "_services_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_name_urdu" varchar,
  	"version_slug" varchar,
  	"version_category" "enum__services_v_version_category",
  	"version_department_id" integer,
  	"version_facility_id" integer,
  	"version_building_id" integer,
  	"version_floor_id" integer,
  	"version_room_id" integer,
  	"version_patient_info_appointment_required" "enum__services_v_version_patient_info_appointment_required",
  	"version_patient_info_price_display" boolean DEFAULT false,
  	"version_patient_info_price" varchar,
  	"version_hero_image_id" integer,
  	"version_is_active" boolean DEFAULT false,
  	"version_sort_order" numeric DEFAULT 100,
  	"version_verification_metadata_source" varchar,
  	"version_verification_metadata_source_url" varchar,
  	"version_verification_metadata_verification_status" "verif_status_enum" DEFAULT 'pending_hospital_confirmation',
  	"version_verification_metadata_verified_by" varchar,
  	"version_verification_metadata_last_verified_at" timestamp(3) with time zone,
  	"version_verification_metadata_effective_from" timestamp(3) with time zone,
  	"version_verification_metadata_effective_until" timestamp(3) with time zone,
  	"version_verification_metadata_internal_notes" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__services_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"snapshot" boolean,
  	"published_locale" "enum__services_v_published_locale",
  	"latest" boolean
  );
  
  CREATE TABLE "_services_v_locales" (
  	"version_name" varchar,
  	"version_short_description" varchar,
  	"version_description" jsonb,
  	"version_patient_info_what_to_bring" jsonb,
  	"version_patient_info_preparation" jsonb,
  	"version_patient_info_availability_note" varchar,
  	"version_meta_title" varchar,
  	"version_meta_description" varchar,
  	"version_meta_image_id" integer,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_services_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"doctors_id" integer
  );
  
  CREATE TABLE "contact_points" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"label" varchar NOT NULL,
  	"label_urdu" varchar,
  	"type" "enum_contact_points_type",
  	"value" varchar NOT NULL,
  	"facility_id" integer,
  	"is_emergency" boolean DEFAULT false,
  	"is_active" boolean DEFAULT true,
  	"verification_metadata_source" varchar,
  	"verification_metadata_source_url" varchar,
  	"verification_metadata_verification_status" "verif_status_enum" DEFAULT 'pending_hospital_confirmation',
  	"verification_metadata_verified_by" varchar,
  	"verification_metadata_last_verified_at" timestamp(3) with time zone,
  	"verification_metadata_effective_from" timestamp(3) with time zone,
  	"verification_metadata_effective_until" timestamp(3) with time zone,
  	"verification_metadata_internal_notes" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "pages" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"slug" varchar,
  	"hero_image_id" integer,
  	"is_active" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_pages_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "pages_locales" (
  	"title" varchar,
  	"content" jsonb,
  	"excerpt" varchar,
  	"meta_title" varchar,
  	"meta_description" varchar,
  	"meta_image_id" integer,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_pages_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_slug" varchar,
  	"version_hero_image_id" integer,
  	"version_is_active" boolean DEFAULT false,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__pages_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"snapshot" boolean,
  	"published_locale" "enum__pages_v_published_locale",
  	"latest" boolean
  );
  
  CREATE TABLE "_pages_v_locales" (
  	"version_title" varchar,
  	"version_content" jsonb,
  	"version_excerpt" varchar,
  	"version_meta_title" varchar,
  	"version_meta_description" varchar,
  	"version_meta_image_id" integer,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "news_articles" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"slug" varchar,
  	"hero_image_id" integer,
  	"published_at" timestamp(3) with time zone,
  	"category" "enum_news_articles_category",
  	"is_active" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_news_articles_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "news_articles_locales" (
  	"title" varchar,
  	"excerpt" varchar,
  	"content" jsonb,
  	"meta_title" varchar,
  	"meta_description" varchar,
  	"meta_image_id" integer,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_news_articles_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_slug" varchar,
  	"version_hero_image_id" integer,
  	"version_published_at" timestamp(3) with time zone,
  	"version_category" "enum__news_articles_v_version_category",
  	"version_is_active" boolean DEFAULT false,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__news_articles_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"snapshot" boolean,
  	"published_locale" "enum__news_articles_v_published_locale",
  	"latest" boolean
  );
  
  CREATE TABLE "_news_articles_v_locales" (
  	"version_title" varchar,
  	"version_excerpt" varchar,
  	"version_content" jsonb,
  	"version_meta_title" varchar,
  	"version_meta_description" varchar,
  	"version_meta_image_id" integer,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "faqs" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"category" "enum_faqs_category",
  	"sort_order" numeric DEFAULT 100,
  	"is_active" boolean DEFAULT true,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "faqs_locales" (
  	"question" varchar NOT NULL,
  	"answer" jsonb,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "notices" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"type" "enum_notices_type",
  	"show_on_homepage" boolean DEFAULT false,
  	"expires_at" timestamp(3) with time zone,
  	"is_active" boolean DEFAULT true,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "notices_locales" (
  	"title" varchar NOT NULL,
  	"body" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "legal_documents" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"slug" varchar,
  	"document_type" "enum_legal_documents_document_type",
  	"last_reviewed_at" timestamp(3) with time zone,
  	"reviewed_by" varchar,
  	"legal_approved" boolean DEFAULT false,
  	"is_active" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_legal_documents_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "legal_documents_locales" (
  	"title" varchar,
  	"content" jsonb,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_legal_documents_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_slug" varchar,
  	"version_document_type" "enum__legal_documents_v_version_document_type",
  	"version_last_reviewed_at" timestamp(3) with time zone,
  	"version_reviewed_by" varchar,
  	"version_legal_approved" boolean DEFAULT false,
  	"version_is_active" boolean DEFAULT false,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__legal_documents_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"snapshot" boolean,
  	"published_locale" "enum__legal_documents_v_published_locale",
  	"latest" boolean
  );
  
  CREATE TABLE "_legal_documents_v_locales" (
  	"version_title" varchar,
  	"version_content" jsonb,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "donation_campaigns" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"cause_type" "enum_donation_campaigns_cause_type",
  	"alkhidmat_campaign_url" varchar,
  	"alkhidmat_authorized" boolean DEFAULT false,
  	"zakat_eligible" boolean DEFAULT false,
  	"is_active" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "donation_campaigns_locales" (
  	"title" varchar NOT NULL,
  	"description" jsonb,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "search_aliases" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"term" varchar NOT NULL,
  	"language" "enum_search_aliases_language" NOT NULL,
  	"target_type" "enum_search_aliases_target_type",
  	"target_department_id" integer,
  	"target_service_id" integer,
  	"target_facility_id" integer,
  	"is_active" boolean DEFAULT true,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "audit_events" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"action" varchar NOT NULL,
  	"collection" varchar,
  	"document_id" varchar,
  	"performed_by_id" integer,
  	"ip_address" varchar,
  	"metadata" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "impact_reports_metrics" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"value" varchar,
  	"unit" varchar,
  	"icon" varchar,
  	"is_verified" boolean DEFAULT false
  );
  
  CREATE TABLE "impact_reports_metrics_locales" (
  	"label" varchar,
  	"description" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "impact_reports" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"report_year" numeric,
  	"report_pdf_id" integer,
  	"cover_image_id" integer,
  	"is_active" boolean DEFAULT false,
  	"is_featured" boolean DEFAULT false,
  	"verification_note" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_impact_reports_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "impact_reports_locales" (
  	"title" varchar,
  	"report_period" varchar,
  	"summary" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_impact_reports_v_version_metrics" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"value" varchar,
  	"unit" varchar,
  	"icon" varchar,
  	"is_verified" boolean DEFAULT false,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_impact_reports_v_version_metrics_locales" (
  	"label" varchar,
  	"description" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_impact_reports_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_report_year" numeric,
  	"version_report_pdf_id" integer,
  	"version_cover_image_id" integer,
  	"version_is_active" boolean DEFAULT false,
  	"version_is_featured" boolean DEFAULT false,
  	"version_verification_note" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__impact_reports_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"snapshot" boolean,
  	"published_locale" "enum__impact_reports_v_published_locale",
  	"latest" boolean
  );
  
  CREATE TABLE "_impact_reports_v_locales" (
  	"version_title" varchar,
  	"version_report_period" varchar,
  	"version_summary" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "careers" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"slug" varchar,
  	"department" varchar,
  	"facility_id" integer,
  	"employment_type" "enum_careers_employment_type",
  	"deadline" timestamp(3) with time zone,
  	"application_instructions" varchar,
  	"application_email" varchar,
  	"is_active" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_careers_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "careers_locales" (
  	"title" varchar,
  	"description" jsonb,
  	"requirements" jsonb,
  	"meta_title" varchar,
  	"meta_description" varchar,
  	"meta_image_id" integer,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_careers_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_slug" varchar,
  	"version_department" varchar,
  	"version_facility_id" integer,
  	"version_employment_type" "enum__careers_v_version_employment_type",
  	"version_deadline" timestamp(3) with time zone,
  	"version_application_instructions" varchar,
  	"version_application_email" varchar,
  	"version_is_active" boolean DEFAULT false,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__careers_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"snapshot" boolean,
  	"published_locale" "enum__careers_v_published_locale",
  	"latest" boolean
  );
  
  CREATE TABLE "_careers_v_locales" (
  	"version_title" varchar,
  	"version_description" jsonb,
  	"version_requirements" jsonb,
  	"version_meta_title" varchar,
  	"version_meta_description" varchar,
  	"version_meta_image_id" integer,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "search" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"priority" numeric,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "search_locales" (
  	"title" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "search_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"doctors_id" integer,
  	"departments_id" integer,
  	"services_id" integer,
  	"facilities_id" integer,
  	"news_articles_id" integer,
  	"pages_id" integer,
  	"careers_id" integer
  );
  
  CREATE TABLE "payload_kv" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"key" varchar NOT NULL,
  	"data" jsonb NOT NULL
  );
  
  CREATE TABLE "payload_locked_documents" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"global_slug" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_locked_documents_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"admin_users_id" integer,
  	"media_id" integer,
  	"facilities_id" integer,
  	"buildings_id" integer,
  	"floors_id" integer,
  	"rooms_id" integer,
  	"departments_id" integer,
  	"specialties_id" integer,
  	"doctors_id" integer,
  	"services_id" integer,
  	"contact_points_id" integer,
  	"pages_id" integer,
  	"news_articles_id" integer,
  	"faqs_id" integer,
  	"notices_id" integer,
  	"legal_documents_id" integer,
  	"donation_campaigns_id" integer,
  	"search_aliases_id" integer,
  	"audit_events_id" integer,
  	"impact_reports_id" integer,
  	"careers_id" integer,
  	"search_id" integer
  );
  
  CREATE TABLE "payload_preferences" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"key" varchar,
  	"value" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_preferences_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"admin_users_id" integer
  );
  
  CREATE TABLE "payload_migrations" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar,
  	"batch" numeric,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "site_settings" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"site_name" varchar DEFAULT 'Raazi Hospital',
  	"site_name_urdu" varchar DEFAULT 'راضی ہسپتال',
  	"tagline" varchar DEFAULT 'Your Health. Our Purpose.',
  	"tagline_urdu" varchar DEFAULT 'آپ کی صحت۔ ہمارا مقصد۔',
  	"logo_id" integer,
  	"logo_light_id" integer,
  	"favicon_id" integer,
  	"og_image_id" integer,
  	"emergency_number" varchar DEFAULT '051 111 122 333',
  	"emergency_number_dialable" varchar DEFAULT '051111122333',
  	"emergency_banner_active" boolean DEFAULT false,
  	"analytics_note" varchar,
  	"site_verification_google" varchar,
  	"robots_index" boolean DEFAULT true,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "site_settings_locales" (
  	"emergency_banner_text" varchar,
  	"meta_description" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "navigation_main_nav" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar NOT NULL,
  	"label_urdu" varchar,
  	"href" varchar NOT NULL,
  	"is_external" boolean DEFAULT false
  );
  
  CREATE TABLE "navigation" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "emergency_banner" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"is_active" boolean DEFAULT false,
  	"type" "enum_emergency_banner_type" DEFAULT 'info',
  	"link" varchar,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "emergency_banner_locales" (
  	"message" varchar,
  	"link_text" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "homepage" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"hero_c_t_a_primary_href" varchar,
  	"hero_c_t_a_secondary_href" varchar,
  	"hero_video_id" varchar,
  	"featured_impact_report_id" integer,
  	"banner_active" boolean DEFAULT false,
  	"banner_link" varchar,
  	"banner_type" "enum_homepage_banner_type" DEFAULT 'info',
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "homepage_locales" (
  	"hero_headline" varchar,
  	"hero_subheadline" varchar,
  	"hero_c_t_a_primary_label" varchar,
  	"hero_c_t_a_secondary_label" varchar,
  	"featured_doctors_heading" varchar DEFAULT 'Consultants',
  	"featured_services_heading" varchar DEFAULT 'Our Services',
  	"impact_heading" varchar,
  	"banner_text" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "homepage_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"doctors_id" integer,
  	"services_id" integer
  );
  
  ALTER TABLE "admin_users_sessions" ADD CONSTRAINT "admin_users_sessions_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."admin_users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "facilities_phones" ADD CONSTRAINT "facilities_phones_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."facilities"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "facilities_emails" ADD CONSTRAINT "facilities_emails_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."facilities"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "facilities_images" ADD CONSTRAINT "facilities_images_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "facilities_images" ADD CONSTRAINT "facilities_images_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."facilities"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "facilities" ADD CONSTRAINT "facilities_hero_image_id_media_id_fk" FOREIGN KEY ("hero_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "facilities_locales" ADD CONSTRAINT "facilities_locales_meta_image_id_media_id_fk" FOREIGN KEY ("meta_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "facilities_locales" ADD CONSTRAINT "facilities_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."facilities"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_facilities_v_version_phones" ADD CONSTRAINT "_facilities_v_version_phones_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_facilities_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_facilities_v_version_emails" ADD CONSTRAINT "_facilities_v_version_emails_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_facilities_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_facilities_v_version_images" ADD CONSTRAINT "_facilities_v_version_images_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_facilities_v_version_images" ADD CONSTRAINT "_facilities_v_version_images_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_facilities_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_facilities_v" ADD CONSTRAINT "_facilities_v_parent_id_facilities_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."facilities"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_facilities_v" ADD CONSTRAINT "_facilities_v_version_hero_image_id_media_id_fk" FOREIGN KEY ("version_hero_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_facilities_v_locales" ADD CONSTRAINT "_facilities_v_locales_version_meta_image_id_media_id_fk" FOREIGN KEY ("version_meta_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_facilities_v_locales" ADD CONSTRAINT "_facilities_v_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_facilities_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "buildings" ADD CONSTRAINT "buildings_facility_id_facilities_id_fk" FOREIGN KEY ("facility_id") REFERENCES "public"."facilities"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "buildings" ADD CONSTRAINT "buildings_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "buildings_locales" ADD CONSTRAINT "buildings_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."buildings"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "floors" ADD CONSTRAINT "floors_building_id_buildings_id_fk" FOREIGN KEY ("building_id") REFERENCES "public"."buildings"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "floors" ADD CONSTRAINT "floors_floor_plan_image_id_media_id_fk" FOREIGN KEY ("floor_plan_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "rooms" ADD CONSTRAINT "rooms_floor_id_floors_id_fk" FOREIGN KEY ("floor_id") REFERENCES "public"."floors"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "rooms" ADD CONSTRAINT "rooms_service_id_services_id_fk" FOREIGN KEY ("service_id") REFERENCES "public"."services"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "rooms" ADD CONSTRAINT "rooms_department_id_departments_id_fk" FOREIGN KEY ("department_id") REFERENCES "public"."departments"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "departments" ADD CONSTRAINT "departments_facility_id_facilities_id_fk" FOREIGN KEY ("facility_id") REFERENCES "public"."facilities"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "departments" ADD CONSTRAINT "departments_head_of_department_id_doctors_id_fk" FOREIGN KEY ("head_of_department_id") REFERENCES "public"."doctors"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "departments" ADD CONSTRAINT "departments_hero_image_id_media_id_fk" FOREIGN KEY ("hero_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "departments_locales" ADD CONSTRAINT "departments_locales_meta_image_id_media_id_fk" FOREIGN KEY ("meta_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "departments_locales" ADD CONSTRAINT "departments_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."departments"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_departments_v" ADD CONSTRAINT "_departments_v_parent_id_departments_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."departments"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_departments_v" ADD CONSTRAINT "_departments_v_version_facility_id_facilities_id_fk" FOREIGN KEY ("version_facility_id") REFERENCES "public"."facilities"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_departments_v" ADD CONSTRAINT "_departments_v_version_head_of_department_id_doctors_id_fk" FOREIGN KEY ("version_head_of_department_id") REFERENCES "public"."doctors"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_departments_v" ADD CONSTRAINT "_departments_v_version_hero_image_id_media_id_fk" FOREIGN KEY ("version_hero_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_departments_v_locales" ADD CONSTRAINT "_departments_v_locales_version_meta_image_id_media_id_fk" FOREIGN KEY ("version_meta_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_departments_v_locales" ADD CONSTRAINT "_departments_v_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_departments_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "specialties_aliases" ADD CONSTRAINT "specialties_aliases_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."specialties"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "specialties_locales" ADD CONSTRAINT "specialties_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."specialties"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "doctors_subspecialties" ADD CONSTRAINT "doctors_subspecialties_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."doctors"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "doctors_qualifications" ADD CONSTRAINT "doctors_qualifications_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."doctors"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "doctors_opd_schedule_days" ADD CONSTRAINT "doctors_opd_schedule_days_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."doctors_opd_schedule"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "doctors_opd_schedule" ADD CONSTRAINT "doctors_opd_schedule_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."doctors"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "doctors_clinical_interests" ADD CONSTRAINT "doctors_clinical_interests_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."doctors"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "doctors_languages" ADD CONSTRAINT "doctors_languages_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."doctors"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "doctors" ADD CONSTRAINT "doctors_specialty_id_specialties_id_fk" FOREIGN KEY ("specialty_id") REFERENCES "public"."specialties"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "doctors" ADD CONSTRAINT "doctors_department_id_departments_id_fk" FOREIGN KEY ("department_id") REFERENCES "public"."departments"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "doctors" ADD CONSTRAINT "doctors_facility_id_facilities_id_fk" FOREIGN KEY ("facility_id") REFERENCES "public"."facilities"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "doctors" ADD CONSTRAINT "doctors_clinic_location_building_id_buildings_id_fk" FOREIGN KEY ("clinic_location_building_id") REFERENCES "public"."buildings"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "doctors" ADD CONSTRAINT "doctors_clinic_location_floor_id_floors_id_fk" FOREIGN KEY ("clinic_location_floor_id") REFERENCES "public"."floors"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "doctors" ADD CONSTRAINT "doctors_clinic_location_room_id_rooms_id_fk" FOREIGN KEY ("clinic_location_room_id") REFERENCES "public"."rooms"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "doctors" ADD CONSTRAINT "doctors_photo_id_media_id_fk" FOREIGN KEY ("photo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "doctors_locales" ADD CONSTRAINT "doctors_locales_meta_image_id_media_id_fk" FOREIGN KEY ("meta_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "doctors_locales" ADD CONSTRAINT "doctors_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."doctors"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_doctors_v_version_subspecialties" ADD CONSTRAINT "_doctors_v_version_subspecialties_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_doctors_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_doctors_v_version_qualifications" ADD CONSTRAINT "_doctors_v_version_qualifications_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_doctors_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_doctors_v_version_opd_schedule_days" ADD CONSTRAINT "_doctors_v_version_opd_schedule_days_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_doctors_v_version_opd_schedule"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_doctors_v_version_opd_schedule" ADD CONSTRAINT "_doctors_v_version_opd_schedule_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_doctors_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_doctors_v_version_clinical_interests" ADD CONSTRAINT "_doctors_v_version_clinical_interests_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_doctors_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_doctors_v_version_languages" ADD CONSTRAINT "_doctors_v_version_languages_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_doctors_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_doctors_v" ADD CONSTRAINT "_doctors_v_parent_id_doctors_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."doctors"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_doctors_v" ADD CONSTRAINT "_doctors_v_version_specialty_id_specialties_id_fk" FOREIGN KEY ("version_specialty_id") REFERENCES "public"."specialties"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_doctors_v" ADD CONSTRAINT "_doctors_v_version_department_id_departments_id_fk" FOREIGN KEY ("version_department_id") REFERENCES "public"."departments"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_doctors_v" ADD CONSTRAINT "_doctors_v_version_facility_id_facilities_id_fk" FOREIGN KEY ("version_facility_id") REFERENCES "public"."facilities"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_doctors_v" ADD CONSTRAINT "_doctors_v_version_clinic_location_building_id_buildings_id_fk" FOREIGN KEY ("version_clinic_location_building_id") REFERENCES "public"."buildings"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_doctors_v" ADD CONSTRAINT "_doctors_v_version_clinic_location_floor_id_floors_id_fk" FOREIGN KEY ("version_clinic_location_floor_id") REFERENCES "public"."floors"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_doctors_v" ADD CONSTRAINT "_doctors_v_version_clinic_location_room_id_rooms_id_fk" FOREIGN KEY ("version_clinic_location_room_id") REFERENCES "public"."rooms"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_doctors_v" ADD CONSTRAINT "_doctors_v_version_photo_id_media_id_fk" FOREIGN KEY ("version_photo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_doctors_v_locales" ADD CONSTRAINT "_doctors_v_locales_version_meta_image_id_media_id_fk" FOREIGN KEY ("version_meta_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_doctors_v_locales" ADD CONSTRAINT "_doctors_v_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_doctors_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "services" ADD CONSTRAINT "services_department_id_departments_id_fk" FOREIGN KEY ("department_id") REFERENCES "public"."departments"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "services" ADD CONSTRAINT "services_facility_id_facilities_id_fk" FOREIGN KEY ("facility_id") REFERENCES "public"."facilities"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "services" ADD CONSTRAINT "services_building_id_buildings_id_fk" FOREIGN KEY ("building_id") REFERENCES "public"."buildings"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "services" ADD CONSTRAINT "services_floor_id_floors_id_fk" FOREIGN KEY ("floor_id") REFERENCES "public"."floors"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "services" ADD CONSTRAINT "services_room_id_rooms_id_fk" FOREIGN KEY ("room_id") REFERENCES "public"."rooms"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "services" ADD CONSTRAINT "services_hero_image_id_media_id_fk" FOREIGN KEY ("hero_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "services_locales" ADD CONSTRAINT "services_locales_meta_image_id_media_id_fk" FOREIGN KEY ("meta_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "services_locales" ADD CONSTRAINT "services_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."services"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "services_rels" ADD CONSTRAINT "services_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."services"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "services_rels" ADD CONSTRAINT "services_rels_doctors_fk" FOREIGN KEY ("doctors_id") REFERENCES "public"."doctors"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_services_v" ADD CONSTRAINT "_services_v_parent_id_services_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."services"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_services_v" ADD CONSTRAINT "_services_v_version_department_id_departments_id_fk" FOREIGN KEY ("version_department_id") REFERENCES "public"."departments"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_services_v" ADD CONSTRAINT "_services_v_version_facility_id_facilities_id_fk" FOREIGN KEY ("version_facility_id") REFERENCES "public"."facilities"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_services_v" ADD CONSTRAINT "_services_v_version_building_id_buildings_id_fk" FOREIGN KEY ("version_building_id") REFERENCES "public"."buildings"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_services_v" ADD CONSTRAINT "_services_v_version_floor_id_floors_id_fk" FOREIGN KEY ("version_floor_id") REFERENCES "public"."floors"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_services_v" ADD CONSTRAINT "_services_v_version_room_id_rooms_id_fk" FOREIGN KEY ("version_room_id") REFERENCES "public"."rooms"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_services_v" ADD CONSTRAINT "_services_v_version_hero_image_id_media_id_fk" FOREIGN KEY ("version_hero_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_services_v_locales" ADD CONSTRAINT "_services_v_locales_version_meta_image_id_media_id_fk" FOREIGN KEY ("version_meta_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_services_v_locales" ADD CONSTRAINT "_services_v_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_services_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_services_v_rels" ADD CONSTRAINT "_services_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_services_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_services_v_rels" ADD CONSTRAINT "_services_v_rels_doctors_fk" FOREIGN KEY ("doctors_id") REFERENCES "public"."doctors"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "contact_points" ADD CONSTRAINT "contact_points_facility_id_facilities_id_fk" FOREIGN KEY ("facility_id") REFERENCES "public"."facilities"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "pages" ADD CONSTRAINT "pages_hero_image_id_media_id_fk" FOREIGN KEY ("hero_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "pages_locales" ADD CONSTRAINT "pages_locales_meta_image_id_media_id_fk" FOREIGN KEY ("meta_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "pages_locales" ADD CONSTRAINT "pages_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v" ADD CONSTRAINT "_pages_v_parent_id_pages_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."pages"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_pages_v" ADD CONSTRAINT "_pages_v_version_hero_image_id_media_id_fk" FOREIGN KEY ("version_hero_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_pages_v_locales" ADD CONSTRAINT "_pages_v_locales_version_meta_image_id_media_id_fk" FOREIGN KEY ("version_meta_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_pages_v_locales" ADD CONSTRAINT "_pages_v_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "news_articles" ADD CONSTRAINT "news_articles_hero_image_id_media_id_fk" FOREIGN KEY ("hero_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "news_articles_locales" ADD CONSTRAINT "news_articles_locales_meta_image_id_media_id_fk" FOREIGN KEY ("meta_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "news_articles_locales" ADD CONSTRAINT "news_articles_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."news_articles"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_news_articles_v" ADD CONSTRAINT "_news_articles_v_parent_id_news_articles_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."news_articles"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_news_articles_v" ADD CONSTRAINT "_news_articles_v_version_hero_image_id_media_id_fk" FOREIGN KEY ("version_hero_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_news_articles_v_locales" ADD CONSTRAINT "_news_articles_v_locales_version_meta_image_id_media_id_fk" FOREIGN KEY ("version_meta_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_news_articles_v_locales" ADD CONSTRAINT "_news_articles_v_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_news_articles_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "faqs_locales" ADD CONSTRAINT "faqs_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."faqs"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "notices_locales" ADD CONSTRAINT "notices_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."notices"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "legal_documents_locales" ADD CONSTRAINT "legal_documents_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."legal_documents"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_legal_documents_v" ADD CONSTRAINT "_legal_documents_v_parent_id_legal_documents_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."legal_documents"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_legal_documents_v_locales" ADD CONSTRAINT "_legal_documents_v_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_legal_documents_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "donation_campaigns_locales" ADD CONSTRAINT "donation_campaigns_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."donation_campaigns"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "search_aliases" ADD CONSTRAINT "search_aliases_target_department_id_departments_id_fk" FOREIGN KEY ("target_department_id") REFERENCES "public"."departments"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "search_aliases" ADD CONSTRAINT "search_aliases_target_service_id_services_id_fk" FOREIGN KEY ("target_service_id") REFERENCES "public"."services"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "search_aliases" ADD CONSTRAINT "search_aliases_target_facility_id_facilities_id_fk" FOREIGN KEY ("target_facility_id") REFERENCES "public"."facilities"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "audit_events" ADD CONSTRAINT "audit_events_performed_by_id_admin_users_id_fk" FOREIGN KEY ("performed_by_id") REFERENCES "public"."admin_users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "impact_reports_metrics" ADD CONSTRAINT "impact_reports_metrics_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."impact_reports"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "impact_reports_metrics_locales" ADD CONSTRAINT "impact_reports_metrics_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."impact_reports_metrics"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "impact_reports" ADD CONSTRAINT "impact_reports_report_pdf_id_media_id_fk" FOREIGN KEY ("report_pdf_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "impact_reports" ADD CONSTRAINT "impact_reports_cover_image_id_media_id_fk" FOREIGN KEY ("cover_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "impact_reports_locales" ADD CONSTRAINT "impact_reports_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."impact_reports"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_impact_reports_v_version_metrics" ADD CONSTRAINT "_impact_reports_v_version_metrics_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_impact_reports_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_impact_reports_v_version_metrics_locales" ADD CONSTRAINT "_impact_reports_v_version_metrics_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_impact_reports_v_version_metrics"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_impact_reports_v" ADD CONSTRAINT "_impact_reports_v_parent_id_impact_reports_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."impact_reports"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_impact_reports_v" ADD CONSTRAINT "_impact_reports_v_version_report_pdf_id_media_id_fk" FOREIGN KEY ("version_report_pdf_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_impact_reports_v" ADD CONSTRAINT "_impact_reports_v_version_cover_image_id_media_id_fk" FOREIGN KEY ("version_cover_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_impact_reports_v_locales" ADD CONSTRAINT "_impact_reports_v_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_impact_reports_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "careers" ADD CONSTRAINT "careers_facility_id_facilities_id_fk" FOREIGN KEY ("facility_id") REFERENCES "public"."facilities"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "careers_locales" ADD CONSTRAINT "careers_locales_meta_image_id_media_id_fk" FOREIGN KEY ("meta_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "careers_locales" ADD CONSTRAINT "careers_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."careers"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_careers_v" ADD CONSTRAINT "_careers_v_parent_id_careers_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."careers"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_careers_v" ADD CONSTRAINT "_careers_v_version_facility_id_facilities_id_fk" FOREIGN KEY ("version_facility_id") REFERENCES "public"."facilities"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_careers_v_locales" ADD CONSTRAINT "_careers_v_locales_version_meta_image_id_media_id_fk" FOREIGN KEY ("version_meta_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_careers_v_locales" ADD CONSTRAINT "_careers_v_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_careers_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "search_locales" ADD CONSTRAINT "search_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."search"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "search_rels" ADD CONSTRAINT "search_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."search"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "search_rels" ADD CONSTRAINT "search_rels_doctors_fk" FOREIGN KEY ("doctors_id") REFERENCES "public"."doctors"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "search_rels" ADD CONSTRAINT "search_rels_departments_fk" FOREIGN KEY ("departments_id") REFERENCES "public"."departments"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "search_rels" ADD CONSTRAINT "search_rels_services_fk" FOREIGN KEY ("services_id") REFERENCES "public"."services"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "search_rels" ADD CONSTRAINT "search_rels_facilities_fk" FOREIGN KEY ("facilities_id") REFERENCES "public"."facilities"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "search_rels" ADD CONSTRAINT "search_rels_news_articles_fk" FOREIGN KEY ("news_articles_id") REFERENCES "public"."news_articles"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "search_rels" ADD CONSTRAINT "search_rels_pages_fk" FOREIGN KEY ("pages_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "search_rels" ADD CONSTRAINT "search_rels_careers_fk" FOREIGN KEY ("careers_id") REFERENCES "public"."careers"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payload_locked_documents"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_admin_users_fk" FOREIGN KEY ("admin_users_id") REFERENCES "public"."admin_users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_facilities_fk" FOREIGN KEY ("facilities_id") REFERENCES "public"."facilities"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_buildings_fk" FOREIGN KEY ("buildings_id") REFERENCES "public"."buildings"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_floors_fk" FOREIGN KEY ("floors_id") REFERENCES "public"."floors"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_rooms_fk" FOREIGN KEY ("rooms_id") REFERENCES "public"."rooms"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_departments_fk" FOREIGN KEY ("departments_id") REFERENCES "public"."departments"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_specialties_fk" FOREIGN KEY ("specialties_id") REFERENCES "public"."specialties"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_doctors_fk" FOREIGN KEY ("doctors_id") REFERENCES "public"."doctors"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_services_fk" FOREIGN KEY ("services_id") REFERENCES "public"."services"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_contact_points_fk" FOREIGN KEY ("contact_points_id") REFERENCES "public"."contact_points"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_pages_fk" FOREIGN KEY ("pages_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_news_articles_fk" FOREIGN KEY ("news_articles_id") REFERENCES "public"."news_articles"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_faqs_fk" FOREIGN KEY ("faqs_id") REFERENCES "public"."faqs"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_notices_fk" FOREIGN KEY ("notices_id") REFERENCES "public"."notices"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_legal_documents_fk" FOREIGN KEY ("legal_documents_id") REFERENCES "public"."legal_documents"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_donation_campaigns_fk" FOREIGN KEY ("donation_campaigns_id") REFERENCES "public"."donation_campaigns"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_search_aliases_fk" FOREIGN KEY ("search_aliases_id") REFERENCES "public"."search_aliases"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_audit_events_fk" FOREIGN KEY ("audit_events_id") REFERENCES "public"."audit_events"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_impact_reports_fk" FOREIGN KEY ("impact_reports_id") REFERENCES "public"."impact_reports"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_careers_fk" FOREIGN KEY ("careers_id") REFERENCES "public"."careers"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_search_fk" FOREIGN KEY ("search_id") REFERENCES "public"."search"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payload_preferences"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_admin_users_fk" FOREIGN KEY ("admin_users_id") REFERENCES "public"."admin_users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "site_settings" ADD CONSTRAINT "site_settings_logo_id_media_id_fk" FOREIGN KEY ("logo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "site_settings" ADD CONSTRAINT "site_settings_logo_light_id_media_id_fk" FOREIGN KEY ("logo_light_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "site_settings" ADD CONSTRAINT "site_settings_favicon_id_media_id_fk" FOREIGN KEY ("favicon_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "site_settings" ADD CONSTRAINT "site_settings_og_image_id_media_id_fk" FOREIGN KEY ("og_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "site_settings_locales" ADD CONSTRAINT "site_settings_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."site_settings"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "navigation_main_nav" ADD CONSTRAINT "navigation_main_nav_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."navigation"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "emergency_banner_locales" ADD CONSTRAINT "emergency_banner_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."emergency_banner"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "homepage" ADD CONSTRAINT "homepage_featured_impact_report_id_impact_reports_id_fk" FOREIGN KEY ("featured_impact_report_id") REFERENCES "public"."impact_reports"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "homepage_locales" ADD CONSTRAINT "homepage_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."homepage"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "homepage_rels" ADD CONSTRAINT "homepage_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."homepage"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "homepage_rels" ADD CONSTRAINT "homepage_rels_doctors_fk" FOREIGN KEY ("doctors_id") REFERENCES "public"."doctors"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "homepage_rels" ADD CONSTRAINT "homepage_rels_services_fk" FOREIGN KEY ("services_id") REFERENCES "public"."services"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "admin_users_sessions_order_idx" ON "admin_users_sessions" USING btree ("_order");
  CREATE INDEX "admin_users_sessions_parent_id_idx" ON "admin_users_sessions" USING btree ("_parent_id");
  CREATE INDEX "admin_users_updated_at_idx" ON "admin_users" USING btree ("updated_at");
  CREATE INDEX "admin_users_created_at_idx" ON "admin_users" USING btree ("created_at");
  CREATE UNIQUE INDEX "admin_users_email_idx" ON "admin_users" USING btree ("email");
  CREATE INDEX "media_updated_at_idx" ON "media" USING btree ("updated_at");
  CREATE INDEX "media_created_at_idx" ON "media" USING btree ("created_at");
  CREATE UNIQUE INDEX "media_filename_idx" ON "media" USING btree ("filename");
  CREATE INDEX "media_sizes_thumbnail_sizes_thumbnail_filename_idx" ON "media" USING btree ("sizes_thumbnail_filename");
  CREATE INDEX "media_sizes_card_sizes_card_filename_idx" ON "media" USING btree ("sizes_card_filename");
  CREATE INDEX "media_sizes_hero_sizes_hero_filename_idx" ON "media" USING btree ("sizes_hero_filename");
  CREATE INDEX "media_sizes_og_sizes_og_filename_idx" ON "media" USING btree ("sizes_og_filename");
  CREATE INDEX "facilities_phones_order_idx" ON "facilities_phones" USING btree ("_order");
  CREATE INDEX "facilities_phones_parent_id_idx" ON "facilities_phones" USING btree ("_parent_id");
  CREATE INDEX "facilities_emails_order_idx" ON "facilities_emails" USING btree ("_order");
  CREATE INDEX "facilities_emails_parent_id_idx" ON "facilities_emails" USING btree ("_parent_id");
  CREATE INDEX "facilities_images_order_idx" ON "facilities_images" USING btree ("_order");
  CREATE INDEX "facilities_images_parent_id_idx" ON "facilities_images" USING btree ("_parent_id");
  CREATE INDEX "facilities_images_image_idx" ON "facilities_images" USING btree ("image_id");
  CREATE UNIQUE INDEX "facilities_slug_idx" ON "facilities" USING btree ("slug");
  CREATE INDEX "facilities_hero_image_idx" ON "facilities" USING btree ("hero_image_id");
  CREATE INDEX "facilities_updated_at_idx" ON "facilities" USING btree ("updated_at");
  CREATE INDEX "facilities_created_at_idx" ON "facilities" USING btree ("created_at");
  CREATE INDEX "facilities__status_idx" ON "facilities" USING btree ("_status");
  CREATE INDEX "facilities_meta_meta_image_idx" ON "facilities_locales" USING btree ("meta_image_id","_locale");
  CREATE UNIQUE INDEX "facilities_locales_locale_parent_id_unique" ON "facilities_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_facilities_v_version_phones_order_idx" ON "_facilities_v_version_phones" USING btree ("_order");
  CREATE INDEX "_facilities_v_version_phones_parent_id_idx" ON "_facilities_v_version_phones" USING btree ("_parent_id");
  CREATE INDEX "_facilities_v_version_emails_order_idx" ON "_facilities_v_version_emails" USING btree ("_order");
  CREATE INDEX "_facilities_v_version_emails_parent_id_idx" ON "_facilities_v_version_emails" USING btree ("_parent_id");
  CREATE INDEX "_facilities_v_version_images_order_idx" ON "_facilities_v_version_images" USING btree ("_order");
  CREATE INDEX "_facilities_v_version_images_parent_id_idx" ON "_facilities_v_version_images" USING btree ("_parent_id");
  CREATE INDEX "_facilities_v_version_images_image_idx" ON "_facilities_v_version_images" USING btree ("image_id");
  CREATE INDEX "_facilities_v_parent_idx" ON "_facilities_v" USING btree ("parent_id");
  CREATE INDEX "_facilities_v_version_version_slug_idx" ON "_facilities_v" USING btree ("version_slug");
  CREATE INDEX "_facilities_v_version_version_hero_image_idx" ON "_facilities_v" USING btree ("version_hero_image_id");
  CREATE INDEX "_facilities_v_version_version_updated_at_idx" ON "_facilities_v" USING btree ("version_updated_at");
  CREATE INDEX "_facilities_v_version_version_created_at_idx" ON "_facilities_v" USING btree ("version_created_at");
  CREATE INDEX "_facilities_v_version_version__status_idx" ON "_facilities_v" USING btree ("version__status");
  CREATE INDEX "_facilities_v_created_at_idx" ON "_facilities_v" USING btree ("created_at");
  CREATE INDEX "_facilities_v_updated_at_idx" ON "_facilities_v" USING btree ("updated_at");
  CREATE INDEX "_facilities_v_snapshot_idx" ON "_facilities_v" USING btree ("snapshot");
  CREATE INDEX "_facilities_v_published_locale_idx" ON "_facilities_v" USING btree ("published_locale");
  CREATE INDEX "_facilities_v_latest_idx" ON "_facilities_v" USING btree ("latest");
  CREATE INDEX "_facilities_v_version_meta_version_meta_image_idx" ON "_facilities_v_locales" USING btree ("version_meta_image_id","_locale");
  CREATE UNIQUE INDEX "_facilities_v_locales_locale_parent_id_unique" ON "_facilities_v_locales" USING btree ("_locale","_parent_id");
  CREATE UNIQUE INDEX "buildings_slug_idx" ON "buildings" USING btree ("slug");
  CREATE INDEX "buildings_facility_idx" ON "buildings" USING btree ("facility_id");
  CREATE INDEX "buildings_image_idx" ON "buildings" USING btree ("image_id");
  CREATE INDEX "buildings_updated_at_idx" ON "buildings" USING btree ("updated_at");
  CREATE INDEX "buildings_created_at_idx" ON "buildings" USING btree ("created_at");
  CREATE UNIQUE INDEX "buildings_locales_locale_parent_id_unique" ON "buildings_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "floors_building_idx" ON "floors" USING btree ("building_id");
  CREATE INDEX "floors_floor_plan_image_idx" ON "floors" USING btree ("floor_plan_image_id");
  CREATE INDEX "floors_updated_at_idx" ON "floors" USING btree ("updated_at");
  CREATE INDEX "floors_created_at_idx" ON "floors" USING btree ("created_at");
  CREATE INDEX "rooms_floor_idx" ON "rooms" USING btree ("floor_id");
  CREATE INDEX "rooms_service_idx" ON "rooms" USING btree ("service_id");
  CREATE INDEX "rooms_department_idx" ON "rooms" USING btree ("department_id");
  CREATE INDEX "rooms_updated_at_idx" ON "rooms" USING btree ("updated_at");
  CREATE INDEX "rooms_created_at_idx" ON "rooms" USING btree ("created_at");
  CREATE UNIQUE INDEX "departments_slug_idx" ON "departments" USING btree ("slug");
  CREATE INDEX "departments_facility_idx" ON "departments" USING btree ("facility_id");
  CREATE INDEX "departments_head_of_department_idx" ON "departments" USING btree ("head_of_department_id");
  CREATE INDEX "departments_hero_image_idx" ON "departments" USING btree ("hero_image_id");
  CREATE INDEX "departments_updated_at_idx" ON "departments" USING btree ("updated_at");
  CREATE INDEX "departments_created_at_idx" ON "departments" USING btree ("created_at");
  CREATE INDEX "departments__status_idx" ON "departments" USING btree ("_status");
  CREATE INDEX "departments_meta_meta_image_idx" ON "departments_locales" USING btree ("meta_image_id","_locale");
  CREATE UNIQUE INDEX "departments_locales_locale_parent_id_unique" ON "departments_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_departments_v_parent_idx" ON "_departments_v" USING btree ("parent_id");
  CREATE INDEX "_departments_v_version_version_slug_idx" ON "_departments_v" USING btree ("version_slug");
  CREATE INDEX "_departments_v_version_version_facility_idx" ON "_departments_v" USING btree ("version_facility_id");
  CREATE INDEX "_departments_v_version_version_head_of_department_idx" ON "_departments_v" USING btree ("version_head_of_department_id");
  CREATE INDEX "_departments_v_version_version_hero_image_idx" ON "_departments_v" USING btree ("version_hero_image_id");
  CREATE INDEX "_departments_v_version_version_updated_at_idx" ON "_departments_v" USING btree ("version_updated_at");
  CREATE INDEX "_departments_v_version_version_created_at_idx" ON "_departments_v" USING btree ("version_created_at");
  CREATE INDEX "_departments_v_version_version__status_idx" ON "_departments_v" USING btree ("version__status");
  CREATE INDEX "_departments_v_created_at_idx" ON "_departments_v" USING btree ("created_at");
  CREATE INDEX "_departments_v_updated_at_idx" ON "_departments_v" USING btree ("updated_at");
  CREATE INDEX "_departments_v_snapshot_idx" ON "_departments_v" USING btree ("snapshot");
  CREATE INDEX "_departments_v_published_locale_idx" ON "_departments_v" USING btree ("published_locale");
  CREATE INDEX "_departments_v_latest_idx" ON "_departments_v" USING btree ("latest");
  CREATE INDEX "_departments_v_version_meta_version_meta_image_idx" ON "_departments_v_locales" USING btree ("version_meta_image_id","_locale");
  CREATE UNIQUE INDEX "_departments_v_locales_locale_parent_id_unique" ON "_departments_v_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "specialties_aliases_order_idx" ON "specialties_aliases" USING btree ("_order");
  CREATE INDEX "specialties_aliases_parent_id_idx" ON "specialties_aliases" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "specialties_slug_idx" ON "specialties" USING btree ("slug");
  CREATE INDEX "specialties_updated_at_idx" ON "specialties" USING btree ("updated_at");
  CREATE INDEX "specialties_created_at_idx" ON "specialties" USING btree ("created_at");
  CREATE UNIQUE INDEX "specialties_locales_locale_parent_id_unique" ON "specialties_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "doctors_subspecialties_order_idx" ON "doctors_subspecialties" USING btree ("_order");
  CREATE INDEX "doctors_subspecialties_parent_id_idx" ON "doctors_subspecialties" USING btree ("_parent_id");
  CREATE INDEX "doctors_qualifications_order_idx" ON "doctors_qualifications" USING btree ("_order");
  CREATE INDEX "doctors_qualifications_parent_id_idx" ON "doctors_qualifications" USING btree ("_parent_id");
  CREATE INDEX "doctors_opd_schedule_days_order_idx" ON "doctors_opd_schedule_days" USING btree ("order");
  CREATE INDEX "doctors_opd_schedule_days_parent_idx" ON "doctors_opd_schedule_days" USING btree ("parent_id");
  CREATE INDEX "doctors_opd_schedule_order_idx" ON "doctors_opd_schedule" USING btree ("_order");
  CREATE INDEX "doctors_opd_schedule_parent_id_idx" ON "doctors_opd_schedule" USING btree ("_parent_id");
  CREATE INDEX "doctors_clinical_interests_order_idx" ON "doctors_clinical_interests" USING btree ("_order");
  CREATE INDEX "doctors_clinical_interests_parent_id_idx" ON "doctors_clinical_interests" USING btree ("_parent_id");
  CREATE INDEX "doctors_languages_order_idx" ON "doctors_languages" USING btree ("order");
  CREATE INDEX "doctors_languages_parent_idx" ON "doctors_languages" USING btree ("parent_id");
  CREATE UNIQUE INDEX "doctors_slug_idx" ON "doctors" USING btree ("slug");
  CREATE INDEX "doctors_specialty_idx" ON "doctors" USING btree ("specialty_id");
  CREATE INDEX "doctors_department_idx" ON "doctors" USING btree ("department_id");
  CREATE INDEX "doctors_facility_idx" ON "doctors" USING btree ("facility_id");
  CREATE INDEX "doctors_clinic_location_clinic_location_building_idx" ON "doctors" USING btree ("clinic_location_building_id");
  CREATE INDEX "doctors_clinic_location_clinic_location_floor_idx" ON "doctors" USING btree ("clinic_location_floor_id");
  CREATE INDEX "doctors_clinic_location_clinic_location_room_idx" ON "doctors" USING btree ("clinic_location_room_id");
  CREATE INDEX "doctors_photo_idx" ON "doctors" USING btree ("photo_id");
  CREATE INDEX "doctors_updated_at_idx" ON "doctors" USING btree ("updated_at");
  CREATE INDEX "doctors_created_at_idx" ON "doctors" USING btree ("created_at");
  CREATE INDEX "doctors__status_idx" ON "doctors" USING btree ("_status");
  CREATE INDEX "doctors_meta_meta_image_idx" ON "doctors_locales" USING btree ("meta_image_id","_locale");
  CREATE UNIQUE INDEX "doctors_locales_locale_parent_id_unique" ON "doctors_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_doctors_v_version_subspecialties_order_idx" ON "_doctors_v_version_subspecialties" USING btree ("_order");
  CREATE INDEX "_doctors_v_version_subspecialties_parent_id_idx" ON "_doctors_v_version_subspecialties" USING btree ("_parent_id");
  CREATE INDEX "_doctors_v_version_qualifications_order_idx" ON "_doctors_v_version_qualifications" USING btree ("_order");
  CREATE INDEX "_doctors_v_version_qualifications_parent_id_idx" ON "_doctors_v_version_qualifications" USING btree ("_parent_id");
  CREATE INDEX "_doctors_v_version_opd_schedule_days_order_idx" ON "_doctors_v_version_opd_schedule_days" USING btree ("order");
  CREATE INDEX "_doctors_v_version_opd_schedule_days_parent_idx" ON "_doctors_v_version_opd_schedule_days" USING btree ("parent_id");
  CREATE INDEX "_doctors_v_version_opd_schedule_order_idx" ON "_doctors_v_version_opd_schedule" USING btree ("_order");
  CREATE INDEX "_doctors_v_version_opd_schedule_parent_id_idx" ON "_doctors_v_version_opd_schedule" USING btree ("_parent_id");
  CREATE INDEX "_doctors_v_version_clinical_interests_order_idx" ON "_doctors_v_version_clinical_interests" USING btree ("_order");
  CREATE INDEX "_doctors_v_version_clinical_interests_parent_id_idx" ON "_doctors_v_version_clinical_interests" USING btree ("_parent_id");
  CREATE INDEX "_doctors_v_version_languages_order_idx" ON "_doctors_v_version_languages" USING btree ("order");
  CREATE INDEX "_doctors_v_version_languages_parent_idx" ON "_doctors_v_version_languages" USING btree ("parent_id");
  CREATE INDEX "_doctors_v_parent_idx" ON "_doctors_v" USING btree ("parent_id");
  CREATE INDEX "_doctors_v_version_version_slug_idx" ON "_doctors_v" USING btree ("version_slug");
  CREATE INDEX "_doctors_v_version_version_specialty_idx" ON "_doctors_v" USING btree ("version_specialty_id");
  CREATE INDEX "_doctors_v_version_version_department_idx" ON "_doctors_v" USING btree ("version_department_id");
  CREATE INDEX "_doctors_v_version_version_facility_idx" ON "_doctors_v" USING btree ("version_facility_id");
  CREATE INDEX "_doctors_v_version_clinic_location_version_clinic_locati_idx" ON "_doctors_v" USING btree ("version_clinic_location_building_id");
  CREATE INDEX "_doctors_v_version_clinic_location_version_clinic_loca_1_idx" ON "_doctors_v" USING btree ("version_clinic_location_floor_id");
  CREATE INDEX "_doctors_v_version_clinic_location_version_clinic_loca_2_idx" ON "_doctors_v" USING btree ("version_clinic_location_room_id");
  CREATE INDEX "_doctors_v_version_version_photo_idx" ON "_doctors_v" USING btree ("version_photo_id");
  CREATE INDEX "_doctors_v_version_version_updated_at_idx" ON "_doctors_v" USING btree ("version_updated_at");
  CREATE INDEX "_doctors_v_version_version_created_at_idx" ON "_doctors_v" USING btree ("version_created_at");
  CREATE INDEX "_doctors_v_version_version__status_idx" ON "_doctors_v" USING btree ("version__status");
  CREATE INDEX "_doctors_v_created_at_idx" ON "_doctors_v" USING btree ("created_at");
  CREATE INDEX "_doctors_v_updated_at_idx" ON "_doctors_v" USING btree ("updated_at");
  CREATE INDEX "_doctors_v_snapshot_idx" ON "_doctors_v" USING btree ("snapshot");
  CREATE INDEX "_doctors_v_published_locale_idx" ON "_doctors_v" USING btree ("published_locale");
  CREATE INDEX "_doctors_v_latest_idx" ON "_doctors_v" USING btree ("latest");
  CREATE INDEX "_doctors_v_version_meta_version_meta_image_idx" ON "_doctors_v_locales" USING btree ("version_meta_image_id","_locale");
  CREATE UNIQUE INDEX "_doctors_v_locales_locale_parent_id_unique" ON "_doctors_v_locales" USING btree ("_locale","_parent_id");
  CREATE UNIQUE INDEX "services_slug_idx" ON "services" USING btree ("slug");
  CREATE INDEX "services_department_idx" ON "services" USING btree ("department_id");
  CREATE INDEX "services_facility_idx" ON "services" USING btree ("facility_id");
  CREATE INDEX "services_building_idx" ON "services" USING btree ("building_id");
  CREATE INDEX "services_floor_idx" ON "services" USING btree ("floor_id");
  CREATE INDEX "services_room_idx" ON "services" USING btree ("room_id");
  CREATE INDEX "services_hero_image_idx" ON "services" USING btree ("hero_image_id");
  CREATE INDEX "services_updated_at_idx" ON "services" USING btree ("updated_at");
  CREATE INDEX "services_created_at_idx" ON "services" USING btree ("created_at");
  CREATE INDEX "services__status_idx" ON "services" USING btree ("_status");
  CREATE INDEX "services_meta_meta_image_idx" ON "services_locales" USING btree ("meta_image_id","_locale");
  CREATE UNIQUE INDEX "services_locales_locale_parent_id_unique" ON "services_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "services_rels_order_idx" ON "services_rels" USING btree ("order");
  CREATE INDEX "services_rels_parent_idx" ON "services_rels" USING btree ("parent_id");
  CREATE INDEX "services_rels_path_idx" ON "services_rels" USING btree ("path");
  CREATE INDEX "services_rels_doctors_id_idx" ON "services_rels" USING btree ("doctors_id");
  CREATE INDEX "_services_v_parent_idx" ON "_services_v" USING btree ("parent_id");
  CREATE INDEX "_services_v_version_version_slug_idx" ON "_services_v" USING btree ("version_slug");
  CREATE INDEX "_services_v_version_version_department_idx" ON "_services_v" USING btree ("version_department_id");
  CREATE INDEX "_services_v_version_version_facility_idx" ON "_services_v" USING btree ("version_facility_id");
  CREATE INDEX "_services_v_version_version_building_idx" ON "_services_v" USING btree ("version_building_id");
  CREATE INDEX "_services_v_version_version_floor_idx" ON "_services_v" USING btree ("version_floor_id");
  CREATE INDEX "_services_v_version_version_room_idx" ON "_services_v" USING btree ("version_room_id");
  CREATE INDEX "_services_v_version_version_hero_image_idx" ON "_services_v" USING btree ("version_hero_image_id");
  CREATE INDEX "_services_v_version_version_updated_at_idx" ON "_services_v" USING btree ("version_updated_at");
  CREATE INDEX "_services_v_version_version_created_at_idx" ON "_services_v" USING btree ("version_created_at");
  CREATE INDEX "_services_v_version_version__status_idx" ON "_services_v" USING btree ("version__status");
  CREATE INDEX "_services_v_created_at_idx" ON "_services_v" USING btree ("created_at");
  CREATE INDEX "_services_v_updated_at_idx" ON "_services_v" USING btree ("updated_at");
  CREATE INDEX "_services_v_snapshot_idx" ON "_services_v" USING btree ("snapshot");
  CREATE INDEX "_services_v_published_locale_idx" ON "_services_v" USING btree ("published_locale");
  CREATE INDEX "_services_v_latest_idx" ON "_services_v" USING btree ("latest");
  CREATE INDEX "_services_v_version_meta_version_meta_image_idx" ON "_services_v_locales" USING btree ("version_meta_image_id","_locale");
  CREATE UNIQUE INDEX "_services_v_locales_locale_parent_id_unique" ON "_services_v_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_services_v_rels_order_idx" ON "_services_v_rels" USING btree ("order");
  CREATE INDEX "_services_v_rels_parent_idx" ON "_services_v_rels" USING btree ("parent_id");
  CREATE INDEX "_services_v_rels_path_idx" ON "_services_v_rels" USING btree ("path");
  CREATE INDEX "_services_v_rels_doctors_id_idx" ON "_services_v_rels" USING btree ("doctors_id");
  CREATE INDEX "contact_points_facility_idx" ON "contact_points" USING btree ("facility_id");
  CREATE INDEX "contact_points_updated_at_idx" ON "contact_points" USING btree ("updated_at");
  CREATE INDEX "contact_points_created_at_idx" ON "contact_points" USING btree ("created_at");
  CREATE UNIQUE INDEX "pages_slug_idx" ON "pages" USING btree ("slug");
  CREATE INDEX "pages_hero_image_idx" ON "pages" USING btree ("hero_image_id");
  CREATE INDEX "pages_updated_at_idx" ON "pages" USING btree ("updated_at");
  CREATE INDEX "pages_created_at_idx" ON "pages" USING btree ("created_at");
  CREATE INDEX "pages__status_idx" ON "pages" USING btree ("_status");
  CREATE INDEX "pages_meta_meta_image_idx" ON "pages_locales" USING btree ("meta_image_id","_locale");
  CREATE UNIQUE INDEX "pages_locales_locale_parent_id_unique" ON "pages_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_pages_v_parent_idx" ON "_pages_v" USING btree ("parent_id");
  CREATE INDEX "_pages_v_version_version_slug_idx" ON "_pages_v" USING btree ("version_slug");
  CREATE INDEX "_pages_v_version_version_hero_image_idx" ON "_pages_v" USING btree ("version_hero_image_id");
  CREATE INDEX "_pages_v_version_version_updated_at_idx" ON "_pages_v" USING btree ("version_updated_at");
  CREATE INDEX "_pages_v_version_version_created_at_idx" ON "_pages_v" USING btree ("version_created_at");
  CREATE INDEX "_pages_v_version_version__status_idx" ON "_pages_v" USING btree ("version__status");
  CREATE INDEX "_pages_v_created_at_idx" ON "_pages_v" USING btree ("created_at");
  CREATE INDEX "_pages_v_updated_at_idx" ON "_pages_v" USING btree ("updated_at");
  CREATE INDEX "_pages_v_snapshot_idx" ON "_pages_v" USING btree ("snapshot");
  CREATE INDEX "_pages_v_published_locale_idx" ON "_pages_v" USING btree ("published_locale");
  CREATE INDEX "_pages_v_latest_idx" ON "_pages_v" USING btree ("latest");
  CREATE INDEX "_pages_v_version_meta_version_meta_image_idx" ON "_pages_v_locales" USING btree ("version_meta_image_id","_locale");
  CREATE UNIQUE INDEX "_pages_v_locales_locale_parent_id_unique" ON "_pages_v_locales" USING btree ("_locale","_parent_id");
  CREATE UNIQUE INDEX "news_articles_slug_idx" ON "news_articles" USING btree ("slug");
  CREATE INDEX "news_articles_hero_image_idx" ON "news_articles" USING btree ("hero_image_id");
  CREATE INDEX "news_articles_updated_at_idx" ON "news_articles" USING btree ("updated_at");
  CREATE INDEX "news_articles_created_at_idx" ON "news_articles" USING btree ("created_at");
  CREATE INDEX "news_articles__status_idx" ON "news_articles" USING btree ("_status");
  CREATE INDEX "news_articles_meta_meta_image_idx" ON "news_articles_locales" USING btree ("meta_image_id","_locale");
  CREATE UNIQUE INDEX "news_articles_locales_locale_parent_id_unique" ON "news_articles_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_news_articles_v_parent_idx" ON "_news_articles_v" USING btree ("parent_id");
  CREATE INDEX "_news_articles_v_version_version_slug_idx" ON "_news_articles_v" USING btree ("version_slug");
  CREATE INDEX "_news_articles_v_version_version_hero_image_idx" ON "_news_articles_v" USING btree ("version_hero_image_id");
  CREATE INDEX "_news_articles_v_version_version_updated_at_idx" ON "_news_articles_v" USING btree ("version_updated_at");
  CREATE INDEX "_news_articles_v_version_version_created_at_idx" ON "_news_articles_v" USING btree ("version_created_at");
  CREATE INDEX "_news_articles_v_version_version__status_idx" ON "_news_articles_v" USING btree ("version__status");
  CREATE INDEX "_news_articles_v_created_at_idx" ON "_news_articles_v" USING btree ("created_at");
  CREATE INDEX "_news_articles_v_updated_at_idx" ON "_news_articles_v" USING btree ("updated_at");
  CREATE INDEX "_news_articles_v_snapshot_idx" ON "_news_articles_v" USING btree ("snapshot");
  CREATE INDEX "_news_articles_v_published_locale_idx" ON "_news_articles_v" USING btree ("published_locale");
  CREATE INDEX "_news_articles_v_latest_idx" ON "_news_articles_v" USING btree ("latest");
  CREATE INDEX "_news_articles_v_version_meta_version_meta_image_idx" ON "_news_articles_v_locales" USING btree ("version_meta_image_id","_locale");
  CREATE UNIQUE INDEX "_news_articles_v_locales_locale_parent_id_unique" ON "_news_articles_v_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "faqs_updated_at_idx" ON "faqs" USING btree ("updated_at");
  CREATE INDEX "faqs_created_at_idx" ON "faqs" USING btree ("created_at");
  CREATE UNIQUE INDEX "faqs_locales_locale_parent_id_unique" ON "faqs_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "notices_updated_at_idx" ON "notices" USING btree ("updated_at");
  CREATE INDEX "notices_created_at_idx" ON "notices" USING btree ("created_at");
  CREATE UNIQUE INDEX "notices_locales_locale_parent_id_unique" ON "notices_locales" USING btree ("_locale","_parent_id");
  CREATE UNIQUE INDEX "legal_documents_slug_idx" ON "legal_documents" USING btree ("slug");
  CREATE INDEX "legal_documents_updated_at_idx" ON "legal_documents" USING btree ("updated_at");
  CREATE INDEX "legal_documents_created_at_idx" ON "legal_documents" USING btree ("created_at");
  CREATE INDEX "legal_documents__status_idx" ON "legal_documents" USING btree ("_status");
  CREATE UNIQUE INDEX "legal_documents_locales_locale_parent_id_unique" ON "legal_documents_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_legal_documents_v_parent_idx" ON "_legal_documents_v" USING btree ("parent_id");
  CREATE INDEX "_legal_documents_v_version_version_slug_idx" ON "_legal_documents_v" USING btree ("version_slug");
  CREATE INDEX "_legal_documents_v_version_version_updated_at_idx" ON "_legal_documents_v" USING btree ("version_updated_at");
  CREATE INDEX "_legal_documents_v_version_version_created_at_idx" ON "_legal_documents_v" USING btree ("version_created_at");
  CREATE INDEX "_legal_documents_v_version_version__status_idx" ON "_legal_documents_v" USING btree ("version__status");
  CREATE INDEX "_legal_documents_v_created_at_idx" ON "_legal_documents_v" USING btree ("created_at");
  CREATE INDEX "_legal_documents_v_updated_at_idx" ON "_legal_documents_v" USING btree ("updated_at");
  CREATE INDEX "_legal_documents_v_snapshot_idx" ON "_legal_documents_v" USING btree ("snapshot");
  CREATE INDEX "_legal_documents_v_published_locale_idx" ON "_legal_documents_v" USING btree ("published_locale");
  CREATE INDEX "_legal_documents_v_latest_idx" ON "_legal_documents_v" USING btree ("latest");
  CREATE UNIQUE INDEX "_legal_documents_v_locales_locale_parent_id_unique" ON "_legal_documents_v_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "donation_campaigns_updated_at_idx" ON "donation_campaigns" USING btree ("updated_at");
  CREATE INDEX "donation_campaigns_created_at_idx" ON "donation_campaigns" USING btree ("created_at");
  CREATE UNIQUE INDEX "donation_campaigns_locales_locale_parent_id_unique" ON "donation_campaigns_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "search_aliases_term_idx" ON "search_aliases" USING btree ("term");
  CREATE INDEX "search_aliases_target_department_idx" ON "search_aliases" USING btree ("target_department_id");
  CREATE INDEX "search_aliases_target_service_idx" ON "search_aliases" USING btree ("target_service_id");
  CREATE INDEX "search_aliases_target_facility_idx" ON "search_aliases" USING btree ("target_facility_id");
  CREATE INDEX "search_aliases_updated_at_idx" ON "search_aliases" USING btree ("updated_at");
  CREATE INDEX "search_aliases_created_at_idx" ON "search_aliases" USING btree ("created_at");
  CREATE INDEX "audit_events_performed_by_idx" ON "audit_events" USING btree ("performed_by_id");
  CREATE INDEX "audit_events_updated_at_idx" ON "audit_events" USING btree ("updated_at");
  CREATE INDEX "audit_events_created_at_idx" ON "audit_events" USING btree ("created_at");
  CREATE INDEX "impact_reports_metrics_order_idx" ON "impact_reports_metrics" USING btree ("_order");
  CREATE INDEX "impact_reports_metrics_parent_id_idx" ON "impact_reports_metrics" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "impact_reports_metrics_locales_locale_parent_id_unique" ON "impact_reports_metrics_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "impact_reports_report_pdf_idx" ON "impact_reports" USING btree ("report_pdf_id");
  CREATE INDEX "impact_reports_cover_image_idx" ON "impact_reports" USING btree ("cover_image_id");
  CREATE INDEX "impact_reports_updated_at_idx" ON "impact_reports" USING btree ("updated_at");
  CREATE INDEX "impact_reports_created_at_idx" ON "impact_reports" USING btree ("created_at");
  CREATE INDEX "impact_reports__status_idx" ON "impact_reports" USING btree ("_status");
  CREATE UNIQUE INDEX "impact_reports_locales_locale_parent_id_unique" ON "impact_reports_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_impact_reports_v_version_metrics_order_idx" ON "_impact_reports_v_version_metrics" USING btree ("_order");
  CREATE INDEX "_impact_reports_v_version_metrics_parent_id_idx" ON "_impact_reports_v_version_metrics" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "_impact_reports_v_version_metrics_locales_locale_parent_id_u" ON "_impact_reports_v_version_metrics_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_impact_reports_v_parent_idx" ON "_impact_reports_v" USING btree ("parent_id");
  CREATE INDEX "_impact_reports_v_version_version_report_pdf_idx" ON "_impact_reports_v" USING btree ("version_report_pdf_id");
  CREATE INDEX "_impact_reports_v_version_version_cover_image_idx" ON "_impact_reports_v" USING btree ("version_cover_image_id");
  CREATE INDEX "_impact_reports_v_version_version_updated_at_idx" ON "_impact_reports_v" USING btree ("version_updated_at");
  CREATE INDEX "_impact_reports_v_version_version_created_at_idx" ON "_impact_reports_v" USING btree ("version_created_at");
  CREATE INDEX "_impact_reports_v_version_version__status_idx" ON "_impact_reports_v" USING btree ("version__status");
  CREATE INDEX "_impact_reports_v_created_at_idx" ON "_impact_reports_v" USING btree ("created_at");
  CREATE INDEX "_impact_reports_v_updated_at_idx" ON "_impact_reports_v" USING btree ("updated_at");
  CREATE INDEX "_impact_reports_v_snapshot_idx" ON "_impact_reports_v" USING btree ("snapshot");
  CREATE INDEX "_impact_reports_v_published_locale_idx" ON "_impact_reports_v" USING btree ("published_locale");
  CREATE INDEX "_impact_reports_v_latest_idx" ON "_impact_reports_v" USING btree ("latest");
  CREATE UNIQUE INDEX "_impact_reports_v_locales_locale_parent_id_unique" ON "_impact_reports_v_locales" USING btree ("_locale","_parent_id");
  CREATE UNIQUE INDEX "careers_slug_idx" ON "careers" USING btree ("slug");
  CREATE INDEX "careers_facility_idx" ON "careers" USING btree ("facility_id");
  CREATE INDEX "careers_updated_at_idx" ON "careers" USING btree ("updated_at");
  CREATE INDEX "careers_created_at_idx" ON "careers" USING btree ("created_at");
  CREATE INDEX "careers__status_idx" ON "careers" USING btree ("_status");
  CREATE INDEX "careers_meta_meta_image_idx" ON "careers_locales" USING btree ("meta_image_id","_locale");
  CREATE UNIQUE INDEX "careers_locales_locale_parent_id_unique" ON "careers_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_careers_v_parent_idx" ON "_careers_v" USING btree ("parent_id");
  CREATE INDEX "_careers_v_version_version_slug_idx" ON "_careers_v" USING btree ("version_slug");
  CREATE INDEX "_careers_v_version_version_facility_idx" ON "_careers_v" USING btree ("version_facility_id");
  CREATE INDEX "_careers_v_version_version_updated_at_idx" ON "_careers_v" USING btree ("version_updated_at");
  CREATE INDEX "_careers_v_version_version_created_at_idx" ON "_careers_v" USING btree ("version_created_at");
  CREATE INDEX "_careers_v_version_version__status_idx" ON "_careers_v" USING btree ("version__status");
  CREATE INDEX "_careers_v_created_at_idx" ON "_careers_v" USING btree ("created_at");
  CREATE INDEX "_careers_v_updated_at_idx" ON "_careers_v" USING btree ("updated_at");
  CREATE INDEX "_careers_v_snapshot_idx" ON "_careers_v" USING btree ("snapshot");
  CREATE INDEX "_careers_v_published_locale_idx" ON "_careers_v" USING btree ("published_locale");
  CREATE INDEX "_careers_v_latest_idx" ON "_careers_v" USING btree ("latest");
  CREATE INDEX "_careers_v_version_meta_version_meta_image_idx" ON "_careers_v_locales" USING btree ("version_meta_image_id","_locale");
  CREATE UNIQUE INDEX "_careers_v_locales_locale_parent_id_unique" ON "_careers_v_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "search_updated_at_idx" ON "search" USING btree ("updated_at");
  CREATE INDEX "search_created_at_idx" ON "search" USING btree ("created_at");
  CREATE UNIQUE INDEX "search_locales_locale_parent_id_unique" ON "search_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "search_rels_order_idx" ON "search_rels" USING btree ("order");
  CREATE INDEX "search_rels_parent_idx" ON "search_rels" USING btree ("parent_id");
  CREATE INDEX "search_rels_path_idx" ON "search_rels" USING btree ("path");
  CREATE INDEX "search_rels_doctors_id_idx" ON "search_rels" USING btree ("doctors_id");
  CREATE INDEX "search_rels_departments_id_idx" ON "search_rels" USING btree ("departments_id");
  CREATE INDEX "search_rels_services_id_idx" ON "search_rels" USING btree ("services_id");
  CREATE INDEX "search_rels_facilities_id_idx" ON "search_rels" USING btree ("facilities_id");
  CREATE INDEX "search_rels_news_articles_id_idx" ON "search_rels" USING btree ("news_articles_id");
  CREATE INDEX "search_rels_pages_id_idx" ON "search_rels" USING btree ("pages_id");
  CREATE INDEX "search_rels_careers_id_idx" ON "search_rels" USING btree ("careers_id");
  CREATE UNIQUE INDEX "payload_kv_key_idx" ON "payload_kv" USING btree ("key");
  CREATE INDEX "payload_locked_documents_global_slug_idx" ON "payload_locked_documents" USING btree ("global_slug");
  CREATE INDEX "payload_locked_documents_updated_at_idx" ON "payload_locked_documents" USING btree ("updated_at");
  CREATE INDEX "payload_locked_documents_created_at_idx" ON "payload_locked_documents" USING btree ("created_at");
  CREATE INDEX "payload_locked_documents_rels_order_idx" ON "payload_locked_documents_rels" USING btree ("order");
  CREATE INDEX "payload_locked_documents_rels_parent_idx" ON "payload_locked_documents_rels" USING btree ("parent_id");
  CREATE INDEX "payload_locked_documents_rels_path_idx" ON "payload_locked_documents_rels" USING btree ("path");
  CREATE INDEX "payload_locked_documents_rels_admin_users_id_idx" ON "payload_locked_documents_rels" USING btree ("admin_users_id");
  CREATE INDEX "payload_locked_documents_rels_media_id_idx" ON "payload_locked_documents_rels" USING btree ("media_id");
  CREATE INDEX "payload_locked_documents_rels_facilities_id_idx" ON "payload_locked_documents_rels" USING btree ("facilities_id");
  CREATE INDEX "payload_locked_documents_rels_buildings_id_idx" ON "payload_locked_documents_rels" USING btree ("buildings_id");
  CREATE INDEX "payload_locked_documents_rels_floors_id_idx" ON "payload_locked_documents_rels" USING btree ("floors_id");
  CREATE INDEX "payload_locked_documents_rels_rooms_id_idx" ON "payload_locked_documents_rels" USING btree ("rooms_id");
  CREATE INDEX "payload_locked_documents_rels_departments_id_idx" ON "payload_locked_documents_rels" USING btree ("departments_id");
  CREATE INDEX "payload_locked_documents_rels_specialties_id_idx" ON "payload_locked_documents_rels" USING btree ("specialties_id");
  CREATE INDEX "payload_locked_documents_rels_doctors_id_idx" ON "payload_locked_documents_rels" USING btree ("doctors_id");
  CREATE INDEX "payload_locked_documents_rels_services_id_idx" ON "payload_locked_documents_rels" USING btree ("services_id");
  CREATE INDEX "payload_locked_documents_rels_contact_points_id_idx" ON "payload_locked_documents_rels" USING btree ("contact_points_id");
  CREATE INDEX "payload_locked_documents_rels_pages_id_idx" ON "payload_locked_documents_rels" USING btree ("pages_id");
  CREATE INDEX "payload_locked_documents_rels_news_articles_id_idx" ON "payload_locked_documents_rels" USING btree ("news_articles_id");
  CREATE INDEX "payload_locked_documents_rels_faqs_id_idx" ON "payload_locked_documents_rels" USING btree ("faqs_id");
  CREATE INDEX "payload_locked_documents_rels_notices_id_idx" ON "payload_locked_documents_rels" USING btree ("notices_id");
  CREATE INDEX "payload_locked_documents_rels_legal_documents_id_idx" ON "payload_locked_documents_rels" USING btree ("legal_documents_id");
  CREATE INDEX "payload_locked_documents_rels_donation_campaigns_id_idx" ON "payload_locked_documents_rels" USING btree ("donation_campaigns_id");
  CREATE INDEX "payload_locked_documents_rels_search_aliases_id_idx" ON "payload_locked_documents_rels" USING btree ("search_aliases_id");
  CREATE INDEX "payload_locked_documents_rels_audit_events_id_idx" ON "payload_locked_documents_rels" USING btree ("audit_events_id");
  CREATE INDEX "payload_locked_documents_rels_impact_reports_id_idx" ON "payload_locked_documents_rels" USING btree ("impact_reports_id");
  CREATE INDEX "payload_locked_documents_rels_careers_id_idx" ON "payload_locked_documents_rels" USING btree ("careers_id");
  CREATE INDEX "payload_locked_documents_rels_search_id_idx" ON "payload_locked_documents_rels" USING btree ("search_id");
  CREATE INDEX "payload_preferences_key_idx" ON "payload_preferences" USING btree ("key");
  CREATE INDEX "payload_preferences_updated_at_idx" ON "payload_preferences" USING btree ("updated_at");
  CREATE INDEX "payload_preferences_created_at_idx" ON "payload_preferences" USING btree ("created_at");
  CREATE INDEX "payload_preferences_rels_order_idx" ON "payload_preferences_rels" USING btree ("order");
  CREATE INDEX "payload_preferences_rels_parent_idx" ON "payload_preferences_rels" USING btree ("parent_id");
  CREATE INDEX "payload_preferences_rels_path_idx" ON "payload_preferences_rels" USING btree ("path");
  CREATE INDEX "payload_preferences_rels_admin_users_id_idx" ON "payload_preferences_rels" USING btree ("admin_users_id");
  CREATE INDEX "payload_migrations_updated_at_idx" ON "payload_migrations" USING btree ("updated_at");
  CREATE INDEX "payload_migrations_created_at_idx" ON "payload_migrations" USING btree ("created_at");
  CREATE INDEX "site_settings_logo_idx" ON "site_settings" USING btree ("logo_id");
  CREATE INDEX "site_settings_logo_light_idx" ON "site_settings" USING btree ("logo_light_id");
  CREATE INDEX "site_settings_favicon_idx" ON "site_settings" USING btree ("favicon_id");
  CREATE INDEX "site_settings_og_image_idx" ON "site_settings" USING btree ("og_image_id");
  CREATE UNIQUE INDEX "site_settings_locales_locale_parent_id_unique" ON "site_settings_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "navigation_main_nav_order_idx" ON "navigation_main_nav" USING btree ("_order");
  CREATE INDEX "navigation_main_nav_parent_id_idx" ON "navigation_main_nav" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "emergency_banner_locales_locale_parent_id_unique" ON "emergency_banner_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "homepage_featured_impact_report_idx" ON "homepage" USING btree ("featured_impact_report_id");
  CREATE UNIQUE INDEX "homepage_locales_locale_parent_id_unique" ON "homepage_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "homepage_rels_order_idx" ON "homepage_rels" USING btree ("order");
  CREATE INDEX "homepage_rels_parent_idx" ON "homepage_rels" USING btree ("parent_id");
  CREATE INDEX "homepage_rels_path_idx" ON "homepage_rels" USING btree ("path");
  CREATE INDEX "homepage_rels_doctors_id_idx" ON "homepage_rels" USING btree ("doctors_id");
  CREATE INDEX "homepage_rels_services_id_idx" ON "homepage_rels" USING btree ("services_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "admin_users_sessions" CASCADE;
  DROP TABLE "admin_users" CASCADE;
  DROP TABLE "media" CASCADE;
  DROP TABLE "facilities_phones" CASCADE;
  DROP TABLE "facilities_emails" CASCADE;
  DROP TABLE "facilities_images" CASCADE;
  DROP TABLE "facilities" CASCADE;
  DROP TABLE "facilities_locales" CASCADE;
  DROP TABLE "_facilities_v_version_phones" CASCADE;
  DROP TABLE "_facilities_v_version_emails" CASCADE;
  DROP TABLE "_facilities_v_version_images" CASCADE;
  DROP TABLE "_facilities_v" CASCADE;
  DROP TABLE "_facilities_v_locales" CASCADE;
  DROP TABLE "buildings" CASCADE;
  DROP TABLE "buildings_locales" CASCADE;
  DROP TABLE "floors" CASCADE;
  DROP TABLE "rooms" CASCADE;
  DROP TABLE "departments" CASCADE;
  DROP TABLE "departments_locales" CASCADE;
  DROP TABLE "_departments_v" CASCADE;
  DROP TABLE "_departments_v_locales" CASCADE;
  DROP TABLE "specialties_aliases" CASCADE;
  DROP TABLE "specialties" CASCADE;
  DROP TABLE "specialties_locales" CASCADE;
  DROP TABLE "doctors_subspecialties" CASCADE;
  DROP TABLE "doctors_qualifications" CASCADE;
  DROP TABLE "doctors_opd_schedule_days" CASCADE;
  DROP TABLE "doctors_opd_schedule" CASCADE;
  DROP TABLE "doctors_clinical_interests" CASCADE;
  DROP TABLE "doctors_languages" CASCADE;
  DROP TABLE "doctors" CASCADE;
  DROP TABLE "doctors_locales" CASCADE;
  DROP TABLE "_doctors_v_version_subspecialties" CASCADE;
  DROP TABLE "_doctors_v_version_qualifications" CASCADE;
  DROP TABLE "_doctors_v_version_opd_schedule_days" CASCADE;
  DROP TABLE "_doctors_v_version_opd_schedule" CASCADE;
  DROP TABLE "_doctors_v_version_clinical_interests" CASCADE;
  DROP TABLE "_doctors_v_version_languages" CASCADE;
  DROP TABLE "_doctors_v" CASCADE;
  DROP TABLE "_doctors_v_locales" CASCADE;
  DROP TABLE "services" CASCADE;
  DROP TABLE "services_locales" CASCADE;
  DROP TABLE "services_rels" CASCADE;
  DROP TABLE "_services_v" CASCADE;
  DROP TABLE "_services_v_locales" CASCADE;
  DROP TABLE "_services_v_rels" CASCADE;
  DROP TABLE "contact_points" CASCADE;
  DROP TABLE "pages" CASCADE;
  DROP TABLE "pages_locales" CASCADE;
  DROP TABLE "_pages_v" CASCADE;
  DROP TABLE "_pages_v_locales" CASCADE;
  DROP TABLE "news_articles" CASCADE;
  DROP TABLE "news_articles_locales" CASCADE;
  DROP TABLE "_news_articles_v" CASCADE;
  DROP TABLE "_news_articles_v_locales" CASCADE;
  DROP TABLE "faqs" CASCADE;
  DROP TABLE "faqs_locales" CASCADE;
  DROP TABLE "notices" CASCADE;
  DROP TABLE "notices_locales" CASCADE;
  DROP TABLE "legal_documents" CASCADE;
  DROP TABLE "legal_documents_locales" CASCADE;
  DROP TABLE "_legal_documents_v" CASCADE;
  DROP TABLE "_legal_documents_v_locales" CASCADE;
  DROP TABLE "donation_campaigns" CASCADE;
  DROP TABLE "donation_campaigns_locales" CASCADE;
  DROP TABLE "search_aliases" CASCADE;
  DROP TABLE "audit_events" CASCADE;
  DROP TABLE "impact_reports_metrics" CASCADE;
  DROP TABLE "impact_reports_metrics_locales" CASCADE;
  DROP TABLE "impact_reports" CASCADE;
  DROP TABLE "impact_reports_locales" CASCADE;
  DROP TABLE "_impact_reports_v_version_metrics" CASCADE;
  DROP TABLE "_impact_reports_v_version_metrics_locales" CASCADE;
  DROP TABLE "_impact_reports_v" CASCADE;
  DROP TABLE "_impact_reports_v_locales" CASCADE;
  DROP TABLE "careers" CASCADE;
  DROP TABLE "careers_locales" CASCADE;
  DROP TABLE "_careers_v" CASCADE;
  DROP TABLE "_careers_v_locales" CASCADE;
  DROP TABLE "search" CASCADE;
  DROP TABLE "search_locales" CASCADE;
  DROP TABLE "search_rels" CASCADE;
  DROP TABLE "payload_kv" CASCADE;
  DROP TABLE "payload_locked_documents" CASCADE;
  DROP TABLE "payload_locked_documents_rels" CASCADE;
  DROP TABLE "payload_preferences" CASCADE;
  DROP TABLE "payload_preferences_rels" CASCADE;
  DROP TABLE "payload_migrations" CASCADE;
  DROP TABLE "site_settings" CASCADE;
  DROP TABLE "site_settings_locales" CASCADE;
  DROP TABLE "navigation_main_nav" CASCADE;
  DROP TABLE "navigation" CASCADE;
  DROP TABLE "emergency_banner" CASCADE;
  DROP TABLE "emergency_banner_locales" CASCADE;
  DROP TABLE "homepage" CASCADE;
  DROP TABLE "homepage_locales" CASCADE;
  DROP TABLE "homepage_rels" CASCADE;
  DROP TYPE "public"."_locales";
  DROP TYPE "public"."enum_admin_users_role";
  DROP TYPE "public"."enum_facilities_phones_type";
  DROP TYPE "public"."enum_facilities_emails_type";
  DROP TYPE "public"."enum_facilities_facility_type";
  DROP TYPE "public"."verif_status_enum";
  DROP TYPE "public"."enum_facilities_status";
  DROP TYPE "public"."enum__facilities_v_version_phones_type";
  DROP TYPE "public"."enum__facilities_v_version_emails_type";
  DROP TYPE "public"."enum__facilities_v_version_facility_type";
  DROP TYPE "public"."enum__facilities_v_version_status";
  DROP TYPE "public"."enum__facilities_v_published_locale";
  DROP TYPE "public"."enum_rooms_room_type";
  DROP TYPE "public"."enum_departments_status";
  DROP TYPE "public"."enum__departments_v_version_status";
  DROP TYPE "public"."enum__departments_v_published_locale";
  DROP TYPE "public"."enum_specialties_aliases_language";
  DROP TYPE "public"."enum_doctors_opd_schedule_days";
  DROP TYPE "public"."enum_doctors_languages";
  DROP TYPE "public"."enum_doctors_title";
  DROP TYPE "public"."enum_doctors_status";
  DROP TYPE "public"."enum__doctors_v_version_opd_schedule_days";
  DROP TYPE "public"."enum__doctors_v_version_languages";
  DROP TYPE "public"."enum__doctors_v_version_title";
  DROP TYPE "public"."enum__doctors_v_version_status";
  DROP TYPE "public"."enum__doctors_v_published_locale";
  DROP TYPE "public"."enum_services_category";
  DROP TYPE "public"."enum_services_patient_info_appointment_required";
  DROP TYPE "public"."enum_services_status";
  DROP TYPE "public"."enum__services_v_version_category";
  DROP TYPE "public"."enum__services_v_version_patient_info_appointment_required";
  DROP TYPE "public"."enum__services_v_version_status";
  DROP TYPE "public"."enum__services_v_published_locale";
  DROP TYPE "public"."enum_contact_points_type";
  DROP TYPE "public"."enum_pages_status";
  DROP TYPE "public"."enum__pages_v_version_status";
  DROP TYPE "public"."enum__pages_v_published_locale";
  DROP TYPE "public"."enum_news_articles_category";
  DROP TYPE "public"."enum_news_articles_status";
  DROP TYPE "public"."enum__news_articles_v_version_category";
  DROP TYPE "public"."enum__news_articles_v_version_status";
  DROP TYPE "public"."enum__news_articles_v_published_locale";
  DROP TYPE "public"."enum_faqs_category";
  DROP TYPE "public"."enum_notices_type";
  DROP TYPE "public"."enum_legal_documents_document_type";
  DROP TYPE "public"."enum_legal_documents_status";
  DROP TYPE "public"."enum__legal_documents_v_version_document_type";
  DROP TYPE "public"."enum__legal_documents_v_version_status";
  DROP TYPE "public"."enum__legal_documents_v_published_locale";
  DROP TYPE "public"."enum_donation_campaigns_cause_type";
  DROP TYPE "public"."enum_search_aliases_language";
  DROP TYPE "public"."enum_search_aliases_target_type";
  DROP TYPE "public"."enum_impact_reports_status";
  DROP TYPE "public"."enum__impact_reports_v_version_status";
  DROP TYPE "public"."enum__impact_reports_v_published_locale";
  DROP TYPE "public"."enum_careers_employment_type";
  DROP TYPE "public"."enum_careers_status";
  DROP TYPE "public"."enum__careers_v_version_employment_type";
  DROP TYPE "public"."enum__careers_v_version_status";
  DROP TYPE "public"."enum__careers_v_published_locale";
  DROP TYPE "public"."enum_emergency_banner_type";
  DROP TYPE "public"."enum_homepage_banner_type";`)
}
