<?php

declare(strict_types=1);

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

final class VehiclePhotoRequest extends FormRequest
{
    public function rules(): array
    {
        return ['file' => [
            'bail', 'required', 'file', 'max:2048', 'mimetypes:image/jpeg,image/png,image/webp',
            'dimensions:min_width=1,min_height=1,max_width=1600,max_height=1600',
        ]];
    }

    public function messages(): array
    {
        return ['file.*' => 'Odaberi JPG, PNG ili WebP fotografiju do 2 MB i najviše 1600 px po stranici.'];
    }
}
