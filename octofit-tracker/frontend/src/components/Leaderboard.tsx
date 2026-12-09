import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

type LeaderboardEntry = { teamName: string; totalPoints: number; rank: number };

export default function Leaderboard() {
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    getJson<{ leaderboard: LeaderboardEntry[] }>('/api/leaderboard')
      .then((data) => setLeaderboard(data.leaderboard))
      .catch((cause) => setError(cause instanceof Error ? cause.message : 'Unknown error'))
      .finally(() => setLoading(false));
  }, []);
  return (
    <>
      <CapabilityCard
        title="Leaderboard"
        description="Compare team point totals."
        loading={loading}
        emptyText={!loading && !error && leaderboard.length === 0 ? 'No leaderboard rankings available.' : undefined}
        error={error || undefined}
      />
      {!loading && !error && <ol>{leaderboard.map((entry) => (
        <li key={`${entry.teamName}-${entry.rank}`}>{entry.teamName}: {entry.totalPoints} points</li>
      ))}</ol>}
    </>
  );
}
