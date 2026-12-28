<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('home_banners', static function (Blueprint $table): void {
            $table->uuid('id')->primary();
            $table->string('title', 120)->nullable();
            $table->string('image_path', 255);
            $table->string('link_url', 500)->nullable();
            $table->unsignedSmallInteger('sort_order')->default(0);
            $table->boolean('is_active')->default(true);
            $table->dateTime('starts_at')->nullable();
            $table->dateTime('ends_at')->nullable();
            $table->foreignUuid('created_by')
                ->nullable()
                ->constrained('users')
                ->nullOnDelete();
            $table->timestamps();

            $table->index(['is_active', 'sort_order', 'starts_at', 'ends_at'], 'home_banners_active_schedule_idx');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('home_banners');
    }
};
