import { prisma } from '../../lib/prisma.js';
import type { PlaceCategory } from '@campusquest/shared';
import type { Prisma } from '@prisma/client';

interface PlaceFilters {
  category?: PlaceCategory;
  search?: string;
}
const publicPlaceSelect = {
  id: true,
  name: true,
  slug: true,
  description: true,
  category: true,
  zone: true,
  latitude: true,
  longitude: true,
  address: true,
  avgCostForTwo: true,
  isLateNight: true,
  status: true,
  hours: true,
} satisfies Prisma.PlaceSelect;

export async function listPlaces(filters: PlaceFilters) {
  const where: Prisma.PlaceWhereInput = {
    status: 'approved',
  };

  // Add category filter
  if (filters.category) {
    where.category = filters.category;
  }

  // Add case-insensitive search filter
  if (filters.search) {
    where.name = {
      contains: filters.search,
      mode: 'insensitive',
    };
  }

  // Fetch places with opening hours
  const places = await prisma.place.findMany({
    where,
    select: publicPlaceSelect,
  });

  // Calculate average ratings
  const placeIds = places.map((place) => place.id);

  const ratings = placeIds.length
    ? await prisma.review.groupBy({
        by: ['placeId'],
        where: {
          placeId: { in: placeIds },
        },
        _avg: {
          rating: true,
        },
      })
    : [];

  const ratingMap = new Map(ratings.map((item) => [item.placeId, item._avg.rating]));

  return places.map((place) => ({
    ...place,
    averageRating: ratingMap.get(place.id) ?? null,
  }));
}
export async function getPlaceById(id: string) {
  // Fetch approved place with related data
  const place = await prisma.place.findUnique({
    where: {
      id,
      status: 'approved',
    },
    select: {
      ...publicPlaceSelect,
      items: true,
      photos: {
        where: {
          status: 'approved',
        },
        select: {
          id: true,
          url: true,
          caption: true,
          isCover: true,
          createdAt: true,
        },
      },
      reviews: {
        orderBy: {
          createdAt: 'desc',
        },
        take: 5,
        select: {
          id: true,
          rating: true,
          comment: true,
          visitCostInr: true,
          createdAt: true,
        },
      },
    },
  });

  // Return null if place is not found
  if (!place) {
    return null;
  }

  // Calculate average rating from all reviews
  const ratingResult = await prisma.review.aggregate({
    where: {
      placeId: id,
    },
    _avg: {
      rating: true,
    },
  });

  // Return place details with average rating
  return {
    ...place,
    averageRating: ratingResult._avg.rating ?? null,
  };
}
