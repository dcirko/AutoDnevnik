<?php

declare(strict_types=1);

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

final class PublicArticleIndexRequest extends FormRequest
{
    public function validationData(): array
    {
        return $this->query();
    }

    public function rules(): array
    {
        return [
            'q' => ['nullable', 'string', 'max:200'],
            'category_id' => ['sometimes', 'required', 'integer', 'min:1'],
            'page' => ['sometimes', 'required', 'integer', 'between:1,2147483647'],
        ];
    }

    public function messages(): array
    {
        return [
            'q.string' => 'Unesi tekst za pretragu.',
            'q.max' => 'Pretraga može sadržavati najviše 200 znakova.',
            'category_id' => 'Odaberi valjanu kategoriju.',
            'page' => 'Unesi valjan broj stranice.',
        ];
    }
}
