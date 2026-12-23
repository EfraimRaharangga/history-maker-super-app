<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('family_care_membership_histories', function (Blueprint $table): void {
            $table->uuid('id')->primary();
            $table->foreignUuid('user_id')->constrained('users')->cascadeOnDelete();
            $table->foreignUuid('family_care_id')->nullable()->constrained('family_cares')->nullOnDelete();
            $table->string('from_role', 40)->nullable();
            $table->string('to_role', 40);
            $table->string('reason', 40);
            $table->date('effective_date');
            $table->foreignUuid('changed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('created_at')->useCurrent();

            $table->index(['family_care_id', 'effective_date', 'to_role'], 'fc_hist_fc_date_role_idx');
            $table->index(['user_id', 'effective_date'], 'fc_hist_user_date_idx');
        });

        Schema::create('event_types', function (Blueprint $table): void {
            $table->uuid('id')->primary();
            $table->foreignUuid('family_care_id')->constrained('family_cares')->cascadeOnDelete();
            $table->string('name', 80);
            $table->boolean('is_active')->default(true);
            $table->timestamps();

            $table->index(['family_care_id', 'is_active']);
        });

        Schema::create('events', function (Blueprint $table): void {
            $table->uuid('id')->primary();
            $table->foreignUuid('family_care_id')->constrained('family_cares')->cascadeOnDelete();
            $table->foreignUuid('event_type_id')->nullable()->constrained('event_types')->nullOnDelete();
            $table->string('title', 160);
            $table->string('status', 24)->default('draft');
            $table->dateTime('scheduled_at');
            $table->unsignedSmallInteger('duration_minutes')->default(90);
            $table->string('location', 180)->nullable();
            $table->text('description')->nullable();
            $table->string('devotion_title', 180)->nullable();
            $table->json('devotion_verses')->nullable();
            $table->text('devotion_content')->nullable();
            $table->string('poster_path', 255)->nullable();
            $table->string('gdrive_archive_url', 500)->nullable();
            $table->char('feedback_pin', 4)->nullable();
            $table->timestamp('pin_expires_at')->nullable();
            $table->foreignUuid('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
            $table->softDeletes();

            $table->index(['family_care_id', 'status', 'scheduled_at'], 'events_fc_status_date_idx');
            $table->index(['scheduled_at', 'status'], 'events_date_status_idx');
            $table->index(['feedback_pin', 'pin_expires_at'], 'events_pin_expiry_idx');
        });

        Schema::create('event_photos', function (Blueprint $table): void {
            $table->uuid('id')->primary();
            $table->foreignUuid('family_care_id')->constrained('family_cares')->cascadeOnDelete();
            $table->foreignUuid('event_id')->constrained('events')->cascadeOnDelete();
            $table->string('photo_path', 255);
            $table->string('caption', 180)->nullable();
            $table->unsignedTinyInteger('sort_order')->default(1);
            $table->timestamps();

            $table->index(['event_id', 'sort_order']);
        });

        Schema::create('event_attendances', function (Blueprint $table): void {
            $table->uuid('id')->primary();
            $table->foreignUuid('family_care_id')->constrained('family_cares')->cascadeOnDelete();
            $table->foreignUuid('event_id')->constrained('events')->cascadeOnDelete();
            $table->foreignUuid('user_id')->constrained('users')->cascadeOnDelete();
            $table->string('status', 20)->default('present');
            $table->foreignUuid('checked_in_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('checked_in_at')->nullable();
            $table->timestamps();

            $table->unique(['event_id', 'user_id']);
            $table->index(['family_care_id', 'event_id', 'status'], 'att_fc_event_status_idx');
            $table->index(['user_id', 'status'], 'att_user_status_idx');
        });

        // 100% Technical Anonymity: deliberately NO user_id, NO ip_address, NO user_agent
        Schema::create('feedbacks', function (Blueprint $table): void {
            $table->uuid('id')->primary();
            $table->foreignUuid('family_care_id')->constrained('family_cares')->cascadeOnDelete();
            $table->foreignUuid('event_id')->constrained('events')->cascadeOnDelete();
            $table->unsignedTinyInteger('rating');
            $table->string('category', 40);
            $table->text('message');
            $table->boolean('needs_prayer_care')->default(false);
            $table->string('contact_name', 120)->nullable();
            $table->string('contact_info', 120)->nullable();
            $table->boolean('is_reviewed')->default(false);
            $table->timestamps();

            $table->index(['family_care_id', 'event_id', 'rating'], 'fb_fc_event_rating_idx');
            $table->index(['event_id', 'is_reviewed', 'needs_prayer_care'], 'fb_event_triage_idx');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('feedbacks');
        Schema::dropIfExists('event_attendances');
        Schema::dropIfExists('event_photos');
        Schema::dropIfExists('events');
        Schema::dropIfExists('event_types');
        Schema::dropIfExists('family_care_membership_histories');
    }
};
