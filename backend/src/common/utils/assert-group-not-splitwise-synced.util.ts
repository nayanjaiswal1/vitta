import { ForbiddenException } from '@nestjs/common';

/**
 * Phase 1 Splitwise sync is pull-only: a group/expense pulled in from Splitwise must not be
 * edited locally (edits would be silently overwritten by the next sync, or drift the two
 * systems apart). Call this at the top of every group/entry mutation path — create/update/
 * delete entry, settle up, split/unsplit, edit group — before doing any writes.
 */
export function assertGroupNotSplitwiseSynced(group: { splitwiseId?: string | null }): void {
  if (group.splitwiseId) {
    throw new ForbiddenException(
      'This group is synced from Splitwise and is read-only. Make changes in Splitwise instead.',
    );
  }
}
