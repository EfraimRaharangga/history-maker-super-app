<?php

declare(strict_types=1);

namespace App\Http\Controllers\Feedback;

use App\Enums\AtmosphereFeeling;
use App\Enums\EventStatus;
use App\Enums\WordUnderstanding;
use App\Http\Controllers\Controller;
use App\Models\Event;
use App\Models\Feedback;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

/**
 * 100% Anonymous Public Feedback Portal (`/feedback`).
 * Never stores user_id, IP address, or user agent in the database.
 */
class GuestFeedbackController extends Controller
{
    private function findActiveEventByPin(string $pin): ?Event
    {
        $clean = preg_replace('/\D+/', '', trim($pin)) ?? '';
        if (strlen($clean) !== 4) {
            return null;
        }

        return Event::query()
            ->with(['familyCare', 'eventType'])
            ->where('feedback_pin', $clean)
            ->where('status', EventStatus::Published->value)
            ->where('pin_expires_at', '>', now())
            ->first();
    }

    public function index(Request $request): Response
    {
        $pinParam = trim((string) $request->query('pin', ''));
        $verifiedEvent = null;
        $pinError = null;

        if ($pinParam !== '') {
            $throttleKey = 'feedback-pin-get:'.$request->ip();
            if (RateLimiter::tooManyAttempts($throttleKey, 15)) {
                $seconds = RateLimiter::availableIn($throttleKey);
                $pinError = "Terlalu banyak percobaan PIN. Coba lagi dalam {$seconds} detik.";
            } else {
                RateLimiter::hit($throttleKey, 60);
                $verifiedEvent = $this->findActiveEventByPin($pinParam);
                if ($verifiedEvent === null) {
                    $pinError = 'PIN 4-digit tidak ditemukan atau sudah kedaluwarsa.';
                }
            }
        }

        return Inertia::render('Feedback/GuestPortal', [
            'initialPin' => $pinParam,
            'verifiedEvent' => $verifiedEvent !== null ? [
                'id' => $verifiedEvent->id,
                'title' => $verifiedEvent->title,
                'family_care_name' => $verifiedEvent->familyCare?->name ?? 'Rayon FC',
                'event_type_name' => $verifiedEvent->eventTypeName(),
                'event_date_formatted' => $verifiedEvent->scheduled_at->translatedFormat('d M Y · H:i').' WIB',
                'pin' => $verifiedEvent->feedback_pin,
            ] : null,
            'pinError' => $pinError,
            'wordOptions' => WordUnderstanding::options(),
            'atmosphereOptions' => AtmosphereFeeling::options(),
            'submitted' => (bool) $request->session()->get('feedback_submitted', false),
        ]);
    }

    public function verifyPin(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'pin' => ['required', 'digits:4'],
        ], [
            'pin.digits' => 'PIN harus terdiri dari tepat 4 angka.',
        ]);

        $event = $this->findActiveEventByPin((string) $validated['pin']);
        if ($event === null) {
            return redirect()
                ->route('feedback.index')
                ->withErrors(['pin' => 'PIN 4-digit tidak aktif atau sudah kedaluwarsa.']);
        }

        return redirect()->route('feedback.index', ['pin' => $event->feedback_pin]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'pin' => ['required', 'digits:4'],
            'word_understanding' => ['required', 'string', Rule::in(WordUnderstanding::values())],
            'word_explanation' => ['required', 'string', 'min:5', 'max:2000'],
            'atmosphere_feeling' => ['required', 'string', Rule::in(AtmosphereFeeling::values())],
            'atmosphere_explanation' => ['required', 'string', 'min:5', 'max:2000'],
            'suggestion_critique' => ['nullable', 'string', 'max:2000'],
            'needs_prayer_care' => ['nullable', 'boolean'],
            'prayer_request' => ['required_if:needs_prayer_care,true', 'nullable', 'string', 'min:5', 'max:2000'],
            'contact_name' => ['nullable', 'string', 'max:120'],
            'contact_info' => ['nullable', 'string', 'max:120'],
        ], [
            'word_understanding.required' => 'Pilih tingkat pemahamanmu tentang firman dan pengajaran.',
            'word_explanation.required' => 'Ceritakan alasan pilihan pemahaman firmanmu.',
            'word_explanation.min' => 'Penjelasan firman minimal 5 karakter.',
            'atmosphere_feeling.required' => 'Pilih apa yang kamu rasakan selama pertemuan.',
            'atmosphere_explanation.required' => 'Ceritakan alasan pilihan perasaanmu.',
            'atmosphere_explanation.min' => 'Penjelasan perasaan minimal 5 karakter.',
            'prayer_request.required_if' => 'Tuliskan pokok doa yang ingin didoakan.',
            'prayer_request.min' => 'Pokok doa minimal 5 karakter.',
        ]);

        $event = $this->findActiveEventByPin((string) $validated['pin']);
        if ($event === null) {
            return redirect()
                ->route('feedback.index')
                ->withErrors(['pin' => 'Sesi PIN sudah berakhir. Minta PIN baru dari Leader Rayon FC Anda.']);
        }

        $needsPrayer = $request->boolean('needs_prayer_care');
        $critique = isset($validated['suggestion_critique']) ? trim((string) $validated['suggestion_critique']) : '';

        Feedback::query()->create([
            'family_care_id' => $event->family_care_id,
            'event_id' => $event->id,
            'word_understanding' => WordUnderstanding::from((string) $validated['word_understanding']),
            'word_explanation' => trim((string) $validated['word_explanation']),
            'atmosphere_feeling' => AtmosphereFeeling::from((string) $validated['atmosphere_feeling']),
            'atmosphere_explanation' => trim((string) $validated['atmosphere_explanation']),
            'suggestion_critique' => $critique !== '' ? $critique : null,
            'needs_prayer_care' => $needsPrayer,
            'prayer_request' => $needsPrayer && ! empty($validated['prayer_request']) ? trim((string) $validated['prayer_request']) : null,
            'contact_name' => $needsPrayer && ! empty($validated['contact_name']) ? trim((string) $validated['contact_name']) : null,
            'contact_info' => $needsPrayer && ! empty($validated['contact_info']) ? trim((string) $validated['contact_info']) : null,
            'is_reviewed' => false,
        ]);

        Cache::forget("fc:{$event->family_care_id}:unreviewed_feedback_count");

        return redirect()
            ->route('feedback.index')
            ->with('feedback_submitted', true);
    }
}
