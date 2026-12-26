interface DimensionDef {
  id: string;
  index: string;
  title: string;
  detail: string;
  start: number;
  end: number;
}

export const IDENTITY_DIMENSIONS: DimensionDef[] = [
  {
    id: 'phantom',
    index: '01',
    title: 'The Phantom',
    detail: 'Composed presence behind the unseen craft.',
    start: 0.08,
    end: 0.145,
  },
  {
    id: 'engineer',
    index: '02',
    title: 'The Engineer',
    detail: 'Backend · AI integration · Cloud infrastructure · System architecture.',
    start: 0.155,
    end: 0.275,
  },
  {
    id: 'innovator',
    index: '03',
    title: 'The Innovator',
    detail: 'Real-time platforms, traffic intelligence, cybersecurity & offline AI.',
    start: 0.415,
    end: 0.46,
  },
  {
    id: 'individual',
    index: '04',
    title: 'The Individual',
    detail: 'Discipline · Leadership · NCC · Martial arts · Music · Yoga · International scouting.',
    start: 0.74,
    end: 0.78,
  },
];

interface IdentityBeatProps {
  progress: number;
}

export function IdentityBeat({ progress }: IdentityBeatProps) {
  const active = IDENTITY_DIMENSIONS.find((d) => progress >= d.start && progress <= d.end);
  if (!active) return null;

  return (
    <aside className="identity-beat" key={active.id} aria-hidden="true">
      <div className="identity-beat-head">
        <span className="identity-beat-idx">{active.index}</span>
        <span className="identity-beat-title">{active.title}</span>
      </div>
      <p className="identity-beat-detail">{active.detail}</p>
    </aside>
  );
}
