<?php

declare(strict_types=1);

namespace App\Actions\Media;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

/**
 * Pure PHP GD server-side avatar compressor targeting strictly < 80KB (320x320 square) for cPanel hosting.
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
