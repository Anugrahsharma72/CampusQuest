import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { placeCategorySchema } from '@campusquest/shared';
import { listPlaces, getPlaceById } from '../modules/places/places.service.js';

const querySchema = z.object({
  category: placeCategorySchema.optional(),
  search: z.string().trim().min(1).max(100).optional(),
});

const paramsSchema = z.object({
  id: z.string().cuid(),
});

export async function placesRoutes(app: FastifyInstance): Promise<void> {
  // GET / — List approved places
  app.get('/', async (request, reply) => {
    const parsed = querySchema.safeParse(request.query);

    if (!parsed.success) {
      return reply.code(400).send({
        error: 'Invalid query parameters',
      });
    }

    const places = await listPlaces(parsed.data);

    return reply.code(200).send(places);
  });

  // GET /:id — Get approved place details
  app.get('/:id', async (request, reply) => {
    const parsed = paramsSchema.safeParse(request.params);

    if (!parsed.success) {
      return reply.code(400).send({
        error: 'Invalid place ID',
      });
    }

    const place = await getPlaceById(parsed.data.id);

    if (!place) {
      return reply.code(404).send({
        error: 'Place not found',
      });
    }

    return reply.code(200).send(place);
  });
}
