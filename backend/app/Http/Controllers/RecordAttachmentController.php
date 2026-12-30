<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Http\Requests\RecordAttachmentRequest;
use App\Models\Vehicle;
use App\Services\RecordAttachments;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Response;
use Symfony\Component\HttpFoundation\HeaderUtils;

final class RecordAttachmentController
{
    private const HEADERS = ['Cache-Control' => 'no-store'];

    public function __construct(private readonly RecordAttachments $attachments)
    {
    }

    public function index(Vehicle $vehicle, string $kind, string $record): JsonResponse
    {
        return response()->json(['data' => $this->attachments->listing($vehicle, $kind, $record)], 200, self::HEADERS);
    }

    public function store(RecordAttachmentRequest $request, Vehicle $vehicle, string $kind, string $record): JsonResponse
    {
        $file = $this->attachments->add($vehicle, $kind, $record, $request->file('file'));

        return response()->json(['data' => $file], 201, self::HEADERS);
    }

    public function show(Vehicle $vehicle, string $kind, string $record, string $attachment): Response
    {
        $file = $this->attachments->download($vehicle, $kind, $record, $attachment);
        $fallback = preg_replace('/[^a-zA-Z0-9._-]/', '_', $file->name);

        return response($file->content, 200, self::HEADERS + [
            'Content-Type' => 'application/octet-stream',
            'Content-Disposition' => HeaderUtils::makeDisposition('attachment', $file->name, $fallback),
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }

    public function destroy(Vehicle $vehicle, string $kind, string $record, string $attachment): Response
    {
        $this->attachments->delete($vehicle, $kind, $record, $attachment);

        return response()->noContent(204, self::HEADERS);
    }
}
