<?php

declare(strict_types=1);

namespace App\Actions\Auth;

use App\Models\AccountInvitation;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class ResetUserPasswordAction
{
    public function execute(User $target, string $newPassword, User $actor): void
    {
        $target->forceFill([
            'password' => Hash::make($newPassword),
            'remember_token' => Str::random(60),
            'is_whitelisted' => $target->is_active ? true : $target->is_whitelisted,
        ])->save();

        AccountInvitation::query()
            ->where('user_id', $target->id)
            ->whereNull('used_at')
            ->delete();

        if (config('session.driver') === 'database') {
            DB::table((string) config('session.table', 'sessions'))
                ->where('user_id', $target->id)
                ->delete();
        }

        activity('security')
            ->causedBy($actor)
            ->performedOn($target)
            ->withProperties([
                'target_member_code' => $target->member_code,
                'actor_member_code' => $actor->member_code,
            ])
            ->log("Reset kata sandi untuk {$target->name}");
    }
}
