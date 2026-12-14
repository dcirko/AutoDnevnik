<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\Vehicle;
use Illuminate\Database\Query\Builder;
use Illuminate\Support\Facades\DB;

final class Reminders
{
    public function forDashboard(Vehicle $vehicle, int $km): array
    {
        $today = today('Europe/Zagreb');
        $soon = $today->copy()->addDays(30)->toDateString();
        $items = [];
        foreach (DB::table('reminders')->where('vehicle_id', $vehicle->id)->orderBy('due_on')->orderBy('id')->get() as $row) {
            $byDate = $row->due_on !== null && $row->due_on <= $today->toDateString();
            $byDistance = $row->due_odometer_km !== null && $row->due_odometer_km <= $km;
            $status = match (true) {
                $row->completed_at !== null => 'completed',
                $byDate || $byDistance => 'due',
                $row->due_on !== null && $row->due_on <= $soon,
                $row->due_odometer_km !== null && $row->due_odometer_km <= $km + 1000 => 'soon',
                default => 'open',
            };
            $items[] = [
                'id' => $row->id, 'title' => $row->title, 'note' => $row->note,
                'due_on' => $row->due_on, 'due_odometer_km' => $row->due_odometer_km,
                'completed' => $row->completed_at !== null, 'status' => $status,
                'date_reached' => $byDate, 'distance_reached' => $byDistance,
            ];
        }

        $priority = ['due' => 0, 'soon' => 1, 'open' => 2, 'completed' => 3];
        usort($items, fn ($a, $b) => $priority[$a['status']] <=> $priority[$b['status']]);

        return $items;
    }

    public function create(Vehicle $vehicle, array $input): int
    {
        return DB::table('reminders')->insertGetId(['vehicle_id' => $vehicle->id] + $this->attributes($input));
    }

    public function replace(Vehicle $vehicle, string $id, array $input): void
    {
        DB::transaction(function () use ($vehicle, $id, $input): void {
            $query = $this->item($vehicle, $id);
            $row = $query->lockForUpdate()->first();
            abort_if($row === null, 404);
            $query->update($this->attributes($input, $row->completed_at));
        });
    }

    public function delete(Vehicle $vehicle, string $id): void
    {
        abort_if($this->item($vehicle, $id)->delete() === 0, 404);
    }

    private function item(Vehicle $vehicle, string $id): Builder
    {
        abort_if(filter_var($id, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]) === false, 404);

        return DB::table('reminders')->where('vehicle_id', $vehicle->id)->where('id', (int) $id);
    }

    private function attributes(array $input, ?string $completedAt = null): array
    {
        return [
            'title' => $input['title'], 'due_on' => $input['due_on'] ?? null,
            'due_odometer_km' => $input['due_odometer_km'] ?? null, 'note' => $input['note'] ?? null,
            'completed_at' => $input['completed'] ? ($completedAt ?? now()) : null,
        ];
    }
}
