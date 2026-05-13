"use client";

export interface ColDef<T> {
  label: string;
  key?: keyof T;
  render?: (row: T) => React.ReactNode;
  right?: boolean;
  width?: string;
}

interface TableProps<T> {
  cols: ColDef<T>[];
  rows: T[];
  onRow?: (index: number) => void;
  expandedRow?: number | null;
  renderExpanded?: (row: T) => React.ReactNode;
  keyFn?: (row: T, i: number) => string;
}

export function Table<T>({ cols, rows, onRow, expandedRow, renderExpanded, keyFn }: TableProps<T>) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="bg-slate-50 border-b border-slate-200">
            {cols.map((c, i) => (
              <th
                key={i}
                className="px-3 py-2.5 text-left text-xs font-semibold text-slate-500 whitespace-nowrap"
                style={{ textAlign: c.right ? "right" : "left", width: c.width }}
              >
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, ri) => {
            const isExpanded = expandedRow === ri;
            return (
              <>
                <tr
                  key={keyFn ? keyFn(row, ri) : ri}
                  onClick={() => onRow?.(ri)}
                  className={`border-b border-slate-100 transition-colors ${onRow ? "cursor-pointer hover:bg-slate-50" : ""} ${isExpanded ? "bg-slate-50" : ""}`}
                >
                  {cols.map((c, ci) => (
                    <td
                      key={ci}
                      className="px-3 py-2.5 text-xs text-slate-700 whitespace-nowrap"
                      style={{ textAlign: c.right ? "right" : "left" }}
                    >
                      {c.render ? c.render(row) : c.key ? String(row[c.key] ?? "") : null}
                    </td>
                  ))}
                </tr>
                {isExpanded && renderExpanded && (
                  <tr key={`exp-${ri}`} className="bg-slate-50 border-b border-slate-100">
                    <td colSpan={cols.length} className="px-6 py-3">
                      {renderExpanded(row)}
                    </td>
                  </tr>
                )}
              </>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
