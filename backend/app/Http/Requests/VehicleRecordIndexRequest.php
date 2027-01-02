<?php

declare(strict_types=1);

namespace App\Http\Requests;

use App\Models\VehicleRecordKind;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

final class VehicleRecordIndexRequest extends FormRequest
{
    public function validationData(): array
    {
        return $this->query();
    }

    public function rules(): array
    {
        $kind = $this->route('kind');
        $grades = VehicleRecordKind::FUEL_GRADES[$this->route('vehicle')->energy_type];

        return [
            'page' => ['sometimes', 'required', 'integer', 'between:1,2147483647'],
            'q' => ['nullable', 'string', 'max:200'],
            'from' => ['sometimes', 'required', 'date_format:Y-m-d', 'after_or_equal:1000-01-01'],
            'to' => ['sometimes', 'required', 'date_format:Y-m-d', 'after_or_equal:1000-01-01',
                ...($this->query->has('from') ? ['after_or_equal:from'] : [])],
            'sort' => ['sometimes', 'required', 'string', 'in:newest,oldest,amount_asc,amount_desc'],
            'category' => $kind === VehicleRecordKind::Expenses
                ? ['sometimes', 'required', 'string', Rule::in(VehicleRecordKind::EXPENSE_CATEGORIES)]
                : ['missing'],
            'fuel_grade' => $kind === VehicleRecordKind::Energy && $grades !== []
                ? ['sometimes', 'required', 'string', Rule::in($grades)]
                : ['missing'],
        ];
    }

    public function messages(): array
    {
        return [
            'page' => 'Unesi valjan broj stranice.',
            'q' => 'Unesi pojam za pretragu do 200 znakova.',
            'from' => 'Provjeri početni datum.',
            'to' => 'Provjeri završni datum i redoslijed datuma.',
            'sort' => 'Odaberi valjan redoslijed.',
            'category' => 'Odaberi valjanu kategoriju dodatnog troška.',
            'fuel_grade' => 'Odaberi vrstu goriva koja odgovara pogonu vozila.',
        ];
    }
}
