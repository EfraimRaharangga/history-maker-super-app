<?php

declare(strict_types=1);

namespace App\Actions\Auth;

use App\Models\AccountInvitation;
use App\Models\User;
use App\Support\PhoneNormalizer;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class CreateAccountInvitationAction
{
    /**
     * Issue a new one-time 24-hour activation link (storing only its SHA-256 hash)
     * and invalidate all previous unused invitations for this user.
     *
     * @return array{
     *     purpose: string,
     *     validity_label: string,
     *     user_id: string,
     *     user_name: string,
     *     member_code: string,
     *     role_label: string,
     *     context_name: string,
     *     phone: string|null,
     *     activation_url: string,
     *     whatsapp_url: string|null,
     *     expires_at_formatted: string,
     * }
     */
    public function execute(User $user, User $actor): array
    {
        $user->loadMissing(['roles', 'wilayah', 'familyCare']);

        $rawToken = Str::random(48);
        $expiresAt = now()->addDay();

        $invitation = DB::transaction(static function () use ($user, $actor, $rawToken, $expiresAt): AccountInvitation {
            AccountInvitation::query()
                ->where('user_id', $user->id)
                ->where('purpose', AccountInvitation::PURPOSE_ACTIVATION)
                ->whereNull('used_at')
                ->delete();

            return AccountInvitation::query()->create([
                'user_id' => $user->id,
                'purpose' => AccountInvitation::PURPOSE_ACTIVATION,
                'token_hash' => AccountInvitation::hashToken($rawToken),
                'expires_at' => $expiresAt,
                'used_at' => null,
                'created_by' => $actor->id,
            ]);
        });

        activity('member_activation')
            ->causedBy($actor)
            ->performedOn($user)
            ->withProperties([
                'member_code' => $user->member_code,
                'expires_at' => $invitation->expires_at->toIso8601String(),
            ])
            ->log("Membuat link aktivasi akun untuk {$user->name}");

        $activationUrl = route('activation.show', ['token' => $rawToken]);
        $contextName = $user->familyCare?->name ?? $user->wilayah?->name ?? 'History Maker';
        $roleLabel = $user->fcTierRole()->label();

        $greetingMessage = "Shalom {$user->name}! Akun History Maker Anda ({$contextName}) telah dibuat. Silakan aktifkan akun dan buat kata sandi melalui tautan berikut (berlaku 24 jam): {$activationUrl}";
        $whatsappUrl = PhoneNormalizer::toWhatsAppUrl($user->phone, $greetingMessage);

        return [
            'purpose' => AccountInvitation::PURPOSE_ACTIVATION,
            'validity_label' => '24 jam',
            'user_id' => $user->id,
            'user_name' => $user->name,
            'member_code' => $user->member_code,
            'role_label' => $roleLabel,
            'context_name' => $contextName,
            'phone' => $user->phone,
            'activation_url' => $activationUrl,
            'whatsapp_url' => $whatsappUrl,
            'expires_at_formatted' => $invitation->expires_at->translatedFormat('d M Y, H:i').' WIB',
        ];
    }
}
