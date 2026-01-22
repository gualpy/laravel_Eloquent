<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\Product;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ProductTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_create_product(): void
    {
        $response = $this->postJson('/api/products', [
            'name' => 'Laptop',
            'sku' => 'SKU-001',
            'price' => 1200.50,
            'stock' => 10,
        ], [
            'Authorization' => 'Bearer admin-token',
        ]);

        $response
            ->assertStatus(201)
            ->assertJsonFragment(['sku' => 'SKU-001']);

        $this->assertDatabaseHas('products', [
            'sku' => 'SKU-001',
            'stock' => 10,
        ]);
    }

    public function test_client_cannot_create_product(): void
    {
        $response = $this->postJson('/api/products', [
            'name' => 'Laptop',
            'sku' => 'SKU-002',
            'price' => 1200.50,
            'stock' => 10,
        ], [
            'Authorization' => 'Bearer client-token',
        ]);

        $response->assertStatus(403);
    }

    public function test_list_products_with_search_and_sort(): void
    {
        Product::create([
            'name' => 'Alpha',
            'sku' => 'A-1',
            'price' => 10,
            'stock' => 5,
        ]);
        Product::create([
            'name' => 'Bravo',
            'sku' => 'B-1',
            'price' => 20,
            'stock' => 5,
        ]);

        $response = $this->getJson('/api/products?search=Alpha&sort=price_desc', [
            'Authorization' => 'Bearer client-token',
        ]);

        $response
            ->assertOk()
            ->assertJsonFragment(['name' => 'Alpha']);
    }

    public function test_admin_can_update_product(): void
    {
        $product = Product::create([
            'name' => 'Tablet',
            'sku' => 'T-1',
            'price' => 300,
            'stock' => 5,
        ]);

        $response = $this->putJson("/api/products/{$product->id}", [
            'name' => 'Tablet Pro',
            'sku' => 'T-1',
            'price' => 350,
            'stock' => 8,
        ], [
            'Authorization' => 'Bearer admin-token',
        ]);

        $response
            ->assertOk()
            ->assertJsonFragment(['name' => 'Tablet Pro']);

        $this->assertDatabaseHas('products', [
            'id' => $product->id,
            'price' => 350,
            'stock' => 8,
        ]);
    }

    public function test_admin_can_delete_product(): void
    {
        $product = Product::create([
            'name' => 'Cable',
            'sku' => 'C-1',
            'price' => 5,
            'stock' => 12,
        ]);

        $response = $this->deleteJson("/api/products/{$product->id}", [], [
            'Authorization' => 'Bearer admin-token',
        ]);

        $response->assertNoContent();
        $this->assertDatabaseMissing('products', ['id' => $product->id]);
    }
}
