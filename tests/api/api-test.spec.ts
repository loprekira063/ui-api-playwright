import { expect, test } from '@playwright/test';

type Product = {
    id: string;
    name: string;
    description: string;
    price: number;
    in_stock: boolean;
    is_rental: boolean;
    category: { id: string; name: string };
    brand: { id: string; name: string };
};

type ProductPage = {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    data: Product[];
};

test.describe('Products API', { tag: '@regression' }, () => {
    test('returns a successful product list', { tag: '@smoke' }, async ({ request }) => {
        const response = await request.get('/products');

        expect(response.status()).toBe(200);
        expect((await response.json()).data).toBeInstanceOf(Array);
    });

    test('includes pagination metadata', async ({ request }) => {
        const response = await request.get('/products');
        const result = await response.json() as ProductPage;

        expect(result.current_page).toBeGreaterThan(0);
        expect(result.last_page).toBeGreaterThan(0);
        expect(result.per_page).toBeGreaterThan(0);
        expect(result.total).toBeGreaterThan(0);
    });

    test('returns products with unique IDs', async ({ request }) => {
        const response = await request.get('/products');
        const result = await response.json() as ProductPage;
        const ids = result.data.map((product) => product.id);

        expect(ids.length).toBeGreaterThan(0);
        expect(new Set(ids).size).toBe(ids.length);
    });

    test('returns product names and valid prices', async ({ request }) => {
        const response = await request.get('/products');
        const result = await response.json() as ProductPage;

        for (const product of result.data) {
            expect(product.name.trim()).not.toBe('');
            expect(Number.isFinite(product.price)).toBeTruthy();
            expect(product.price).toBeGreaterThan(0);
        }
    });

    test('returns stock status for each listed product', async ({ request }) => {
        const response = await request.get('/products');
        const result = await response.json() as ProductPage;

        for (const product of result.data) {
            expect(typeof product.in_stock).toBe('boolean');
        }
    });

    test('loads an individual product by its ID', { tag: '@smoke' }, async ({ request }) => {
        const listResponse = await request.get('/products');
        const products = await listResponse.json() as ProductPage;
        const response = await request.get(`/products/${products.data[0].id}`);

        expect(response.status()).toBe(200);
        expect((await response.json()).id).toBe(products.data[0].id);
    });

    test('returns product detail fields and category information', async ({ request }) => {
        const listResponse = await request.get('/products');
        const products = await listResponse.json() as ProductPage;
        const response = await request.get(`/products/${products.data[0].id}`);
        const product = await response.json() as Product;

        expect(product.name).not.toBe('');
        expect(product.description).not.toBe('');
        expect(product.category.id).not.toBe('');
        expect(product.category.name).not.toBe('');
    });

    test('returns 404 for an unknown product ID', async ({ request }) => {
        const response = await request.get('/products/not-a-real-product-id');

        expect(response.status()).toBe(404);
    });

    test('returns categories as a non-empty list', async ({ request }) => {
        const response = await request.get('/categories');
        const categories = await response.json() as Array<{ id: string; name: string }>;

        expect(response.status()).toBe(200);
        expect(categories.length).toBeGreaterThan(0);
    });

    test('returns category IDs and names', async ({ request }) => {
        const response = await request.get('/categories');
        const categories = await response.json() as Array<{ id: string; name: string }>;

        for (const category of categories) {
            expect(category.id).not.toBe('');
            expect(category.name).not.toBe('');
        }
    });

    test('returns unique category slugs', async ({ request }) => {
        const response = await request.get('/categories');
        const categories = await response.json() as Array<{ slug: string }>;
        const slugs = categories.map((category) => category.slug);

        expect(new Set(slugs).size).toBe(slugs.length);
    });

    test('can find the Hammer category', { tag: '@smoke' }, async ({ request }) => {
        const response = await request.get('/categories');
        const categories = await response.json() as Array<{ id: string; name: string }>;

        expect(categories.some((category) => category.name === 'Hammer')).toBeTruthy();
    });

    test('filters products by a real category ID', async ({ request }) => {
        const categoriesResponse = await request.get('/categories');
        const categories = await categoriesResponse.json() as Array<{ id: string; name: string }>;
        const hammerCategory = categories.find((category) => category.name === 'Hammer');
        expect(hammerCategory).toBeDefined();
        if (!hammerCategory) {
            throw new Error('The Hammer category was not returned by the categories API');
        }

        const response = await request.get('/products', {
            params: { by_category: hammerCategory.id },
        });
        const result = await response.json() as ProductPage;

        expect(response.status()).toBe(200);
        expect(result.data.length).toBeGreaterThan(0);
        expect(result.data.every((product) => product.category.id === hammerCategory.id)).toBeTruthy();
    });

    test('returns no products for an unknown category ID', async ({ request }) => {
        const response = await request.get('/products', {
            params: { by_category: 'not-a-real-category-id' },
        });
        const result = await response.json() as ProductPage;

        expect(response.status()).toBe(200);
        expect(result.data).toHaveLength(0);
    });

    test('returns brands with unique names and slugs', async ({ request }) => {
        const response = await request.get('/brands');
        const brands = await response.json() as Array<{ id: string; name: string; slug: string }>;

        expect(response.status()).toBe(200);
        expect(brands.length).toBeGreaterThan(0);
        expect(new Set(brands.map((brand) => brand.name)).size).toBe(brands.length);
        expect(new Set(brands.map((brand) => brand.slug)).size).toBe(brands.length);
    });

    for (const query of ['hammer', 'pliers', 'saw']) {
        test(`searches products for "${query}"`, async ({ request }) => {
            const response = await request.get('/products/search', { params: { q: query } });
            const result = await response.json() as ProductPage;
            const searchableText = result.data.map((product) => `${product.name} ${product.description}`).join(' ');

            expect(response.status()).toBe(200);
            expect(result.data.length).toBeGreaterThan(0);
            expect(searchableText.toLowerCase()).toContain(query);
        });
    }

    test('returns an empty result for a search with no matches', async ({ request }) => {
        const response = await request.get('/products/search', {
            params: { q: 'no-such-tool-name-12345' },
        });
        const result = await response.json() as ProductPage;

        expect(response.status()).toBe(200);
        expect(result.data).toHaveLength(0);
    });

    test('returns an empty result for an empty search query', async ({ request }) => {
        const response = await request.get('/products/search', { params: { q: '' } });
        const result = await response.json() as ProductPage;

        expect(response.status()).toBe(200);
        expect(result.data).toHaveLength(0);
    });

    test('sorts products by ascending price', async ({ request }) => {
        const response = await request.get('/products', { params: { sort: 'price,asc' } });
        const result = await response.json() as ProductPage;
        const prices = result.data.map((product) => product.price);

        expect(prices.length).toBeGreaterThan(1);
        expect(prices).toEqual([...prices].sort((a, b) => a - b));
    });

    test('sorts products by descending price', async ({ request }) => {
        const response = await request.get('/products', { params: { sort: 'price,desc' } });
        const result = await response.json() as ProductPage;
        const prices = result.data.map((product) => product.price);

        expect(prices.length).toBeGreaterThan(1);
        expect(prices).toEqual([...prices].sort((a, b) => b - a));
    });

    test('returns an empty page past the last product page', async ({ request }) => {
        const response = await request.get('/products', { params: { page: 999 } });
        const result = await response.json() as ProductPage;

        expect(response.status()).toBe(200);
        expect(result.data).toHaveLength(0);
    });

    test('requires authentication for the current-user endpoint', async ({ request }) => {
        const response = await request.get('/users/me');

        expect(response.status()).toBe(401);
    });

    test('rejects invalid login credentials', async ({ request }) => {
        const response = await request.post('/users/login', {
            data: { email: 'invalid@example.test', password: 'not-a-valid-password' },
        });

        expect(response.status()).toBe(401);
    });
});

