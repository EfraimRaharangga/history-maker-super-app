<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', static function (Blueprint $table): void {
            $table->string('instagram_handle', 40)->nullable()->after('email');
            $table->string('district', 80)->nullable()->after('instagram_handle');
            $table->string('sub_district', 80)->nullable()->after('district');
            $table->text('address')->nullable()->after('sub_district');
        });
    }

    public function down(): void
    {
        Schema::table('users', static function (Blueprint $table): void {
            $table->dropColumn(['instagram_handle', 'district', 'sub_district', 'address']);
        });
    }
};
