<?php

declare(strict_types=1);

namespace App\Http\Requests;

use App\Models\Vehicle;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

final class VehicleRequest extends FormRequest
{
    private const COUNTRIES = 'AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW';

    private const VIN_PATTERN = '/\A[A-HJ-NPR-Z0-9]{17}\z/';
    private const VIN_MESSAGE = 'VIN mora imati 17 znamenki ili slova, bez I, O i Q.';
    public const VIN_TAKEN = 'Vozilo s tim VIN-om već je u tvojoj evidenciji.';

    public function validationData(): array
    {
        return $this->json()->all();
    }

    protected function prepareForValidation(): void
    {
        $vin = $this->json('vin');
        if (is_string($vin)) {
            $this->json()->set('vin', strtoupper($vin));
        }
    }

    public function rules(): array
    {
        $required = $this->isMethod('PATCH') ? ['sometimes', 'required'] : ['required'];
        $today = now('Europe/Zagreb');
        $uniqueVin = Rule::unique('vehicles')->where('owner_id', $this->user()->id);
        $vehicle = $this->route('vehicle');
        if ($vehicle instanceof Vehicle) {
            $uniqueVin->ignore($vehicle);
        }

        return [
            'name' => [...$required, 'string', 'max:100'],
            'make' => [...$required, 'string', 'max:80'],
            'model' => [...$required, 'string', 'max:100'],
            'production_year' => [...$required, 'integer:strict', 'between:1886,' . min(2100, $today->year)],
            'model_year' => ['nullable', 'integer:strict', 'between:1886,' . min(2100, $today->year + 1)],
            'first_registration_date' => ['bail', 'nullable', 'date_format:Y-m-d', 'after_or_equal:1000-01-01', 'before_or_equal:' . $today->toDateString()],
            'generation' => ['nullable', 'string', 'max:80'],
            'production_country' => ['nullable', 'string', Rule::in(explode(' ', self::COUNTRIES))],
            'body_type' => ['nullable', Rule::in([
                'sedan', 'hatchback', 'liftback', 'wagon', 'suv', 'coupe', 'convertible', 'mpv', 'pickup', 'van', 'other',
            ])],
            'body_type_other' => ['nullable', 'string', 'max:80'],
            'engine_code' => ['nullable', 'string', 'max:80'],
            'power_kw' => ['bail', 'nullable', 'numeric:strict', 'decimal:0,2', 'between:0.01,9999.99'],
            'displacement_cc' => ['nullable', 'integer:strict', 'between:1,4294967295'],
            'emission_standard' => ['nullable', Rule::in([
                'none', 'euro1', 'euro2', 'euro3', 'euro4', 'euro5', 'euro6', 'euro6b',
                'euro6c', 'euro6d_temp', 'euro6d', 'euro6e', 'euro7', 'other',
            ])],
            'emission_standard_other' => ['nullable', 'string', 'max:80'],
            'transmission' => ['nullable', Rule::in([
                'manual', 'automatic', 'automated_manual', 'dct', 'cvt', 'single_speed', 'other',
            ])],
            'transmission_other' => ['nullable', 'string', 'max:80'],
            'gear_count' => ['nullable', 'integer:strict', 'between:1,255'],
            'drive_type' => ['nullable', Rule::in(['fwd', 'rwd', 'awd', '4wd'])],
            'energy_type' => [...$required, Rule::in(Vehicle::ENERGY_TYPES)],
            'initial_odometer_km' => [...$required, 'integer', 'between:0,4294967295'],
            'vin' => ['bail', 'nullable', 'string', 'regex:' . self::VIN_PATTERN, $uniqueVin],
            'license_plate' => ['nullable', 'string', 'max:20'],
        ];
    }

    public function messages(): array
    {
        return [
            'required' => 'Unesi vrijednost u ovo polje.',
            'string' => 'Unesi tekst.',
            'max' => 'Unesi najviše :max znakova.',
            'in' => 'Odaberi vrijednost iz popisa.',
            'production_year.integer' => 'Unesi godinu proizvodnje kao cijeli broj.',
            'production_year.between' => 'Godina proizvodnje mora biti između :min i :max.',
            'first_registration_date.*' => 'Unesi valjan datum prve registracije do danas.',
            'power_kw.*' => 'Unesi snagu od 0,01 do 9999,99 kW s najviše dvije decimale.',
            'displacement_cc.*' => 'Unesi obujam kao pozitivan cijeli broj u cm³.',
            'gear_count.*' => 'Unesi broj brzina od 1 do 255.',
            'model_year.integer' => 'Unesi modelnu godinu kao cijeli broj.',
            'model_year.between' => 'Modelna godina mora biti između :min i :max.',
            'energy_type.in' => 'Odaberi benzin, dizel ili električni pogon.',
            'initial_odometer_km.integer' => 'Unesi kilometražu kao cijeli broj.',
            'initial_odometer_km.between' => 'Kilometraža mora biti između :min i :max km.',
            'vin.regex' => self::VIN_MESSAGE,
            'vin.unique' => self::VIN_TAKEN,
        ];
    }
}
