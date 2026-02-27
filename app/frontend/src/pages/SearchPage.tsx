import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import ActorCard from '@/components/actors/ActorCard';
import LoadingSpinner from '@/components/shared/LoadingSpinner';
import ErrorAlert from '@/components/shared/ErrorAlert';
import { useSearchActor, useAddFavorite } from '@/hooks/useActors';
import type { Actor } from '@/types';

export default function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [inputValue, setInputValue] = useState(searchParams.get('q') ?? '');
  const [query, setQuery] = useState(searchParams.get('q') ?? '');
  const [saveStatus, setSaveStatus] = useState<'idle' | 'loading' | 'saved' | 'exists' | 'error'>('idle');

  const { data: actor, isLoading, error } = useSearchActor(query);
  const addFavorite = useAddFavorite();

  useEffect(() => {
    const q = searchParams.get('q');
    if (q && q !== query) {
      setInputValue(q);
      setQuery(q);
    }
  }, [searchParams]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = inputValue.trim();
    if (!trimmed) return;
    setSaveStatus('idle');
    setQuery(trimmed);
    setSearchParams({ q: trimmed });
  };

  const handleSaveFavorite = async (a: Actor) => {
    setSaveStatus('loading');
    try {
      await addFavorite.mutateAsync({ actorId: a.id, name: a.name });
      setSaveStatus('saved');
      toast.success(`${a.name} added to favorites!`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.toLowerCase().includes('already exists') || msg.includes('409')) {
        setSaveStatus('exists');
      } else {
        setSaveStatus('error');
        toast.error('Failed to save actor.');
      }
    }
  };

  return (
    <section className="section dashboard">
      <div className="row">
        <div className="col-lg-2" />
        <div className="col-lg-8">
          <div className="row">
            <div className="search-bar">
              <p style={{ fontSize: 25 }}>
                Search your favorite actor by name and get their movie catalog and credit.
              </p>
            </div>

            <div style={{ marginTop: 50 }} className="search-bar">
              <form className="search-form d-flex align-items-center" onSubmit={handleSubmit}>
                <input
                  type="text"
                  className="form-control"
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  placeholder="Search by actor name"
                />
                <button type="submit" className="btn btn-primary ms-2">
                  <i className="bi bi-search" />
                </button>
              </form>
            </div>

            {isLoading && (
              <div style={{ marginTop: 70 }}>
                <LoadingSpinner text="Searching..." />
              </div>
            )}

            {error && (
              <div style={{ marginTop: 70 }}>
                <ErrorAlert message={error.message} />
              </div>
            )}

            {actor && !isLoading && (
              <div style={{ marginTop: 70 }}>
                <ActorCard
                  actor={actor}
                  onSaveFavorite={handleSaveFavorite}
                  saveStatus={saveStatus}
                />
              </div>
            )}
          </div>
        </div>
        <div className="col-lg-2" />
      </div>
    </section>
  );
}
