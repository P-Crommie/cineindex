import api from './api';
import type {
  Actor,
  ActorDetails,
  ActorImage,
  ActorFilmography,
  FavoriteActor,
  ApiResponse,
} from '@/types';

export const actorService = {
  search: async (query: string): Promise<Actor> => {
    const { data } = await api.get<ApiResponse<Actor>>(
      `/api/v1/actors/search?query=${encodeURIComponent(query)}`
    );
    return data.data;
  },

  getDetails: async (actorId: string | number): Promise<ActorDetails> => {
    const { data } = await api.get<ApiResponse<ActorDetails>>(
      `/api/v1/actors/${actorId}/details`
    );
    return data.data;
  },

  getImages: async (actorId: string | number): Promise<ActorImage[]> => {
    const { data } = await api.get<ApiResponse<{ profiles: ActorImage[] }>>(
      `/api/v1/actors/${actorId}/images`
    );
    return data.data.profiles ?? [];
  },

  getTrending: async (timeWindow: 'day' | 'week' = 'week'): Promise<Actor[]> => {
    const { data } = await api.get<ApiResponse<Actor[]>>(
      `/api/v1/trending/actors?time_window=${timeWindow}`
    );
    return data.data;
  },

  getPopular: async (page = 1): Promise<{ data: Actor[]; total_pages: number }> => {
    const { data } = await api.get<{
      success: boolean;
      data: Actor[];
      total_pages: number;
    }>(`/api/v1/popular/actors?page=${page}`);
    return { data: data.data, total_pages: data.total_pages };
  },

  // Favorites CRUD
  getFavorites: async (): Promise<FavoriteActor[]> => {
    const { data } = await api.get<ApiResponse<FavoriteActor[]>>('/actors');
    return data.data;
  },

  addFavorite: async (actorId: number | string, name: string): Promise<string> => {
    const { data } = await api.post<ApiResponse<string>>('/actors', {
      actor_id: actorId,
      name,
    });
    return data.data;
  },

  deleteFavorite: async (actorId: string): Promise<void> => {
    await api.delete(`/actors/${actorId}`);
  },

  updateFavorite: async (actorId: string, name: string): Promise<void> => {
    await api.put(`/actors/${actorId}`, { name });
  },

  getFilmography: async (actorId: string | number): Promise<ActorFilmography> => {
    const { data } = await api.get<ApiResponse<ActorFilmography>>(
      `/api/v1/actors/${actorId}/filmography`
    );
    return data.data;
  },
};
