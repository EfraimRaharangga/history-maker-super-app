<?php

declare(strict_types=1);

namespace App\Http\Controllers\Head;

use App\Actions\Media\CompressBannerImageAction;
use App\Http\Controllers\Controller;
use App\Models\HomeBanner;
use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class BannerManagementController extends Controller
{
    public function index(): Response
    {
        $banners = HomeBanner::query()
            ->orderBy('sort_order')
            ->orderByDesc('created_at')
            ->get()
            ->map(static function (HomeBanner $banner): array {
                $starts = $banner->starts_at?->translatedFormat('d M Y H:i').' WIB';
                $ends = $banner->ends_at?->translatedFormat('d M Y H:i').' WIB';

                if ($banner->starts_at !== null && $banner->ends_at !== null) {
                    $scheduleLabel = "{$starts} - {$ends}";
                } elseif ($banner->starts_at !== null) {
                    $scheduleLabel = "Mulai {$starts}";
                } elseif ($banner->ends_at !== null) {
                    $scheduleLabel = "Sampai {$ends}";
                } else {
                    $scheduleLabel = 'Selalu tayang';
                }

                return [
                    'id' => $banner->id,
                    'title' => $banner->title,
                    'image_url' => $banner->imageUrl(),
                    'link_url' => $banner->link_url,
                    'sort_order' => $banner->sort_order,
                    'is_active' => $banner->is_active,
                    'starts_at' => $banner->starts_at?->toIso8601String(),
                    'ends_at' => $banner->ends_at?->toIso8601String(),
                    'starts_at_input' => $banner->starts_at?->format('Y-m-d\TH:i') ?? '',
                    'ends_at_input' => $banner->ends_at?->format('Y-m-d\TH:i') ?? '',
                    'schedule_label' => $scheduleLabel,
                    'is_currently_visible' => $banner->isCurrentlyVisible(),
                ];
            })
            ->values()
            ->all();

        return Inertia::render('Head/Banners', [
            'banners' => $banners,
            'maxActiveBanners' => 4,
        ]);
    }

    public function store(Request $request, CompressBannerImageAction $compressor): RedirectResponse
    {
        $validated = $this->validateBanner($request, isCreate: true);

        $imagePath = $compressor->execute($request->file('image'));

        HomeBanner::query()->create([
            'title' => ! empty($validated['title']) ? trim((string) $validated['title']) : null,
            'image_path' => $imagePath,
            'link_url' => ! empty($validated['link_url']) ? trim((string) $validated['link_url']) : null,
            'sort_order' => (int) ($validated['sort_order'] ?? 0),
            'is_active' => (bool) ($validated['is_active'] ?? true),
            'starts_at' => ! empty($validated['starts_at']) ? Carbon::parse((string) $validated['starts_at']) : null,
            'ends_at' => ! empty($validated['ends_at']) ? Carbon::parse((string) $validated['ends_at']) : null,
            'created_by' => $request->user()?->id,
        ]);

        return back()->with('status', 'Banner berhasil ditambahkan.');
    }

    public function update(
        Request $request,
        HomeBanner $banner,
        CompressBannerImageAction $compressor
    ): RedirectResponse {
        $validated = $this->validateBanner($request, isCreate: false);

        $imagePath = $banner->image_path;
        if ($request->hasFile('image')) {
            $newPath = $compressor->execute($request->file('image'));
            if ($banner->image_path !== '' && Storage::disk('public')->exists($banner->image_path)) {
                Storage::disk('public')->delete($banner->image_path);
            }
            $imagePath = $newPath;
        }

        $banner->update([
            'title' => array_key_exists('title', $validated) && ! empty($validated['title'])
                ? trim((string) $validated['title'])
                : null,
            'image_path' => $imagePath,
            'link_url' => array_key_exists('link_url', $validated) && ! empty($validated['link_url'])
                ? trim((string) $validated['link_url'])
                : null,
            'sort_order' => (int) ($validated['sort_order'] ?? $banner->sort_order),
            'is_active' => (bool) ($validated['is_active'] ?? $banner->is_active),
            'starts_at' => ! empty($validated['starts_at']) ? Carbon::parse((string) $validated['starts_at']) : null,
            'ends_at' => ! empty($validated['ends_at']) ? Carbon::parse((string) $validated['ends_at']) : null,
        ]);

        return back()->with('status', 'Banner berhasil diperbarui.');
    }

    public function destroy(HomeBanner $banner): RedirectResponse
    {
        if ($banner->image_path !== '' && Storage::disk('public')->exists($banner->image_path)) {
            Storage::disk('public')->delete($banner->image_path);
        }

        $banner->delete();

        return back()->with('status', 'Banner berhasil dihapus.');
    }

    /**
     * @return array<string, mixed>
     */
    private function validateBanner(Request $request, bool $isCreate): array
    {
        return $request->validate([
            'title' => ['nullable', 'string', 'max:120'],
            'image' => [
                $isCreate ? 'required' : 'nullable',
                'image',
                'mimes:jpg,jpeg,png,webp',
                'max:8192',
            ],
            'link_url' => [
                'nullable',
                'string',
                'max:500',
                static function (string $attribute, mixed $value, \Closure $fail): void {
                    if ($value === null || trim((string) $value) === '') {
                        return;
                    }
                    $trimmed = trim((string) $value);
                    $isSafeRelative = str_starts_with($trimmed, '/') && ! str_starts_with($trimmed, '//');
                    $isSafeHttp = filter_var($trimmed, FILTER_VALIDATE_URL) !== false
                        && (str_starts_with($trimmed, 'http://') || str_starts_with($trimmed, 'https://'));

                    if (! $isSafeRelative && ! $isSafeHttp) {
                        $fail('Tautan harus berupa path internal (/...) atau URL HTTP/HTTPS yang valid.');
                    }
                },
            ],
            'sort_order' => ['nullable', 'integer', 'min:0', 'max:999'],
            'is_active' => ['nullable', 'boolean'],
            'starts_at' => ['nullable', 'date'],
            'ends_at' => ['nullable', 'date', 'after_or_equal:starts_at'],
        ], [
            'image.required' => 'Unggah gambar banner terlebih dahulu.',
            'image.image' => 'Berkas harus berupa gambar (JPG, PNG, atau WebP).',
            'image.mimes' => 'Format gambar yang didukung: JPG, PNG, atau WebP.',
            'image.max' => 'Ukuran gambar maksimal 8MB sebelum dikompres otomatis.',
            'ends_at.after_or_equal' => 'Jadwal selesai tayang tidak boleh sebelum waktu mulai.',
        ]);
    }
}
