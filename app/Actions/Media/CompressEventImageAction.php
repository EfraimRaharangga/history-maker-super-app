<?php

declare(strict_types=1);

namespace App\Actions\Media;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

/**
 * Pure PHP GD server-side image compressor targeting strictly < 300KB for cPanel hosting.
 * Handles EXIF orientation correction and rejects unreadable/corrupt uploads.
 */
class CompressEventImageAction
{
    public const int MAX_BYTES = 300_000;

    public const int MAX_DIMENSION = 1600;

    public function execute(UploadedFile $file, string $familyCareId, string $prefix = 'event'): string
    {
        $directory = "events/{$familyCareId}";
        $filename = sprintf('%s_%s_%s.jpg', $prefix, now()->format('YmdHis'), Str::lower(Str::random(6)));
        $relativePath = "{$directory}/{$filename}";

        if (! function_exists('imagecreatefromstring') || ! function_exists('imagejpeg')) {
            return (string) $file->storeAs($directory, $filename, 'public');
        }

        $realPath = $file->getRealPath();
        $rawBytes = $realPath !== false ? @file_get_contents($realPath) : false;
        if ($rawBytes === false) {
            throw ValidationException::withMessages([
                'image' => 'Berkas gambar tidak dapat dibaca. Gunakan format JPG, PNG, atau WebP.',
            ]);
        }

        $source = @imagecreatefromstring($rawBytes);
        if ($source === false) {
            throw ValidationException::withMessages([
                'image' => 'Berkas gambar tidak valid atau rusak. Gunakan format JPG, PNG, atau WebP.',
            ]);
        }

        $source = $this->applyExifOrientation($source, (string) $realPath);

        $origWidth = imagesx($source);
        $origHeight = imagesy($source);
        $maxSide = max($origWidth, $origHeight);

        $scale = $maxSide > self::MAX_DIMENSION ? (self::MAX_DIMENSION / $maxSide) : 1.0;
        $targetWidth = max(1, (int) round($origWidth * $scale));
        $targetHeight = max(1, (int) round($origHeight * $scale));

        $canvas = imagecreatetruecolor($targetWidth, $targetHeight);
        $white = imagecolorallocate($canvas, 255, 255, 255);
        imagefill($canvas, 0, 0, $white);
        imagecopyresampled($canvas, $source, 0, 0, 0, 0, $targetWidth, $targetHeight, $origWidth, $origHeight);

        $encoded = null;
        foreach ([84, 76, 68, 58, 48, 38] as $quality) {
            ob_start();
            imagejpeg($canvas, null, $quality);
            $buffer = ob_get_clean();
            if ($buffer !== false) {
                $encoded = $buffer;
                if (strlen($buffer) <= self::MAX_BYTES) {
                    break;
                }
            }
        }

        imagedestroy($source);
        imagedestroy($canvas);

        if ($encoded === null) {
            throw ValidationException::withMessages([
                'image' => 'Gagal mengompres berkas gambar. Coba unggah foto lain.',
            ]);
        }

        Storage::disk('public')->put($relativePath, $encoded);

        return $relativePath;
    }

    /**
     * Rotate portrait smartphone JPEGs according to EXIF Orientation before GD strips headers.
     */
    private function applyExifOrientation(\GdImage $image, string $path): \GdImage
    {
        if (! function_exists('exif_read_data') || $path === '') {
            return $image;
        }

        $exif = @exif_read_data($path);
        $orientation = is_array($exif) ? (int) ($exif['Orientation'] ?? 1) : 1;

        $angle = match ($orientation) {
            3 => 180,
            6 => -90,
            8 => 90,
            default => 0,
        };

        if ($angle === 0) {
            return $image;
        }

        $rotated = @imagerotate($image, $angle, 0);
        if ($rotated instanceof \GdImage) {
            imagedestroy($image);

            return $rotated;
        }

        return $image;
    }

    public function deleteIfExists(?string $path): void
    {
        if (! empty($path) && Storage::disk('public')->exists($path)) {
            Storage::disk('public')->delete($path);
        }
    }
}
