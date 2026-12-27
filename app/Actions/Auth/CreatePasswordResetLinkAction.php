<?php

declare(strict_types=1);

namespace App\Actions\Auth;

use App\Models\AccountInvitation;
use App\Models\User;
use App\Support\PhoneNormalizer;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class CreatePasswordResetLinkAction
{
    /**
     * Issue a new one-time 1-hour password reset link (SHA-256 hashed in DB).
     * Leaves the target user's current password and active sessions untouched
     * until the reset is actually completed via the link.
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
        $expiresAt = now()->addHour();

        $invitation = DB::transaction(static function () use ($user, $actor, $rawToken, $expiresAt): AccountInvitation {
            AccountInvitation::query()
                ->where('user_id', $user->id)
                ->where('purpose', AccountInvitation::PURPOSE_PASSWORD_RESET)
                ->whereNull('used_at')
                ->delete();

            return AccountInvitation::query()->create([
                'user_id' => $user->id,
                'purpose' => AccountInvitation::PURPOSE_PASSWORD_RESET,
                'token_hash' => AccountInvitation::hashToken($rawToken),
                'expires_at' => $expiresAt,
                'used_at' => null,
                'created_by' => $actor->id,
            ]);
        });

        activity('security')
            ->causedBy($actor)
            ->performedOn($user)
            ->withProperties([
                'target_member_code' => $user->member_code,
                'actor_member_code' => $actor->member_code,
                'expires_at' => $invitation->expires_at->toIso8601String(),
            ])
            ->log("Membuat link reset kata sandi untuk {$user->name}");

        $resetUrl = route('password-reset.show', ['token' => $rawToken]);
        $contextName = $user->familyCare?->name ?? $user->wilayah?->name ?? 'History Maker';
        $roleLabel = $user->fcTierRole()->label();

        $greetingMessage = "Shalom {$user->name}! Berikut tautan untuk mengatur ulang kata sandi akun History Maker Anda (berlaku 1 jam, sekali pakai): {$resetUrl}";
        $whatsappUrl = PhoneNormalizer::toWhatsAppUrl($user->phone, $greetingMessage);

        return [
            'purpose' => AccountInvitation::PURPOSE_PASSWORD_RESET,
            'validity_label' => '1 jam',
            'user_id' => $user->id,
            'user_name' => $user->name,
            'member_code' => $user->member_code,
            'role_label' => $roleLabel,
            'context_name' => $contextName,
            'phone' => $user->phone,
            'activation_url' => $resetUrl,
            'whatsapp_url' => $whatsappUrl,
            'expires_at_formatted' => $invitation->expires_at->translatedFormat('d M Y, H:i').' WIB',
        ];
    }
}
