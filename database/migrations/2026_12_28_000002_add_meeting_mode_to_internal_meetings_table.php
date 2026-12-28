<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('internal_meetings', static function (Blueprint $table): void {
            $table->string('meeting_mode', 16)->default('offline')->after('status');
        });
    }

    public function down(): void
    {
        Schema::table('internal_meetings', static function (Blueprint $table): void {
            $table->dropColumn('meeting_mode');
        });
    }
};
