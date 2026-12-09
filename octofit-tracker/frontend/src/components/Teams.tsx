import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

type Team = { name: string; mascot: string; members: string[] };

export default function Teams() {
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    getJson<{ teams: Team[] }>('/api/teams')
      .then((data) => setTeams(data.teams))
      .catch((cause) => setError(cause instanceof Error ? cause.message : 'Unknown error'))
      .finally(() => setLoading(false));
  }, []);
  return (
    <>
      <CapabilityCard
        title="Teams"
        description="Manage teams and members."
        loading={loading}
        emptyText={!loading && !error && teams.length === 0 ? 'No teams available.' : undefined}
        error={error || undefined}
      />
      {!loading && !error && teams.map((team, index) => (
        <article key={`${team.name}-${index}`}><h2>{team.name}</h2><p>Mascot: {team.mascot}</p>{team.members?.length > 0 && <p>Members: {team.members.join(', ')}</p>}</article>
      ))}
    </>
  );
}
