<?php

declare(strict_types=1);

namespace App\Http\Controllers\Events;

use App\Http\Controllers\Controller;
use App\Models\EventType;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class EventTypeController extends Controller
{
    public function store(Request $request): RedirectResponse
    {
        $actor = $request->user();
        abort_unless($actor !== null && $actor->canManageOwnRayon(), 403);

        $validated = $request->validate([
            'name' => [
                'required',
                'string',
                'max:80',
                Rule::unique('event_types', 'name')->where('family_care_id', $actor->family_care_id),
            ],
        ], [
            'name.unique' => 'Jenis acara dengan nama ini sudah ada di rayon Anda.',
        ]);

        EventType::query()->create([
            'family_care_id' => $actor->family_care_id,
            'name' => trim((string) $validated['name']),
            'is_active' => true,
        ]);

        return redirect()->back()->with('status', 'Jenis acara baru berhasil ditambahkan.');
    }

    public function update(Request $request, EventType $eventType): RedirectResponse
    {
        $actor = $request->user();
        abort_unless(
            $actor !== null && $actor->canManageOwnRayon() && $eventType->family_care_id === $actor->family_care_id,
            403
        );

        $validated = $request->validate([
            'name' => [
                'required',
                'string',
                'max:80',
                Rule::unique('event_types', 'name')
                    ->where('family_care_id', $actor->family_care_id)
                    ->ignore($eventType->id),
            ],
            'is_active' => ['required', 'boolean'],
        ], [
            'name.unique' => 'Jenis acara dengan nama ini sudah ada di rayon Anda.',
        ]);

        $eventType->update([
            'name' => trim((string) $validated['name']),
            'is_active' => (bool) $validated['is_active'],
        ]);

        return redirect()->back()->with('status', 'Jenis acara berhasil diperbarui.');
    }

    public function destroy(Request $request, EventType $eventType): RedirectResponse
    {
        $actor = $request->user();
        abort_unless(
            $actor !== null && $actor->canManageOwnRayon() && $eventType->family_care_id === $actor->family_care_id,
            403
        );

        if ($eventType->events()->exists()) {
            $eventType->update(['is_active' => false]);

            return redirect()->back()->with('status', 'Jenis acara dinonaktifkan karena sudah digunakan pada acara.');
        }

        $eventType->delete();

        return redirect()->back()->with('status', 'Jenis acara berhasil dihapus.');
    }
}
