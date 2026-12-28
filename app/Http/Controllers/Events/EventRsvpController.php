<?php

declare(strict_types=1);

namespace App\Http\Controllers\Events;

use App\Enums\EventRsvpResponse;
use App\Enums\EventStatus;
use App\Http\Controllers\Controller;
use App\Models\Event;
use App\Models\EventRsvp;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class EventRsvpController extends Controller
{
    private function ensureCanRsvp(Request $request, Event $event): User
    {
        $user = $request->user();
        abort_unless(
            $user !== null
                && $user->is_active
                && $user->family_care_id !== null
                && $user->family_care_id === $event->family_care_id,
            403,
            'Hanya anggota aktif Rayon FC acara ini yang dapat mengisi RSVP.'
        );

        abort_unless(
            $event->status === EventStatus::Published,
            403,
            'RSVP hanya tersedia saat acara berstatus Published.'
        );

        return $user;
    }

    public function update(Request $request, Event $event): RedirectResponse
    {
        $user = $this->ensureCanRsvp($request, $event);

        $validated = $request->validate([
            'response' => ['required', 'string', Rule::in([
                EventRsvpResponse::Going->value,
                EventRsvpResponse::Declined->value,
            ])],
            'decline_reason' => [
                Rule::requiredIf(static fn (): bool => $request->input('response') === EventRsvpResponse::Declined->value),
                'nullable',
                'string',
                'min:3',
                'max:300',
            ],
        ], [
            'decline_reason.required' => 'Mohon tuliskan alasan berhalangan terlebih dahulu.',
            'decline_reason.min' => 'Alasan berhalangan minimal 3 karakter.',
            'decline_reason.max' => 'Alasan berhalangan maksimal 300 karakter.',
        ]);

        $response = EventRsvpResponse::from((string) $validated['response']);
        $declineReason = $response === EventRsvpResponse::Declined
            ? trim((string) $validated['decline_reason'])
            : null;

        EventRsvp::query()->updateOrCreate(
            [
                'event_id' => $event->id,
                'user_id' => $user->id,
            ],
            [
                'response' => $response,
                'decline_reason' => $declineReason,
                'responded_at' => now(),
            ]
        );

        $label = $response === EventRsvpResponse::Going ? 'Saya Hadir' : 'Berhalangan';

        return back()->with('status', "Konfirmasi kehadiran Anda disimpan: {$label}.");
    }

    public function destroy(Request $request, Event $event): RedirectResponse
    {
        $user = $this->ensureCanRsvp($request, $event);

        EventRsvp::query()
            ->where('event_id', $event->id)
            ->where('user_id', $user->id)
            ->delete();

        return back()->with('status', 'Konfirmasi kehadiran dihapus.');
    }
}
