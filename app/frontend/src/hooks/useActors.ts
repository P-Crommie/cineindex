import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { actorService } from '@/services/actorService';

export const useSearchActor = (query: string) =>
  useQuery({
    queryKey: ['actor-search', query],
    queryFn: () => actorService.search(query),
    enabled: query.trim().length > 0,
    staleTime: 1000 * 60 * 60,
  });

export const useTrendingActors = (timeWindow: 'day' | 'week' = 'week') =>
  useQuery({
    queryKey: ['trending-actors', timeWindow],
    queryFn: () => actorService.getTrending(timeWindow),
    staleTime: 1000 * 60 * 60,
  });

export const usePopularActors = (page = 1) =>
  useQuery({
    queryKey: ['popular-actors', page],
    queryFn: () => actorService.getPopular(page),
    staleTime: 1000 * 60 * 60 * 6,
  });

export const useFavorites = () =>
  useQuery({
    queryKey: ['favorites'],
    queryFn: actorService.getFavorites,
    staleTime: 0,
  });

export const useActorImages = (actorId: string | null) =>
  useQuery({
    queryKey: ['actor-images', actorId],
    queryFn: () => actorService.getImages(actorId!),
    enabled: actorId !== null,
    staleTime: 1000 * 60 * 60 * 24,
  });

export const useAddFavorite = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ actorId, name }: { actorId: number | string; name: string }) =>
      actorService.addFavorite(actorId, name),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['favorites'] }),
  });
};

export const useDeleteFavorite = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (actorId: string) => actorService.deleteFavorite(actorId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['favorites'] }),
  });
};

export const useUpdateFavorite = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ actorId, name }: { actorId: string; name: string }) =>
      actorService.updateFavorite(actorId, name),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['favorites'] }),
  });
};

export const useActorDetails = (actorId: string | number | null) =>
  useQuery({
    queryKey: ['actor-details', actorId],
    queryFn: () => actorService.getDetails(actorId!),
    enabled: actorId !== null,
    staleTime: 1000 * 60 * 60 * 24,
  });

export const useActorFilmography = (actorId: string | number | null) =>
  useQuery({
    queryKey: ['actor-filmography', actorId],
    queryFn: () => actorService.getFilmography(actorId!),
    enabled: actorId !== null,
    staleTime: 1000 * 60 * 60 * 24,
  });
