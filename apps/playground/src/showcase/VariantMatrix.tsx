import type { ReactNode } from "react";

export type VariantMatrixRow = {
  /** Row label — a variant name, size, state or composition. */
  label: string;
  /** Optional second line clarifying the row. */
  hint?: string;
  /** One cell per column, in the same order as `columns`. */
  cells: readonly ReactNode[];
};

export type VariantMatrixProps = {
  /** Column headers — usually the values of one variant axis. */
  columns: readonly string[];
  rows: readonly VariantMatrixRow[];
  /** Accessible description of the matrix. */
  caption?: string;
  /** Extra class on the outer shell (e.g. to widen a card). */
  className?: string;
  /** Minimum table width before horizontal scrolling engages. */
  minWidth?: number;
};

/**
 * A scannable row × column matrix for component variants.
 *
 * The table keeps the row-label column pinned while the value columns scroll
 * horizontally on narrow screens. All chrome resolves through Studio CSS
 * classes — no Tailwind utilities.
 */
export function VariantMatrix({
  columns,
  rows,
  caption,
  className,
  minWidth,
}: VariantMatrixProps) {
  return (
    <div className={className ? `studio-matrix ${className}` : "studio-matrix"}>
      <div className="studio-matrix__scroll">
        <table
          className="studio-matrix__table"
          style={minWidth ? { minWidth } : undefined}
        >
          {caption ? (
            <caption className="studio-matrix__caption">{caption}</caption>
          ) : null}
          <thead>
            <tr>
              <th scope="col" className="studio-matrix__corner">
                <span className="studio-sr-only">Variant</span>
              </th>
              {columns.map((column, index) => (
                <th
                  key={`${column}-${index}`}
                  scope="col"
                  className="studio-matrix__colhead"
                >
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, rowIndex) => (
              <tr key={`${row.label}-${rowIndex}`}>
                <th scope="row" className="studio-matrix__rowhead">
                  <span className="studio-matrix__rowlabel">{row.label}</span>
                  {row.hint ? (
                    <span className="studio-matrix__rowhint">{row.hint}</span>
                  ) : null}
                </th>
                {row.cells.map((cell, cellIndex) => (
                  <td
                    key={`${row.label}-${cellIndex}`}
                    className="studio-matrix__cell"
                  >
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
