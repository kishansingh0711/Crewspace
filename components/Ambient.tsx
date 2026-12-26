// Quiet movement behind the page: stars that twinkle at night, slow dust motes by day. Pure CSS.
export default function Ambient() {
  return (
    <div className="ambient" aria-hidden>
      {Array.from({ length: 34 }, (_, i) => (
        <i key={i} style={{ left: `${(i * 61.8) % 100}%`, top: `${(i * 37.3 + 5) % 100}%`, width: 2 + (i % 5 === 0 ? 1 : 0), height: 2 + (i % 5 === 0 ? 1 : 0), ["--d" as string]: `${3 + (i % 7)}s`, ["--w" as string]: `${-(i % 11)}s` }} />
      ))}
    </div>
  );
}
