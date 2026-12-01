import { useState, type MouseEvent } from "react";

const DEFAULT_COLLAPSE_THRESHOLD = 3;

interface SubjectChipsProps {
  subjects: string[];
  maxVisible?: number;
  onClick?: (e: MouseEvent<HTMLDivElement>) => void;
}

export function SubjectChips({
  subjects,
  maxVisible = DEFAULT_COLLAPSE_THRESHOLD,
  onClick,
}: SubjectChipsProps) {
  const [expanded, setExpanded] = useState(false);

  if (subjects.length === 0) {
    return <span className="muted small">—</span>;
  }

  const needsFold = subjects.length > maxVisible;
  const visible = needsFold && !expanded ? subjects.slice(0, maxVisible) : subjects;
  const hiddenCount = subjects.length - maxVisible;

  return (
    <div
      style={{ display: "flex", flexWrap: "wrap", gap: 4, alignItems: "center" }}
      onClick={onClick}
    >
      {visible.map((sub) => (
        <code
          key={sub}
          className="chip"
          style={{
            fontSize: 11,
            padding: "2px 7px",
            borderRadius: 4,
            whiteSpace: "nowrap",
            maxWidth: 220,
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
          title={sub}
        >
          {sub}
        </code>
      ))}
      {needsFold && (
        <button
          type="button"
          className="btn small"
          style={{ fontSize: 11, padding: "2px 8px", lineHeight: 1.4 }}
          title={expanded ? "Show fewer subjects" : `Show all ${subjects.length} subjects`}
          onClick={(e) => {
            e.stopPropagation();
            setExpanded((v) => !v);
          }}
        >
          {expanded ? "▲ less" : `+${hiddenCount} more`}
        </button>
      )}
    </div>
  );
}

export default SubjectChips;
