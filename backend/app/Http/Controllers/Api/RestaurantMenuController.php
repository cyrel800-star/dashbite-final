<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\MenuItem;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class RestaurantMenuController extends Controller
{
    private function ownRestaurantId(Request $request): int
    {
        $restaurantId = $request->user()->restaurant_id;
        abort_if($restaurantId === null, 403, 'No restaurant linked to this account.');
        return $restaurantId;
    }

    public function index(Request $request)
    {
        $items = MenuItem::where('restaurant_id', $this->ownRestaurantId($request))
            ->orderBy('name')
            ->get();

        return response()->json([
            'data' => $items,
            'meta' => ['count' => $items->count()],
        ]);
    }

    public function store(Request $request)
    {
        $restaurantId = $this->ownRestaurantId($request);

        $data = $request->validate([
            'name'         => ['required', 'string', 'max:255'],
            'description'  => ['nullable', 'string'],
            'price'        => ['required', 'numeric', 'min:0.01'],
            'is_available' => ['boolean'],
            'image_file'   => ['nullable', 'image', 'max:10240'], // ✅ Max 10MB
        ]);

        $imageUrl = null;
        if ($request->hasFile('image_file')) {
            // ✅ I-SAVE SA STORAGE FOLDER
            $path = $request->file('image_file')->store('menus', 'public');
            $imageUrl = url('storage/' . $path); // Gawing absolute URL
        }

        $item = MenuItem::create([
            'restaurant_id' => $restaurantId,
            'name'          => $data['name'],
            'description'   => $data['description'] ?? null,
            'price'         => $data['price'],
            'is_available'  => $data['is_available'] ?? true,
            'image_url'     => $imageUrl, // ✅ I-save ang URL sa DB
        ]);

        return response()->json(['data' => $item], 201);
    }

    public function update(Request $request, int $id)
    {
        $restaurantId = $this->ownRestaurantId($request);
        $item = MenuItem::where('restaurant_id', $restaurantId)->find($id);

        if (! $item) {
            return response()->json(['error' => 'menu_item_not_found'], 404);
        }

        $data = $request->validate([
            'name'         => ['sometimes', 'string', 'max:255'],
            'description'  => ['sometimes', 'nullable', 'string'],
            'price'        => ['sometimes', 'numeric', 'min:0.01'],
            'is_available' => ['sometimes', 'boolean'],
            'image_file'   => ['nullable', 'image', 'max:10240'], // ✅ Max 10MB
        ]);

        if ($request->hasFile('image_file')) {
            // ✅ I-DELETE ANG LUMANG IMAGE KUNG MERON
            if ($item->image_url) {
                $oldPath = str_replace(url('storage/'), '', $item->image_url);
                Storage::disk('public')->delete($oldPath);
            }
            // ✅ I-SAVE ANG BAGONG IMAGE
            $path = $request->file('image_file')->store('menus', 'public');
            $data['image_url'] = url('storage/' . $path);
        }

        $item->update($data);
        return response()->json(['data' => $item->fresh()]);
    }

    public function toggleAvailability(Request $request, int $id)
    {
        $restaurantId = $this->ownRestaurantId($request);
        $item = MenuItem::where('restaurant_id', $restaurantId)->find($id);

        if (! $item) {
            return response()->json(['error' => 'menu_item_not_found'], 404);
        }

        $item->update(['is_available' => ! $item->is_available]);

        return response()->json([
            'data'    => $item->fresh(),
            'message' => $item->is_available ? 'Item marked as available.' : 'Item marked as out of stock.',
        ]);
    }

    public function destroy(Request $request, int $id)
    {
        $restaurantId = $this->ownRestaurantId($request);
        $item = MenuItem::where('restaurant_id', $restaurantId)->find($id);

        if (! $item) {
            return response()->json(['error' => 'menu_item_not_found'], 404);
        }

        if ($item->image_url) {
            $oldPath = str_replace(url('storage/'), '', $item->image_url);
            Storage::disk('public')->delete($oldPath);
        }

        $item->delete();
        return response()->json(['message' => 'Menu item deleted.']);
    }
}