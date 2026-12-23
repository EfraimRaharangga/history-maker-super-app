<?php

declare(strict_types=1);

namespace App\Actions\Media;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

/**
 * Pure PHP GD server-side image compressor targeting strictly < 300KB for cPanel hosting.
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

        $rawBytes = @file_get_contents($file->getRealPath());
        if ($rawBytes === false) {
            return (string) $file->storeAs($directory, $filename, 'public');
        }

        $source = @imagecreatefromstring($rawBytes);
        if ($source === false) {
            return (string) $file->storeAs($directory, $filename, 'public');
        }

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

        if ($encoded !== null) {
            Storage::disk('public')->put($relativePath, $encoded);

            return $relativePath;
        }

        return (string) $file->storeAs($directory, $filename, 'public');
    }

    public function deleteIfExists(?string $path): void
    {
        if (! empty($path) && Storage::disk('public')->exists($path)) {
            Storage::disk('public')->delete($path);
        }
    }
}
