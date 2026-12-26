<?php

declare(strict_types=1);

namespace App\Actions\Media;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

/**
 * Pure PHP GD server-side avatar compressor targeting strictly < 80KB (320x320 square) for cPanel hosting.
 * Handles EXIF orientation correction and rejects unreadable/corrupt uploads.
 */
class CompressProfileAvatarAction
{
    public const int MAX_BYTES = 80_000;

    public const int TARGET_SIZE = 320;

    public function execute(UploadedFile $file, string $userId): string
    {
        $directory = "avatars/{$userId}";
        $filename = sprintf('avatar_%s_%s.jpg', now()->format('YmdHis'), Str::lower(Str::random(6)));
        $relativePath = "{$directory}/{$filename}";

        if (! function_exists('imagecreatefromstring') || ! function_exists('imagejpeg')) {
            return (string) $file->storeAs($directory, $filename, 'public');
        }

        $realPath = $file->getRealPath();
        $rawBytes = $realPath !== false ? @file_get_contents($realPath) : false;
        if ($rawBytes === false) {
            throw ValidationException::withMessages([
                'avatar' => 'Berkas foto tidak dapat dibaca. Gunakan format JPG, PNG, atau WebP.',
            ]);
        }

        $source = @imagecreatefromstring($rawBytes);
        if ($source === false) {
            throw ValidationException::withMessages([
                'avatar' => 'Berkas foto tidak valid atau rusak. Gunakan format JPG, PNG, atau WebP.',
            ]);
        }

        $source = $this->applyExifOrientation($source, (string) $realPath);

        $origWidth = imagesx($source);
        $origHeight = imagesy($source);
        $side = max(1, min($origWidth, $origHeight));
        $srcX = (int) floor(($origWidth - $side) / 2);
        $srcY = (int) floor(($origHeight - $side) / 2);

        $canvas = imagecreatetruecolor(self::TARGET_SIZE, self::TARGET_SIZE);
        $white = imagecolorallocate($canvas, 255, 255, 255);
        imagefill($canvas, 0, 0, $white);
        imagecopyresampled(
            $canvas,
            $source,
            0,
            0,
            $srcX,
            $srcY,
            self::TARGET_SIZE,
            self::TARGET_SIZE,
            $side,
            $side
        );

        $encoded = null;
        foreach ([82, 74, 66, 56, 46, 36] as $quality) {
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
                'avatar' => 'Gagal mengompres foto profil. Coba unggah foto lain.',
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
