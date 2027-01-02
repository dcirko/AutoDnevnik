<?php

declare(strict_types=1);

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

final class ArticleIndexRequest extends FormRequest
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
            ...($this->is('api/v1/cms/articles') ? [
                'status' => ['sometimes', 'required', 'string', 'in:draft,published'],
            ] : []),
            'sort' => ['sometimes', 'required', 'string', 'in:newest,oldest,title_asc,title_desc'],
            'page' => ['sometimes', 'required', 'integer', 'between:1,2147483647'],
        ];
    }

    public function messages(): array
    {
        return [
            'q.string' => 'Unesi tekst za pretragu.',
            'q.max' => 'Pretraga može sadržavati najviše 200 znakova.',
            'category_id' => 'Odaberi valjanu kategoriju.',
            'status' => 'Odaberi valjan status vijesti.',
            'sort' => 'Odaberi valjan redoslijed.',
            'page' => 'Unesi valjan broj stranice.',
        ];
    }
}
