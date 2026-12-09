import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

type Workout = { title: string; reason: string; focus?: string };

export default function Workouts() {
  const [suggestions, setSuggestions] = useState<Workout[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    const email = encodeURIComponent('mona@example.com');
    getJson<{ suggestions: Workout[] }>(`/api/workouts/suggestions/${email}`)
      .then((data) => setSuggestions(data.suggestions))
      .catch((cause) => setError(cause instanceof Error ? cause.message : 'Unknown error'))
      .finally(() => setLoading(false));
  }, []);
  return (
    <>
      <CapabilityCard
        title="Workout suggestions"
        description="Recommend workouts from activity patterns."
        loading={loading}
        emptyText={!loading && !error && suggestions.length === 0 ? 'No workout suggestions available.' : undefined}
        error={error || undefined}
      />
      {!loading && !error && <ul>{suggestions.map((workout, index) => (
        <li key={`${workout.title}-${index}`}><strong>{workout.title}</strong>{workout.reason ? ` - ${workout.reason}` : ''}</li>
      ))}</ul>}
    </>
  );
}
