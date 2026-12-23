<?php

declare(strict_types=1);

namespace App\Enums;

enum MembershipChangeReason: string
{
    case Joined = 'joined';
    case Promoted = 'promoted';
    case Transferred = 'transferred';
    case LeaderAssigned = 'leader_assigned';
    case LeaderRevoked = 'leader_revoked';
}
