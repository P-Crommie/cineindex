import { useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import FavoriteActorCard from '@/components/actors/FavoriteActorCard';
import EditActorModal from '@/components/actors/EditActorModal';
import ConfirmModal from '@/components/shared/ConfirmModal';
import LoadingSpinner from '@/components/shared/LoadingSpinner';
import ErrorAlert from '@/components/shared/ErrorAlert';
import EmptyState from '@/components/shared/EmptyState';
import MovieDetailModal from '@/components/movies/MovieDetailModal';
import TVDetailModal from '@/components/tv/TVDetailModal';
import { useFavorites, useDeleteFavorite, useUpdateFavorite } from '@/hooks/useActors';
import {
  useFavoriteMovies,
  useDeleteFavoriteMovie,
  useFavoriteTVShows,
  useDeleteFavoriteTVShow,
} from '@/hooks/useMovies';
import type { FavoriteMovie, FavoriteTVShow } from '@/types';

const TMDB_IMG = 'https://image.tmdb.org/t/p/w500';

function FavoriteMovieCard({
  movie,
  onDelete,
  onView,
}: {
  movie: FavoriteMovie;
  onDelete: (id: string, title: string) => void;
  onView: (id: string) => void;
}) {
  const { movie_data } = movie;
  const year = movie_data.release_date?.slice(0, 4) ?? '';
  return (
    <div className="col-xl-3 col-md-4 col-sm-6 mb-4">
      <div className="card h-100">
        <img
          src={movie_data.poster_path ? `${TMDB_IMG}${movie_data.poster_path}` : '/img/no-image.png'}
          className="card-img-top"
          alt={movie_data.title}
          style={{ height: 260, objectFit: 'contain', backgroundColor: '#1a1a2e', cursor: 'pointer' }}
          onClick={() => onView(movie._id)}
        />
        <div className="card-body">
          <h6 className="card-title mb-1">{movie_data.title}</h6>
          <p className="card-text text-muted mb-2" style={{ fontSize: '0.82rem' }}>
            {year}
            {movie_data.vote_average != null && (
              <span className="ms-2 badge bg-warning text-dark">
                <i className="bi bi-star-fill me-1" />
                {movie_data.vote_average.toFixed(1)}
              </span>
            )}
          </p>
          <button
            className="btn btn-sm btn-outline-danger w-100"
            onClick={() => onDelete(movie._id, movie_data.title)}
          >
            <i className="bi bi-trash me-1" />
            Remove
          </button>
        </div>
      </div>
    </div>
  );
}

function FavoriteTVCard({
  show,
  onDelete,
  onView,
}: {
  show: FavoriteTVShow;
  onDelete: (id: string, name: string) => void;
  onView: (id: string) => void;
}) {
  const { tv_data } = show;
  const year = tv_data.first_air_date?.slice(0, 4) ?? '';
  return (
    <div className="col-xl-3 col-md-4 col-sm-6 mb-4">
      <div className="card h-100">
        <img
          src={tv_data.poster_path ? `${TMDB_IMG}${tv_data.poster_path}` : '/img/no-image.png'}
          className="card-img-top"
          alt={tv_data.name}
          style={{ height: 260, objectFit: 'contain', backgroundColor: '#1a1a2e', cursor: 'pointer' }}
          onClick={() => onView(show._id)}
        />
        <div className="card-body">
          <h6 className="card-title mb-1">{tv_data.name}</h6>
          <p className="card-text text-muted mb-2" style={{ fontSize: '0.82rem' }}>
            {year}
            {tv_data.vote_average != null && (
              <span className="ms-2 badge bg-warning text-dark">
                <i className="bi bi-star-fill me-1" />
                {tv_data.vote_average.toFixed(1)}
              </span>
            )}
            {tv_data.number_of_seasons != null && (
              <span className="ms-2 text-muted">
                {tv_data.number_of_seasons} season{tv_data.number_of_seasons !== 1 ? 's' : ''}
              </span>
            )}
          </p>
          <button
            className="btn btn-sm btn-outline-danger w-100"
            onClick={() => onDelete(show._id, tv_data.name)}
          >
            <i className="bi bi-trash me-1" />
            Remove
          </button>
        </div>
      </div>
    </div>
  );
}

type FavTab = 'actors' | 'movies' | 'tv';

export default function FavoritesPage() {
  const [activeTab, setActiveTab] = useState<FavTab>('actors');
  const [selectedMovieId, setSelectedMovieId] = useState<number | null>(null);
  const [selectedTVId, setSelectedTVId] = useState<number | null>(null);

  // Actors
  const { data: actors, isLoading: actorsLoading, error: actorsError } = useFavorites();
  const deleteFavorite = useDeleteFavorite();
  const updateFavorite = useUpdateFavorite();
  const [editTarget, setEditTarget] = useState<{ id: string; name: string } | null>(null);
  const [deleteActorTarget, setDeleteActorTarget] = useState<{ id: string; name: string } | null>(null);

  // Movies
  const { data: movies, isLoading: moviesLoading, error: moviesError } = useFavoriteMovies();
  const deleteMovie = useDeleteFavoriteMovie();
  const [deleteMovieTarget, setDeleteMovieTarget] = useState<{ id: string; name: string } | null>(null);

  // TV Shows
  const { data: tvShows, isLoading: tvLoading, error: tvError } = useFavoriteTVShows();
  const deleteTVShow = useDeleteFavoriteTVShow();
  const [deleteTVTarget, setDeleteTVTarget] = useState<{ id: string; name: string } | null>(null);

  const handleEdit = (actorId: string, currentName: string) => {
    setEditTarget({ id: actorId, name: currentName });
  };

  const handleSaveEdit = async (newName: string) => {
    if (!editTarget) return;
    try {
      await updateFavorite.mutateAsync({ actorId: editTarget.id, name: newName });
      toast.success('Actor updated!');
      setEditTarget(null);
    } catch {
      toast.error('Failed to update actor.');
    }
  };

  const handleConfirmDeleteActor = async () => {
    if (!deleteActorTarget) return;
    try {
      await deleteFavorite.mutateAsync(deleteActorTarget.id);
      toast.success(`${deleteActorTarget.name} removed from favorites.`);
      setDeleteActorTarget(null);
    } catch {
      toast.error('Failed to delete actor.');
    }
  };

  const handleConfirmDeleteMovie = async () => {
    if (!deleteMovieTarget) return;
    try {
      await deleteMovie.mutateAsync(deleteMovieTarget.id);
      toast.success(`${deleteMovieTarget.name} removed from favorites.`);
      setDeleteMovieTarget(null);
    } catch {
      toast.error('Failed to remove movie.');
    }
  };

  const handleConfirmDeleteTV = async () => {
    if (!deleteTVTarget) return;
    try {
      await deleteTVShow.mutateAsync(deleteTVTarget.id);
      toast.success(`${deleteTVTarget.name} removed from favorites.`);
      setDeleteTVTarget(null);
    } catch {
      toast.error('Failed to remove TV show.');
    }
  };

  return (
    <>
      <div className="pagetitle">
        <h1>Favorites</h1>
        <nav>
          <ol className="breadcrumb">
            <li className="breadcrumb-item"><Link to="/">Home</Link></li>
            <li className="breadcrumb-item active">Favorites</li>
          </ol>
        </nav>
      </div>

      <section className="section dashboard">
        <div className="row">
          <div className="col-lg-12">
            <ul className="nav nav-tabs nav-tabs-bordered mb-3" role="tablist">
              <li className="nav-item" role="presentation">
                <button
                  className={`nav-link ${activeTab === 'actors' ? 'active' : ''}`}
                  onClick={() => setActiveTab('actors')}
                >
                  <i className="bi bi-person-heart me-1" />
                  Actors
                  {actors && actors.length > 0 && (
                    <span className="badge bg-primary ms-2">{actors.length}</span>
                  )}
                </button>
              </li>
              <li className="nav-item" role="presentation">
                <button
                  className={`nav-link ${activeTab === 'movies' ? 'active' : ''}`}
                  onClick={() => setActiveTab('movies')}
                >
                  <i className="bi bi-film me-1" />
                  Movies
                  {movies && movies.length > 0 && (
                    <span className="badge bg-primary ms-2">{movies.length}</span>
                  )}
                </button>
              </li>
              <li className="nav-item" role="presentation">
                <button
                  className={`nav-link ${activeTab === 'tv' ? 'active' : ''}`}
                  onClick={() => setActiveTab('tv')}
                >
                  <i className="bi bi-tv me-1" />
                  TV Shows
                  {tvShows && tvShows.length > 0 && (
                    <span className="badge bg-primary ms-2">{tvShows.length}</span>
                  )}
                </button>
              </li>
            </ul>

            {activeTab === 'actors' && (
              <div style={{ marginTop: 20 }}>
                {actorsLoading && <LoadingSpinner text="Loading..." />}
                {actorsError && <ErrorAlert message="Failed to load actors. Please refresh the page." />}

                {actors && actors.length === 0 && (
                  <EmptyState
                    message="No favorite actors yet. Search for an actor and save them!"
                    icon="bi-heart"
                  />
                )}

                {actors && actors.length > 0 && (
                  <div className="row">
                    {actors.map((actor) => (
                      <FavoriteActorCard
                        key={actor._id}
                        actor={actor}
                        onEdit={handleEdit}
                        onDelete={(id, name) => setDeleteActorTarget({ id, name })}
                      />
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'movies' && (
              <div style={{ marginTop: 20 }}>
                {moviesLoading && <LoadingSpinner text="Loading movies..." />}
                {moviesError && <ErrorAlert message="Failed to load favorite movies." />}

                {movies && movies.length === 0 && (
                  <EmptyState
                    message="No favorite movies yet. Open any movie and click 'Save to Favorites'!"
                    icon="bi-film"
                  />
                )}

                {movies && movies.length > 0 && (
                  <div className="row">
                    {movies.map((movie) => (
                      <FavoriteMovieCard
                        key={movie._id}
                        movie={movie}
                        onDelete={(id, title) => setDeleteMovieTarget({ id, name: title })}
                        onView={() => {
                          const numId = parseInt(movie._id, 10);
                          if (!isNaN(numId)) setSelectedMovieId(numId);
                        }}
                      />
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'tv' && (
              <div style={{ marginTop: 20 }}>
                {tvLoading && <LoadingSpinner text="Loading TV shows..." />}
                {tvError && <ErrorAlert message="Failed to load favorite TV shows." />}

                {tvShows && tvShows.length === 0 && (
                  <EmptyState
                    message="No favorite TV shows yet. Browse TV Shows and click 'Save to Favorites'!"
                    icon="bi-tv"
                  />
                )}

                {tvShows && tvShows.length > 0 && (
                  <div className="row">
                    {tvShows.map((show) => (
                      <FavoriteTVCard
                        key={show._id}
                        show={show}
                        onDelete={(id, name) => setDeleteTVTarget({ id, name })}
                        onView={() => {
                          const numId = parseInt(show._id, 10);
                          if (!isNaN(numId)) setSelectedTVId(numId);
                        }}
                      />
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Actor modals */}
      {editTarget && (
        <EditActorModal
          show={editTarget !== null}
          actorName={editTarget.name}
          onClose={() => setEditTarget(null)}
          onSave={handleSaveEdit}
          loading={updateFavorite.isPending}
        />
      )}

      <ConfirmModal
        show={deleteActorTarget !== null}
        title="Confirm delete"
        body={
          <>
            Are you sure you want to delete actor{' '}
            <strong>{deleteActorTarget?.name}</strong>?
          </>
        }
        onConfirm={handleConfirmDeleteActor}
        onClose={() => setDeleteActorTarget(null)}
        confirmLabel="Delete"
        loading={deleteFavorite.isPending}
      />

      {/* Movie modals */}
      <ConfirmModal
        show={deleteMovieTarget !== null}
        title="Remove from favorites"
        body={
          <>
            Remove <strong>{deleteMovieTarget?.name}</strong> from your favorites?
          </>
        }
        onConfirm={handleConfirmDeleteMovie}
        onClose={() => setDeleteMovieTarget(null)}
        confirmLabel="Remove"
        loading={deleteMovie.isPending}
      />

      <MovieDetailModal
        movieId={selectedMovieId}
        onClose={() => setSelectedMovieId(null)}
        onNavigate={setSelectedMovieId}
      />

      {/* TV Show modals */}
      <ConfirmModal
        show={deleteTVTarget !== null}
        title="Remove from favorites"
        body={
          <>
            Remove <strong>{deleteTVTarget?.name}</strong> from your favorites?
          </>
        }
        onConfirm={handleConfirmDeleteTV}
        onClose={() => setDeleteTVTarget(null)}
        confirmLabel="Remove"
        loading={deleteTVShow.isPending}
      />

      <TVDetailModal
        tvId={selectedTVId}
        onClose={() => setSelectedTVId(null)}
        onNavigate={setSelectedTVId}
      />
    </>
  );
}
