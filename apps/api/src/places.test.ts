import type { FastifyInstance } from 'fastify';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { buildApp } from './app.js';
import { prisma } from './lib/prisma.js';

vi.mock('./lib/prisma.js', () => ({
  prisma: {
    place: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
    },
    review: {
      groupBy: vi.fn(),
      aggregate: vi.fn(),
    },
    $queryRaw: vi.fn(),
    $disconnect: vi.fn(),
  },
}));

describe('Places API', () => {
  let app: FastifyInstance;

  beforeEach(async () => {
    vi.stubEnv('DEV_AUTH', 'true');
    vi.stubEnv('SESSION_SECRET', 'test-only-secret-for-places-testing');

    app = await buildApp({ logger: false });
  });

  afterEach(async () => {
    await app.close();
    vi.unstubAllEnvs();
    vi.resetAllMocks();
  });

  it('returns 200 when database is connected', async () => {
    vi.mocked(prisma.$queryRaw).mockResolvedValue([{ '?column?': 1 }]);

    const response = await app.inject({
      method: 'GET',
      url: '/api/health',
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      status: 'ok',
      db: 'connected',
    });
  });

  it('returns 503 when database is unavailable', async () => {
    vi.mocked(prisma.$queryRaw).mockRejectedValue(new Error('Database connection failed'));

    const response = await app.inject({
      method: 'GET',
      url: '/api/health',
    });

    expect(response.statusCode).toBe(503);
    expect(response.json()).toEqual({
      status: 'error',
      db: 'disconnected',
    });
  });
  it('returns an empty list when no approved places exist', async () => {
    vi.mocked(prisma.place.findMany).mockResolvedValue([]);

    const response = await app.inject({
      method: 'GET',
      url: '/api/places',
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual([]);

    expect(prisma.place.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { status: 'approved' },
      }),
    );
  });
  it('filters approved places by category and search', async () => {
    vi.mocked(prisma.place.findMany).mockResolvedValue([]);

    const response = await app.inject({
      method: 'GET',
      url: '/api/places?category=food&search=chai',
    });

    expect(response.statusCode).toBe(200);

    expect(prisma.place.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          status: 'approved',
          category: 'food',
          name: {
            contains: 'chai',
            mode: 'insensitive',
          },
        },
      }),
    );
  });
  it('returns 400 for an invalid category', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/api/places?category=invalid',
    });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({
      error: 'Invalid query parameters',
    });

    expect(prisma.place.findMany).not.toHaveBeenCalled();
  });
  it('returns 400 for an invalid place ID', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/api/places/invalid-id',
    });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({
      error: 'Invalid place ID',
    });

    expect(prisma.place.findUnique).not.toHaveBeenCalled();
  });

  it('returns 404 when a place is not found', async () => {
    vi.mocked(prisma.place.findUnique).mockResolvedValue(null);

    const response = await app.inject({
      method: 'GET',
      url: '/api/places/c000000000000000000000000',
    });

    expect(response.statusCode).toBe(404);
    expect(response.json()).toEqual({
      error: 'Place not found',
    });
  });
  it('restricts place details to approved places', async () => {
    const id = 'c000000000000000000000000';

    vi.mocked(prisma.place.findUnique).mockResolvedValue(null);

    const response = await app.inject({
      method: 'GET',
      url: `/api/places/${id}`,
    });

    expect(response.statusCode).toBe(404);

    expect(prisma.place.findUnique).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          id,
          status: 'approved',
        },
      }),
    );

    expect(prisma.review.aggregate).not.toHaveBeenCalled();
  });

  it('does not expose internal database errors', async () => {
    vi.mocked(prisma.place.findMany).mockRejectedValue(
      new Error('Sensitive database connection details'),
    );

    const response = await app.inject({
      method: 'GET',
      url: '/api/places',
    });

    expect(response.statusCode).toBe(500);
    expect(response.json()).toEqual({
      error: 'Internal Server Error',
    });
  });
  it('returns approved place details with average rating', async () => {
    const id = 'c000000000000000000000000';

    const place = {
      id,
      name: 'Central Library',
      status: 'approved',
      hours: [],
      items: [],
      photos: [],
      reviews: [],
    };

    vi.mocked(prisma.place.findUnique).mockResolvedValue(place as never);

    vi.mocked(prisma.review.aggregate).mockResolvedValue({ _avg: { rating: 4.5 } } as never);

    const response = await app.inject({
      method: 'GET',
      url: `/api/places/${id}`,
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      ...place,
      averageRating: 4.5,
    });

    expect(prisma.review.aggregate).toHaveBeenCalledWith({
      where: { placeId: id },
      _avg: { rating: true },
    });

    expect(prisma.place.findUnique).toHaveBeenCalledWith(
      expect.objectContaining({
        select: expect.objectContaining({
          photos: expect.objectContaining({
            where: { status: 'approved' },
          }),
          reviews: expect.objectContaining({
            orderBy: { createdAt: 'desc' },
            take: 5,
          }),
          hours: true,
          items: true,
        }),
      }),
    );
  });

  it('returns null average rating when a place has no reviews', async () => {
    const id = 'c000000000000000000000000';

    const place = {
      id,
      name: 'Central Library',
      status: 'approved',
      hours: [],
      items: [],
      photos: [],
      reviews: [],
    };

    vi.mocked(prisma.place.findUnique).mockResolvedValue(place as never);

    vi.mocked(prisma.review.aggregate).mockResolvedValue({
      _avg: { rating: null },
    } as never);

    const response = await app.inject({
      method: 'GET',
      url: `/api/places/${id}`,
    });

    expect(response.statusCode).toBe(200);
    expect(response.json().averageRating).toBeNull();
  });
  it('returns average ratings for approved places', async () => {
    const places = [
      {
        id: 'c000000000000000000000001',
        name: 'Central Library',
        status: 'approved',
        hours: [],
      },
      {
        id: 'c000000000000000000000002',
        name: 'Campus Canteen',
        status: 'approved',
        hours: [],
      },
    ];

    vi.mocked(prisma.place.findMany).mockResolvedValue(places as never);

    vi.mocked(prisma.review.groupBy).mockResolvedValue([
      {
        placeId: places[0]!.id,
        _avg: { rating: 4.5 },
      },
    ] as never);

    const response = await app.inject({
      method: 'GET',
      url: '/api/places',
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual([
      { ...places[0], averageRating: 4.5 },
      { ...places[1], averageRating: null },
    ]);
  });
});
