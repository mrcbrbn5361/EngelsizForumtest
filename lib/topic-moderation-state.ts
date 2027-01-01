/** Exact existing topic flag values; NULL is a legacy state, not false in SQL. */
export type TopicModerationFlags={is_pinned:boolean|null;is_locked:boolean|null};
export const isTopicFlag=(value:unknown):value is boolean|null=>value===null||typeof value==='boolean';
export function topicFlagsKnown(row:{is_pinned?:unknown;is_locked?:unknown}):row is TopicModerationFlags{
 return isTopicFlag(row.is_pinned)&&isTopicFlag(row.is_locked);
}
