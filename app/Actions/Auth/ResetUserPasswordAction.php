<?php

declare(strict_types=1);

namespace App\Actions\Auth;

use App\Models\User;
use Illuminate\Support\Facades\Hash;

class ResetUserPasswordAction
{
    public function execute(User $target, string $newPassword, User $actor): void
    {
        $target->forceFill([
            'password' => Hash::make($newPassword),
            'is_whitelisted' => true,
        ])->save();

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
