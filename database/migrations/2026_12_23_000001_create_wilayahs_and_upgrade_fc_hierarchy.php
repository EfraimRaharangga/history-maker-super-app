<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('wilayahs', function (Blueprint $table): void {
            $table->uuid('id')->primary();
            $table->string('code', 24)->unique();
            $table->string('name', 120);
            $table->string('slug', 140)->unique();
            $table->string('region', 120)->nullable();
            $table->string('color_token', 32)->default('indigo');
            $table->boolean('is_active')->default(true)->index();
            $table->timestamps();
            $table->softDeletes();
        });

        Schema::table('family_cares', function (Blueprint $table): void {
            $table->foreignUuid('wilayah_id')
                ->nullable()
                ->after('id')
                ->constrained('wilayahs')
                ->nullOnDelete();

            $table->index(['wilayah_id', 'is_active'], 'fc_wilayah_active_idx');
        });

        Schema::table('users', function (Blueprint $table): void {
            $table->foreignUuid('wilayah_id')
                ->nullable()
                ->after('id')
                ->constrained('wilayahs')
                ->nullOnDelete();

            $table->boolean('has_served_as_rayon_leader')
                ->default(false)
                ->after('became_member_at');

            $table->index(['wilayah_id', 'is_active'], 'users_wilayah_active_idx');
            $table->index(['has_served_as_rayon_leader'], 'users_served_rayon_leader_idx');
        });

        Schema::table('family_care_membership_histories', function (Blueprint $table): void {
            $table->foreignUuid('wilayah_id')
                ->nullable()
                ->after('user_id')
                ->constrained('wilayahs')
                ->nullOnDelete();

            $table->index(['wilayah_id', 'effective_date', 'to_role'], 'fc_hist_wilayah_date_role_idx');
        });

        // Upgrade legacy event status 'completed' to 'done'
        DB::table('events')
            ->where('status', 'completed')
            ->update(['status' => 'done']);
    }

    public function down(): void
    {
        DB::table('events')
            ->where('status', 'done')
            ->update(['status' => 'completed']);

        Schema::table('family_care_membership_histories', function (Blueprint $table): void {
            $table->dropIndex('fc_hist_wilayah_date_role_idx');
            $table->dropConstrainedForeignId('wilayah_id');
        });

        Schema::table('users', function (Blueprint $table): void {
            $table->dropIndex('users_wilayah_active_idx');
            $table->dropIndex('users_served_rayon_leader_idx');
            $table->dropConstrainedForeignId('wilayah_id');
            $table->dropColumn('has_served_as_rayon_leader');
        });

        Schema::table('family_cares', function (Blueprint $table): void {
            $table->dropIndex('fc_wilayah_active_idx');
            $table->dropConstrainedForeignId('wilayah_id');
        });

        Schema::dropIfExists('wilayahs');
    }
};