test.describe('Additional API regression coverage', { tag: '@regression' }, () => {
    test('loads the requested second product page', async ({ request }) => {
        const response = await request.get('/products', { params: { page: 2 } });
        const result = await response.json() as ProductPage;

        expect(response.status()).toBe(200);
        expect(result.current_page).toBe(2);
        expect(result.data.length).toBeGreaterThan(0);
    });

    test('returns different products on adjacent pages', async ({ request }) => {
        const [firstResponse, secondResponse] = await Promise.all([
            request.get('/products', { params: { page: 1 } }),
            request.get('/products', { params: { page: 2 } }),
        ]);
        const firstPage = await firstResponse.json() as ProductPage;
        const secondPage = await secondResponse.json() as ProductPage;
        const firstPageIds = new Set(firstPage.data.map((product) => product.id));

        expect(secondPage.data.every((product) => !firstPageIds.has(product.id))).toBeTruthy();
    });

    test('keeps product count within the page size', async ({ request }) => {
        const response = await request.get('/products', { params: { page: 2 } });
        const result = await response.json() as ProductPage;

        expect(result.data.length).toBeLessThanOrEqual(result.per_page);
    });

    test('keeps total product count consistent across pages', async ({ request }) => {
        const [firstResponse, secondResponse] = await Promise.all([
            request.get('/products', { params: { page: 1 } }),
            request.get('/products', { params: { page: 2 } }),
        ]);
        const firstPage = await firstResponse.json() as ProductPage;
        const secondPage = await secondResponse.json() as ProductPage;

        expect(secondPage.total).toBe(firstPage.total);
    });

    test('sorts product names in ascending order', async ({ request }) => {
        const response = await request.get('/products', { params: { sort: 'name,asc' } });
        const result = await response.json() as ProductPage;
        const names = result.data.map((product) => product.name);

        expect(names.length).toBeGreaterThan(1);
        expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)));
    });

    test('sorts product names in descending order', async ({ request }) => {
        const response = await request.get('/products', { params: { sort: 'name,desc' } });
        const result = await response.json() as ProductPage;
        const names = result.data.map((product) => product.name);

        expect(names.length).toBeGreaterThan(1);
        expect(names).toEqual([...names].sort((a, b) => b.localeCompare(a)));
    });

    test('loads a brand by its ID', { tag: '@smoke' }, async ({ request }) => {
        const brandsResponse = await request.get('/brands');
        const brands = await brandsResponse.json() as Array<{ id: string; name: string; slug: string }>;
        const brand = brands[0];
        const response = await request.get(`/brands/${brand.id}`);
        const result = await response.json() as typeof brand;

        expect(response.status()).toBe(200);
        expect(result).toEqual(brand);
    });

    test('returns 404 for an unknown brand ID', async ({ request }) => {
        const response = await request.get('/brands/not-a-real-brand-id');

        expect(response.status()).toBe(404);
    });

    test('filters products by a real brand ID', async ({ request }) => {
        const brandsResponse = await request.get('/brands');
        const brands = await brandsResponse.json() as Array<{ id: string }>;
        const brandId = brands[0].id;
        const response = await request.get('/products', { params: { by_brand: brandId } });
        const result = await response.json() as ProductPage;

        expect(result.data.length).toBeGreaterThan(0);
        expect(result.data.every((product) => product.brand.id === brandId)).toBeTruthy();
    });

    test('returns no products for an unknown brand filter', async ({ request }) => {
        const response = await request.get('/products', {
            params: { by_brand: 'not-a-real-brand-id' },
        });
        const result = await response.json() as ProductPage;

        expect(response.status()).toBe(200);
        expect(result.data).toHaveLength(0);
    });

    test('combines category and brand product filters', async ({ request }) => {
        const categoriesResponse = await request.get('/categories');
        const categories = await categoriesResponse.json() as Array<{ id: string; name: string }>;
        const hammerCategory = categories.find((category) => category.name === 'Hammer');
        if (!hammerCategory) {
            throw new Error('The Hammer category was not returned by the categories API');
        }

        const categoryProductsResponse = await request.get('/products', {
            params: { by_category: hammerCategory.id },
        });
        const categoryProducts = await categoryProductsResponse.json() as ProductPage;
        const brandId = categoryProducts.data[0].brand.id;
        const response = await request.get('/products', {
            params: { by_category: hammerCategory.id, by_brand: brandId },
        });
        const result = await response.json() as ProductPage;

        expect(result.data.length).toBeGreaterThan(0);
        expect(result.data.every((product) =>
            product.category.id === hammerCategory.id && product.brand.id === brandId,
        )).toBeTruthy();
    });

    test('references valid parent categories', async ({ request }) => {
        const response = await request.get('/categories');
        const categories = await response.json() as Array<{ id: string; parent_id: string | null }>;
        const categoryIds = new Set(categories.map((category) => category.id));
        const childCategories = categories.filter((category) => category.parent_id !== null);

        expect(childCategories.length).toBeGreaterThan(0);
        expect(childCategories.every((category) =>
            category.parent_id !== null && categoryIds.has(category.parent_id),
        )).toBeTruthy();
    });

    test('includes at least one root category', async ({ request }) => {
        const response = await request.get('/categories');
        const categories = await response.json() as Array<{ parent_id: string | null }>;

        expect(categories.some((category) => category.parent_id === null)).toBeTruthy();
    });

    test('returns unique category names', async ({ request }) => {
        const response = await request.get('/categories');
        const categories = await response.json() as Array<{ name: string }>;

        expect(new Set(categories.map((category) => category.name)).size).toBe(categories.length);
    });

    test('includes a brand relation on listed products', async ({ request }) => {
        const response = await request.get('/products');
        const result = await response.json() as ProductPage;

        for (const product of result.data) {
            expect(product.brand.id).not.toBe('');
            expect(product.brand.name).not.toBe('');
        }
    });

    test('returns valid price and availability on product details', async ({ request }) => {
        const listResponse = await request.get('/products');
        const products = await listResponse.json() as ProductPage;
        const response = await request.get(`/products/${products.data[0].id}`);
        const product = await response.json() as Product;

        expect(product.price).toBeGreaterThan(0);
        expect(typeof product.in_stock).toBe('boolean');
    });

    test('includes an error message for an unknown product', async ({ request }) => {
        const response = await request.get('/products/not-a-real-product-id');
        const result = await response.json() as { message?: string };

        expect(response.status()).toBe(404);
        expect(result.message).toBeTruthy();
    });

    test('filters the catalog to rental products', async ({ request }) => {
        const response = await request.get('/products', { params: { is_rental: true } });
        const result = await response.json() as ProductPage;

        expect(result.data.length).toBeGreaterThan(0);
        expect(result.data.every((product) => product.is_rental)).toBeTruthy();
    });

    test('returns a boolean rental flag on listed products', async ({ request }) => {
        const response = await request.get('/products');
        const result = await response.json() as ProductPage;

        for (const product of result.data) {
            expect(typeof product.is_rental).toBe('boolean');
        }
    });

    test('search is case-insensitive', async ({ request }) => {
        const [normalResponse, uppercaseResponse] = await Promise.all([
            request.get('/products/search', { params: { q: 'hammer' } }),
            request.get('/products/search', { params: { q: 'HAMMER' } }),
        ]);
        const normalResult = await normalResponse.json() as ProductPage;
        const uppercaseResult = await uppercaseResponse.json() as ProductPage;

        expect(uppercaseResult.data.map((product) => product.id).sort())
            .toEqual(normalResult.data.map((product) => product.id).sort());
    });

    test('search trims surrounding whitespace', async ({ request }) => {
        const [normalResponse, paddedResponse] = await Promise.all([
            request.get('/products/search', { params: { q: 'hammer' } }),
            request.get('/products/search', { params: { q: '  hammer  ' } }),
        ]);
        const normalResult = await normalResponse.json() as ProductPage;
        const paddedResult = await paddedResponse.json() as ProductPage;

        expect(paddedResult.data.map((product) => product.id).sort())
            .toEqual(normalResult.data.map((product) => product.id).sort());
    });

    test('searches drill products by name or description', async ({ request }) => {
        const response = await request.get('/products/search', { params: { q: 'drill' } });
        const result = await response.json() as ProductPage;
        const searchableText = result.data
            .map((product) => `${product.name} ${product.description}`)
            .join(' ')
            .toLowerCase();

        expect(response.status()).toBe(200);
        expect(result.data.length).toBeGreaterThan(0);
        expect(searchableText).toContain('drill');
    });

    test('includes pagination metadata in search results', async ({ request }) => {
        const response = await request.get('/products/search', { params: { q: 'drill' } });
        const result = await response.json() as ProductPage;

        expect(result.current_page).toBeGreaterThan(0);
        expect(result.per_page).toBeGreaterThan(0);
        expect(result.total).toBeGreaterThan(0);
        expect(result.data.length).toBeLessThanOrEqual(result.total);
    });
});
