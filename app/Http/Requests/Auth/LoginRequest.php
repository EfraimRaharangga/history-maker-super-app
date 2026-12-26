<?php

declare(strict_types=1);

namespace App\Http\Requests\Auth;

use App\Models\User;
use App\Support\MemberCodeGenerator;
use App\Support\PhoneNormalizer;
use Illuminate\Auth\Events\Lockout;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class LoginRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, list<string>>
     */
    public function rules(): array
    {
        return [
            'identifier' => ['required', 'string', 'max:80'],
            'password' => ['required', 'string', 'max:255'],
            'remember' => ['nullable', 'boolean'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'identifier.required' => 'Masukkan No. HP/WhatsApp atau ID Anggota Anda.',
            'password.required' => 'Masukkan kata sandi Anda.',
        ];
    }

    /**
     * Authenticate using normalized Phone (E.164) OR Member Code (`HM-YYYY-XXXX`).
     *
     * @throws ValidationException
     */
    public function authenticate(): User
    {
        $this->ensureIsNotRateLimited();

        $rawIdentifier = trim((string) $this->input('identifier'));
        $password = (string) $this->input('password');
        $remember = $this->boolean('remember');

        $user = $this->resolveUserByIdentifier($rawIdentifier);
        $dummyHash = '$2y$04$usesomesillystringfore7hnbRJHxXVLeakoG8K30oukPsA.ztMG';

        if ($user === null || empty($user->password)) {
            Hash::check($password, $dummyHash);
            RateLimiter::hit($this->throttleKey());
            RateLimiter::hit($this->ipThrottleKey());

            throw ValidationException::withMessages([
                'identifier' => 'No. HP / ID Anggota atau kata sandi tidak sesuai.',
            ]);
        }

        if (! Hash::check($password, $user->password)) {
            RateLimiter::hit($this->throttleKey());
            RateLimiter::hit($this->ipThrottleKey());

            throw ValidationException::withMessages([
                'identifier' => 'No. HP / ID Anggota atau kata sandi tidak sesuai.',
            ]);
        }

        $user->loadMissing('roles');

        if (! $user->canAuthenticate()) {
            RateLimiter::hit($this->throttleKey());
            RateLimiter::hit($this->ipThrottleKey());

            throw ValidationException::withMessages([
                'identifier' => 'Akun Anda belum aktif atau belum diizinkan masuk ke aplikasi. Hubungi Leader FC atau Head Depart FC.',
            ]);
        }

        Auth::login($user, $remember);
        $user->forceFill(['last_login_at' => now()])->save();

        RateLimiter::clear($this->throttleKey());

        return $user;
    }

    private function resolveUserByIdentifier(string $rawIdentifier): ?User
    {
        $normalizedCode = MemberCodeGenerator::normalize($rawIdentifier);
        $normalizedPhone = PhoneNormalizer::looksLikePhone($rawIdentifier)
            ? PhoneNormalizer::normalize($rawIdentifier)
            : null;

        return User::query()
            ->where(static function ($query) use ($normalizedCode, $normalizedPhone): void {
                if ($normalizedPhone !== null) {
                    $query->where('phone', $normalizedPhone);
                    if ($normalizedCode !== null) {
                        $query->orWhere('member_code', $normalizedCode);
                    }
                } elseif ($normalizedCode !== null) {
                    $query->where('member_code', $normalizedCode);
                }
            })
            ->first();
    }

    /**
     * @throws ValidationException
     */
    public function ensureIsNotRateLimited(): void
    {
        $limitedByAccount = RateLimiter::tooManyAttempts($this->throttleKey(), 5);
        $limitedByIp = RateLimiter::tooManyAttempts($this->ipThrottleKey(), 30);

        if (! $limitedByAccount && ! $limitedByIp) {
            return;
        }

        event(new Lockout($this));

        $seconds = max(
            $limitedByAccount ? RateLimiter::availableIn($this->throttleKey()) : 0,
            $limitedByIp ? RateLimiter::availableIn($this->ipThrottleKey()) : 0,
        );

        throw ValidationException::withMessages([
            'identifier' => "Terlalu banyak percobaan login. Coba lagi dalam {$seconds} detik.",
        ]);
    }

    public function throttleKey(): string
    {
        $raw = trim((string) $this->input('identifier'));
        $normalized = PhoneNormalizer::looksLikePhone($raw)
            ? (PhoneNormalizer::normalize($raw) ?? $raw)
            : Str::lower(MemberCodeGenerator::normalize($raw) ?? $raw);

        return Str::transliterate($normalized.'|'.$this->ip());
    }

    public function ipThrottleKey(): string
    {
        return 'login-ip:'.$this->ip();
    }
}
