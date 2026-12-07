<?php

declare(strict_types=1);

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

final class ArticleImageRequest extends FormRequest
{
    public function validationData(): array
    {
        return array_replace($this->request->all(), $this->allFiles());
    }

    public function rules(): array
    {
        return [
            'image' => [
                'bail', 'required', 'file', 'max:2048', 'mimetypes:image/jpeg,image/png,image/webp',
                'dimensions:max_width=4096,max_height=4096',
            ],
            'alt_text' => ['required', 'string', 'max:200'],
        ];
    }

    public function messages(): array
    {
        return [
            'image.required' => 'Odaberi sliku.',
            'image.uploaded' => 'Slika se nije prenijela. Najveća dopuštena veličina je 2 MiB.',
            'image.file' => 'Odaberi valjanu datoteku slike.',
            'image.max' => 'Slika može imati najviše 2 MiB.',
            'image.mimetypes' => 'Odaberi JPEG, PNG ili WebP sliku.',
            'image.dimensions' => 'Slika mora biti čitljiva i imati najviše 4096 × 4096 piksela.',
            'alt_text.required' => 'Opiši sadržaj slike.',
            'alt_text.string' => 'Unesi tekstualni opis slike.',
            'alt_text.max' => 'Opis slike može imati najviše 200 znakova.',
        ];
    }
}
