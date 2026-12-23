<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\MembershipChangeReason;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class FamilyCareMembershipHistory extends Model
{
    use HasUuids;

    public const null UPDATED_AT = null;

    protected $fillable = [
        'user_id',
        'wilayah_id',
        'family_care_id',
        'from_role',
        'to_role',
        'reason',
        'effective_date',
        'changed_by',
    ];

    protected function casts(): array
    {
        return [
            'reason' => MembershipChangeReason::class,
            'effective_date' => 'date',
            'created_at' => 'datetime',
        ];
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    /**
     * @return BelongsTo<Wilayah, $this>
     */
    public function wilayah(): BelongsTo
    {
        return $this->belongsTo(Wilayah::class, 'wilayah_id');
    }

    /**
     * @return BelongsTo<FamilyCare, $this>
     */
    public function familyCare(): BelongsTo
    {
        return $this->belongsTo(FamilyCare::class, 'family_care_id');
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function changedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'changed_by');
    }
}
