<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\Vehicle;
use App\Models\VehicleRecordKind;
use Illuminate\Database\Query\Builder;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use stdClass;

final class RecordAttachments
{
    public function listing(Vehicle $vehicle, string $kind, string $record): array
    {
        return $this->query($vehicle, $kind, $record)->orderBy('id')->get(['id', 'name'])->all();
    }

    public function add(Vehicle $vehicle, string $kind, string $record, UploadedFile $file): array
    {
        return DB::transaction(function () use ($vehicle, $kind, $record, $file): array {
            $query = $this->query($vehicle, $kind, $record, true);
            $name = preg_replace('~[[:cntrl:]\\\\/]~u', '_', $file->getClientOriginalName());
            $id = $query->insertGetId([$kind . '_id' => $record, 'name' => $name, 'content' => $file->get()]);

            return ['id' => $id, 'name' => $name];
        });
    }

    public function download(Vehicle $vehicle, string $kind, string $record, string $attachment): stdClass
    {
        $file = $this->query($vehicle, $kind, $record)->find($attachment);
        abort_if($file === null, 404);

        return $file;
    }

    public function delete(Vehicle $vehicle, string $kind, string $record, string $attachment): void
    {
        abort_if($this->query($vehicle, $kind, $record)->where('id', $attachment)->delete() === 0, 404);
    }

    private function query(Vehicle $vehicle, string $kind, string $record, bool $lock = false): Builder
    {
        $table = $kind === 'reminders' ? 'reminders' : VehicleRecordKind::from($kind)->table();
        $parent = DB::table($table)->where('vehicle_id', $vehicle->id)->where('id', $record);
        if ($lock) {
            $parent->lockForUpdate();
        }
        abort_if($parent->first(['id']) === null, 404);

        return DB::table('record_attachments')->where($kind . '_id', $record);
    }
}
