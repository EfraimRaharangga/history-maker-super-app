<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('family_cares', function (Blueprint $table): void {
            $table->uuid('id')->primary();
            $table->string('code', 24)->unique();
            $table->string('name', 120);
            $table->string('slug', 140)->unique();
            $table->string('region', 120)->nullable();
            $table->string('color_token', 32)->default('indigo');
            $table->string('regular_schedule', 160)->nullable();
            $table->boolean('is_active')->default(true)->index();
            $table->timestamps();
            $table->softDeletes();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('family_cares');
    }
};
