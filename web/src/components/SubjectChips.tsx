import { useState, type ReactElement } from "react";

// Threshold for when to show the fold button
const CHIP_COLLAPSE_THRESHOLD = 3;

export interface SubjectGroup {
  name: string;
  subjects: string[];
}

interface SubjectChipsProps {
  subjects: string[];
  expanded?: boolean; // null = auto, true = always expanded, false = always collapsed
  onToggle?: (groupName: string) => void;
  onSelectSubject?: (subject: string, groupName: string | null) => void;
  selectedSubject?: string | null; // for highlighting the currently selected subject
}

// Group subjects by prefix (e.g., "orders.>" → "orders", "$KV.feature-flags.>" → "$KV.feature-flags")
function groupSubjects(subjects: string[]): SubjectGroup[] {
  const groups = new Map<string, string[]>();

  for (const subject of subjects) {
    // Find the prefix by removing wildcards
    const parts = subject.split(".");
    
    if (parts.includes("*") || parts.includes(">")) {
      // Has wildcards - use all non-wildcard parts as prefix
      const prefix = parts.filter(p => p !== "*" && p !== ">").join(".");
      if (prefix) {
        const key = prefix === "" ? "__root__" : prefix;
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key)!.push(subject);
      } else {
        // No prefix parts found, use subject itself as group name
        groups.set(subject, [subject]);
      }
    } else {
      // No wildcards - use subject itself as group name
      groups.set(subject, [subject]);
    }
  }

  // Convert to array and sort by group name
  return Array.from(groups.entries())
    .map(([name, subjects]) => ({ name, subjects }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

interface SubjectChipProps {
  subject: string;
  isLastInGroup?: boolean;
}

function SubjectChip({ subject, isLastInGroup }: SubjectChipProps) {
  return (
    <code
      key={subject}
      className="chip"
      style={{
        fontSize: 12,
        padding: "4px 8px",
        borderRadius: 6,
        whiteSpace: "nowrap",
        maxWidth: 200,
        overflow: "hidden",
        textOverflow: "ellipsis",
      }}
      title={subject}
    >
      {subject}
    </code>
  );
}

interface GroupHeaderProps {
  groupName: string;
  subjectCount: number;
  isExpanded?: boolean;
  showLessHint?: boolean;
  onClick?: (e: React.MouseEvent) => void;
}

function GroupHeader({ groupName, subjectCount, isExpanded = false, showLessHint = false, onClick }: GroupHeaderProps) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: "8px",
        cursor: onClick ? "pointer" : "default",
        padding: "6px 8px",
        borderRadius: 6,
        marginBottom: "4px",
        backgroundColor: isExpanded 
          ? (onClick ? "rgba(255,255,255,0.1)" : "var(--surface)")
          : (onClick ? "" : "transparent"),
        border: onClick && !isExpanded 
          ? `1px solid ${selectedSubject === groupName ? "var(--accent)" : "var(--border)"}`
          : "none",
        transition: "all 0.15s ease",
      }}
      onClick={onClick}
    >
      <span style={{ 
        fontWeight: 600, 
        color: selectedSubject === groupName ? "var(--accent)" : "",
      }}>
        {groupName}
      </span>
      
      <span className="muted small">({subjectCount})</span>
      
      {showLessHint && (
        <span className="muted small">▼</span>
      )}
    </div>
  );
}

export function SubjectChips({ subjects, expanded = null, onToggle, onSelectSubject, selectedSubject }: SubjectChipsProps): ReactElement {
  const groups = groupSubjects(subjects);

  if (subjects.length === 0) {
    return <span className="muted small">—</span>;
  }

  // If expanded is explicitly set (true/false), use it. Otherwise, auto-collapse if more than threshold
  const isExpanded = expanded === true || (expanded === null && groups.length > CHIP_COLLAPSE_THRESHOLD);

  const renderGroup = (group: SubjectGroup, index: number) => {
    // Determine if this group should be expanded or collapsed
    const isGroupExpanded = 
      (expanded === true && index < groups.length) || // always expanded mode
      (expanded === false && !isGroupExpanded); // auto-collapse mode: already collapsed

    const groupSubjectCount = isGroupExpanded ? group.subjects.length : 
      Math.min(group.subjects.length, CHIP_COLLAPSE_THRESHOLD + (index === groups.length - 1 ? 0 : 1));

    const showLessHint = isGroupExpanded && group.subjects.length > CHIP_COLLAPSE_THRESHOLD;
    const canExpand = !isGroupExpanded && group.subjects.length > 1;

    return (
      <div key={group.name} style={{ marginBottom: "2px" }}>
        {/* Group header - clickable to toggle expansion */}
        <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
          <span 
            className="chip"
            style={{
              fontSize: 12,
              padding: "4px 8px",
              borderRadius: 6,
              backgroundColor: selectedSubject === group.name 
                ? "rgba(0, 184, 255, 0.15)"
                : "transparent",
              color: selectedSubject === group.name ? "var(--accent)" : "",
              fontWeight: 600,
              border: selectedSubject === group.name 
                ? `1px solid var(--accent)`
                : "none",
              transition: "all 0.15s ease",
            }}
            onClick={(e) => {
              e.stopPropagation();
              onToggle?.(group.name);
            }}
          >
            {group.name}
          </span>

          {/* Show less button when group is expanded */}
          {showLessHint && (
            <button
              className="btn small"
              style={{ 
                fontSize: 12, 
                padding: "3px 6px",
                lineHeight: 1.4,
              }}
              onClick={(e) => {
                e.stopPropagation();
                onToggle?.(group.name);
              }}
            >
              ▲ less ({group.subjects.length})
            </button>
          )}

          {/* Expand button when group is collapsed */}
          {canExpand && (
            <button
              className="btn small"
              style={{ 
                fontSize: 12, 
                padding: "3px 6px",
                color: selectedSubject === group.name ? "var(--accent)" : "",
              }}
              onClick={(e) => {
                e.stopPropagation();
                onToggle?.(group.name);
              }}
            >
              ▼ expand
            </button>
          )}
        </div>

        {/* Subject chips in the group */}
        <div style={{ display: "flex", flexWrap: "wrap", gap: "4px", marginTop: "2px" }}>
          {isGroupExpanded ? group.subjects.slice(0, group.subjects.length).map((sub) => (
            <SubjectChip 
              key={sub} 
              subject={sub}
              isLastInGroup={index === groups.length - 1 && sub === group.subjects[group.subjects.length - 1]}
            />
          )) : (
            // Show only first chip in collapsed state, or last chip if we're at the boundary
            <SubjectChip 
              subject={group.subjects[0]}
              isLastInGroup={index === groups.length - 1 && group.subjects.length <= CHIP_COLLAPSE_THRESHOLD}
            />
          )}
        </div>

        {/* "more" indicator for collapsed groups */}
        {!isGroupExpanded && group.subjects.length > 1 && (
          <div style={{ display: "flex", alignItems: "center", gap: "4px", marginTop: "2px" }}>
            <span className="muted small">+{group.subjects.length - 1} more</span>
            <button
              className="btn small"
              style={{ fontSize: 12, padding: "3px 6px" }}
              onClick={(e) => {
                e.stopPropagation();
                onToggle?.(group.name);
              }}
            >
              expand
            </button>
          </div>
        )}
      </div>
    );
  };

  return (
    <div style={{ display: "flex", flexDirection: "column" }}>
      {groups.map((group, index) => renderGroup(group, index))}
    </div>
  );
}

export default SubjectChips;