<?php

declare(strict_types=1);

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

final class ArticleRequest extends FormRequest
{
    public function validationData(): array
    {
        return $this->json()->all();
    }

    public function rules(): array
    {
        $presence = $this->isMethod('PATCH') ? ['sometimes', 'required'] : ['required'];

        return [
            'title' => [...$presence, 'string', 'max:200'],
            'summary' => [...$presence, 'string', 'max:500'],
            'category_id' => ['bail', ...$presence, 'integer', 'min:1', Rule::exists('categories', 'id')],
            'content_html' => [...$presence, 'string', 'max:50000'],
        ];
    }

    public function messages(): array
    {
        return [
            'required' => 'Unesi vrijednost u ovo polje.',
            'string' => 'Unesi tekst.',
            'max' => 'Unesi najviše :max znakova.',
            'category_id' => 'Odaberi postojeću kategoriju.',
        ];
    }
}
