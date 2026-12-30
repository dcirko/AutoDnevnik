<?php

declare(strict_types=1);

namespace App\Http\Requests;

use Closure;
use finfo;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\UploadedFile;

final class RecordAttachmentRequest extends FormRequest
{
    public function rules(): array
    {
        return ['file' => [
            'bail', 'required', 'file', 'max:2048', 'extensions:pdf,jpg,jpeg,png',
            function (string $attribute, UploadedFile $file, Closure $fail): void {
                $expected = match (strtolower($file->getClientOriginalExtension())) {
                    'pdf' => 'application/pdf',
                    'png' => 'image/png',
                    'jpg', 'jpeg' => 'image/jpeg',
                };
                if (mb_strlen($file->getClientOriginalName()) > 255 || (new finfo(FILEINFO_MIME_TYPE))->file($file->path()) !== $expected) {
                    $fail('Provjeri naziv i sadržaj datoteke. Dopušteni su PDF, JPG i PNG.');
                }
            },
        ]];
    }

    public function messages(): array
    {
        return ['file.*' => 'Odaberi PDF, JPG ili PNG datoteku veličine do 2 MB.'];
    }
}
