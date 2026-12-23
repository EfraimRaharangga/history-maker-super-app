<?php

declare(strict_types=1);

namespace Database\Factories;

use App\Models\User;
use App\Support\MemberCodeGenerator;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

/**
 * @extends Factory<User>
 */
class UserFactory extends Factory
{
    protected static ?string $password;

    public function definition(): array
    {
        return [
            'family_care_id' => null,
            'member_code' => MemberCodeGenerator::generate(),
            'name' => fake()->name(),
            'phone' => '628'.fake()->unique()->numerify('##########'),
            'email' => fake()->unique()->safeEmail(),
            'email_verified_at' => now(),
            'password' => static::$password ??= Hash::make('password'),
            'birth_date' => fake()->dateTimeBetween('-28 years', '-17 years')->format('Y-m-d'),
            'joined_at' => now()->subMonths(3)->toDateString(),
            'became_member_at' => now()->subMonths(2)->toDateString(),
            'is_whitelisted' => true,
            'is_active' => true,
            'remember_token' => Str::random(10),
        ];
    }

    public function participant(): static
    {
        return $this->state(fn (): array => [
            'email' => null,
            'password' => null,
            'became_member_at' => null,
            'is_whitelisted' => false,
            'is_active' => true,
        ]);
    }
}
