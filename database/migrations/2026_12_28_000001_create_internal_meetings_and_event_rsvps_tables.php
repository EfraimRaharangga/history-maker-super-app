<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('internal_meetings', static function (Blueprint $table): void {
            $table->uuid('id')->primary();
            $table->string('scope', 32);
            $table->foreignUuid('wilayah_id')
                ->nullable()
                ->constrained('wilayahs')
                ->nullOnDelete();
            $table->string('title', 160);
            $table->string('status', 24)->default('draft');
            $table->dateTime('scheduled_at');
            $table->string('location_or_link', 255)->nullable();
            $table->text('agenda_notes')->nullable();
            $table->foreignUuid('created_by')
                ->nullable()
                ->constrained('users')
                ->nullOnDelete();
            $table->timestamps();
            $table->softDeletes();

            $table->index(['scope', 'wilayah_id', 'status', 'scheduled_at'], 'im_scope_wil_status_sched_idx');
            $table->index(['scheduled_at', 'status'], 'im_sched_status_idx');
        });

        Schema::create('internal_meeting_attendances', static function (Blueprint $table): void {
            $table->uuid('id')->primary();
            $table->foreignUuid('internal_meeting_id')
                ->constrained('internal_meetings')
                ->cascadeOnDelete();
            $table->foreignUuid('user_id')
                ->constrained('users')
                ->cascadeOnDelete();
            $table->string('status', 20)->default('present');
            $table->foreignUuid('checked_in_by')
                ->nullable()
                ->constrained('users')
                ->nullOnDelete();
            $table->timestamp('checked_in_at')->nullable();
            $table->timestamps();

            $table->unique(['internal_meeting_id', 'user_id'], 'ima_meeting_user_unique');
        });

        Schema::create('event_rsvps', static function (Blueprint $table): void {
            $table->uuid('id')->primary();
            $table->foreignUuid('event_id')
                ->constrained('events')
                ->cascadeOnDelete();
            $table->foreignUuid('user_id')
                ->constrained('users')
                ->cascadeOnDelete();
            $table->string('response', 20);
            $table->timestamp('responded_at');
            $table->timestamps();

            $table->unique(['event_id', 'user_id'], 'event_rsvps_event_user_unique');
            $table->index(['event_id', 'response'], 'event_rsvps_event_response_idx');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('event_rsvps');
        Schema::dropIfExists('internal_meeting_attendances');
        Schema::dropIfExists('internal_meetings');
    }
};
