import { count, db, run } from '../services/db.service.js';

export function toggleLike(
  kind: 'color' | 'palette',
  itemId: number,
  userId: number
): { liked: boolean; likes: number } {
  const likesTable = kind + '_likes';
  const field = kind + '_id';

  db.exec('BEGIN IMMEDIATE');
  try {
    const removed = run(
      'DELETE FROM ' + likesTable + ' WHERE ' + field + '=? AND user_id=?',
      itemId,
      userId
    ).changes;
    const liked = !removed;
    if (liked) {
      run(
        'INSERT INTO ' + likesTable + '(' + field + ',user_id,created_at) VALUES (?,?,?)',
        itemId,
        userId,
        new Date().toISOString()
      );
    }
    const likes = count(likesTable + ' WHERE ' + field + '=?', itemId);
    db.exec('COMMIT');
    return { liked, likes };
  } catch (error) {
    if (db.isTransaction) db.exec('ROLLBACK');
    throw error;
  }
}
