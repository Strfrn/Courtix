"use client";

import React from "react";

// Deterministic visual QR matrix generated from ticket/booking code for demo & verification
function buildQrGrid(seedText: string, size = 21): boolean[][] {
  let h = 2166136261;
  for (let i = 0; i < seedText.length; i++) {
    h ^= seedText.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }

  const grid: boolean[][] = Array.from({ length: size }, () =>
    Array.from({ length: size }, () => false)
  );

  const drawFinder = (r0: number, c0: number) => {
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 7; c++) {
        const border = r === 0 || r === 6 || c === 0 || c === 6;
        const inner = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        grid[r0 + r][c0 + c] = border || inner;
      }
    }
  };

  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const inTopLeft = r < 8 && c < 8;
      const inTopRight = r < 8 && c >= size - 8;
      const inBottomLeft = r >= size - 8 && c < 8;
      if (inTopLeft || inTopRight || inBottomLeft) continue;

      h ^= (r * 31 + c * 17 + 7) & 0xff;
      h = Math.imul(h, 16777619);
      grid[r][c] = (h >>> 0) % 2 === 0;
    }
  }
  return grid;
}

export function QrCodeSvg({
  value,
  size = 128,
}: {
  value: string;
  size?: number;
}) {
  const modules = 21;
  const grid = buildQrGrid(value, modules);

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${modules + 2} ${modules + 2}`}
      className="rounded-lg border border-slate-200 bg-white p-1"
      aria-label={`QR Code untuk ${value}`}
    >
      <rect width={modules + 2} height={modules + 2} fill="#FFFFFF" />
      {grid.map((row, r) =>
        row.map((filled, c) =>
          filled ? (
            <rect
              key={`${r}-${c}`}
              x={c + 1}
              y={r + 1}
              width={1}
              height={1}
              fill="#1B365D"
            />
          ) : null
        )
      )}
    </svg>
  );
}
