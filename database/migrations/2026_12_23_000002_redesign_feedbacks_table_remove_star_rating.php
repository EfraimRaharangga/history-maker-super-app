<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Redesign feedbacks table without star rating or legacy category/message.
 * Preserves 100% technical anonymity: ZERO user_id, ip_address, or user_agent columns.
 */
return new class extends Migration
{
    public function up(): void
    {
        // Add replacement columns and composite indexes BEFORE dropping old index so InnoDB FK on family_care_id remains backed (prevents MySQL 1553)
        Schema::table('feedbacks', function (Blueprint $table): void {
            $table->string('word_understanding', 32)->default('understood')->after('event_id');
            $table->text('word_explanation')->nullable()->after('word_understanding');
            $table->string('atmosphere_feeling', 32)->default('friendly')->after('word_explanation');
            $table->text('atmosphere_explanation')->nullable()->after('atmosphere_feeling');
            $table->text('suggestion_critique')->nullable()->after('atmosphere_explanation');
            $table->text('prayer_request')->nullable()->after('needs_prayer_care');

            $table->index(['family_care_id', 'event_id', 'word_understanding'], 'fb_fc_event_word_idx');
            $table->index(['family_care_id', 'event_id', 'atmosphere_feeling'], 'fb_fc_event_atmo_idx');
        });

        Schema::table('feedbacks', function (Blueprint $table): void {
            $table->dropIndex('fb_fc_event_rating_idx');
        });

        Schema::table('feedbacks', function (Blueprint $table): void {
            $table->dropColumn(['rating', 'category', 'message']);
        });
    }

    public function down(): void
    {
        Schema::table('feedbacks', function (Blueprint $table): void {
            $table->unsignedTinyInteger('rating')->default(5)->after('event_id');
            $table->string('category', 40)->default('suggestion')->after('rating');
            $table->text('message')->nullable()->after('category');

            $table->index(['family_care_id', 'event_id', 'rating'], 'fb_fc_event_rating_idx');
        });

        Schema::table('feedbacks', function (Blueprint $table): void {
            $table->dropIndex('fb_fc_event_word_idx');
            $table->dropIndex('fb_fc_event_atmo_idx');
            $table->dropColumn([
                'word_understanding',
                'word_explanation',
                'atmosphere_feeling',
                'atmosphere_explanation',
                'suggestion_critique',
                'prayer_request',
            ]);
        });
    }
};
