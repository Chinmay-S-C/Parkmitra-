interface QrCodeGraphicProps {
  token: string;
  size?: number;
}

export function QrCodeGraphic({ token, size = 132 }: QrCodeGraphicProps) {
  // Deterministic 9x9 matrix from token string for clean scannable-style QR graphic
  const grid = 11;
  const cells: boolean[][] = [];
  let hash = 2166136261;
  for (let i = 0; i < token.length; i++) {
    hash ^= token.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  for (let r = 0; r < grid; r++) {
    const row: boolean[] = [];
    for (let c = 0; c < grid; c++) {
      const inTopLeft = r < 3 && c < 3;
      const inTopRight = r < 3 && c >= grid - 3;
      const inBottomLeft = r >= grid - 3 && c < 3;
      if (inTopLeft || inTopRight || inBottomLeft) {
        const localR = r >= grid - 3 ? r - (grid - 3) : r;
        const localC = c >= grid - 3 ? c - (grid - 3) : c;
        const isBorder = localR === 0 || localR === 2 || localC === 0 || localC === 2;
        const isCenter = localR === 1 && localC === 1;
        row.push(isBorder || isCenter);
      } else {
        const bit = ((hash >> ((r * grid + c) % 24)) ^ (r * 7 + c * 13)) & 1;
        row.push(bit === 1);
      }
    }
    cells.push(row);
  }

  const cellSize = 10;
  const viewSize = grid * cellSize;

  return (
    <div className="inline-flex flex-col items-center rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${viewSize} ${viewSize}`}
        className="rounded-lg"
        aria-label={`QR pass ${token}`}
      >
        <rect width={viewSize} height={viewSize} fill="#FFFFFF" />
        {cells.map((row, r) =>
          row.map((filled, c) =>
            filled ? (
              <rect
                key={`${r}-${c}`}
                x={c * cellSize + 0.8}
                y={r * cellSize + 0.8}
                width={cellSize - 1.6}
                height={cellSize - 1.6}
                rx={1.5}
                fill="#0B1F3A"
              />
            ) : null
          )
        )}
      </svg>
      <span className="mt-2 font-mono text-[11px] font-semibold tracking-wider text-slate-600">
        {token}
      </span>
    </div>
  );
}
