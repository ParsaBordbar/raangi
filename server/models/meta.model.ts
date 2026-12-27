import { all, count } from '../services/db.service.js';
import { listCreators, type CreatorSummary } from './user.model.js';

export interface TagSummary {
  tag: string;
  count: number;
}

export interface Meta {
  stats: { colors: number; palettes: number; creators: number };
  colorTags: TagSummary[];
  paletteTags: TagSummary[];
  creators: CreatorSummary[];
}

function tagCounts(table: 'colors' | 'palettes'): TagSummary[] {
  return all<TagSummary>(
    'SELECT value AS tag,count(*) AS count FROM ' +
      table +
      ',json_each(tags) GROUP BY value ORDER BY count DESC,tag'
  );
}

export function getMeta(): Meta {
  return {
    stats: {
      colors: count('colors'),
      palettes: count('palettes'),
      creators: count('users'),
    },
    colorTags: tagCounts('colors'),
    paletteTags: tagCounts('palettes'),
    creators: listCreators(),
  };
}
