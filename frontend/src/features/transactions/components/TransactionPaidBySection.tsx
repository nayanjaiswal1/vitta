import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Check, ChevronRight, Search, Users } from 'lucide-react';
import { groupsApi } from '@services/api';
import { useAuthStore } from '@/stores/authStore';
import { useCurrency } from '@/hooks/useCurrency';
import { Button } from '@/components/ui/button';
import { AddParticipantForm } from './AddParticipantForm';
import { splitEqually } from '../utils/splitMath';

interface NewParticipant {
  key: string; // "new:<index>"
  name: string;
  email?: string;
  phone?: string;
}

export interface TransactionPaidByValue {
  mode: 'me' | 'split';
  groupId?: string;
  newGroup?: {
    name: string;
    participants: { displayName: string; email?: string; phone?: string }[];
  };
  paidByMemberId?: string;
  splits?: Record<string, number>;
}

interface TransactionPaidBySectionProps {
  amount: number;
  description?: string;
  onChange: (value: TransactionPaidByValue) => void;
}

/** "Paid by" picker for the new-transaction form: Me by default, or a recent/frequent group
 * or person picked from a quick carousel (search falls back to the full list). Picking a
 * group/person expands its members inline so the equal split is assigned right here, instead
 * of saving the transaction first and opening a separate split modal afterward. */
export function TransactionPaidBySection({
  amount,
  description,
  onChange,
}: TransactionPaidBySectionProps) {
  const currentUser = useAuthStore((state) => state.user);
  const { symbol } = useCurrency();

  const [selection, setSelection] = useState<'me' | string>('me'); // 'me' | groupId | 'new'
  // Collapsed to a single summary line by default (Splitwise-style) — expands into the
  // carousel/search/participant picker only once the user taps it.
  const [expanded, setExpanded] = useState(false);
  const [search, setSearch] = useState('');
  const [newParticipants, setNewParticipants] = useState<NewParticipant[]>([]);
  const [excludedKeys, setExcludedKeys] = useState<Set<string>>(new Set());
  const [paidBy, setPaidBy] = useState<string>('');

  // Recent/frequent groups float to the top; this same list backs the carousel and the search.
  const { data: groups } = useQuery({
    queryKey: ['groups', { sortByRecent: true }],
    queryFn: () => groupsApi.getAll({ sortByRecent: true }),
  });

  const { data: selectedGroup } = useQuery({
    queryKey: ['group', selection],
    queryFn: () => groupsApi.getOne(selection),
    enabled: selection !== 'me' && selection !== 'new',
  });

  const groupList = Array.isArray(groups) ? groups : [];
  const carouselGroups = groupList.slice(0, 8);
  const filteredGroups = search.trim()
    ? groupList.filter((g: any) => g.name?.toLowerCase().includes(search.trim().toLowerCase()))
    : [];

  const participants = useMemo(() => {
    const you = { key: currentUser?.id || 'self', name: 'You' };
    if (selection === 'new') return [you, ...newParticipants];
    if (selection !== 'me' && selectedGroup) {
      const members = (selectedGroup as any).members || [];
      return members.map((m: any) => ({
        key: m.userId === currentUser?.id ? currentUser?.id : m.id,
        name:
          m.userId === currentUser?.id
            ? 'You'
            : m.displayName ||
              m.externalName ||
              [m.user?.firstName, m.user?.lastName].filter(Boolean).join(' ') ||
              'Member',
      }));
    }
    return [];
  }, [selection, selectedGroup, newParticipants, currentUser?.id]);

  // Single source of truth for the emitted value — recomputes whenever the picked group's
  // members finish loading, instead of each handler emitting from a stale closure.
  useEffect(() => {
    if (selection === 'me') {
      onChange({ mode: 'me' });
      return;
    }
    const activeParticipants =
      selection === 'new'
        ? [{ key: currentUser?.id || 'self', name: 'You' }, ...newParticipants]
        : participants;
    const keys = activeParticipants.map((p) => p.key).filter((k) => !excludedKeys.has(k));
    onChange({
      mode: 'split',
      groupId: selection !== 'new' ? selection : undefined,
      newGroup:
        selection === 'new'
          ? {
              name: description || 'Split expense',
              participants: newParticipants.map((p) => ({
                displayName: p.name,
                email: p.email,
                phone: p.phone,
              })),
            }
          : undefined,
      paidByMemberId: paidBy || undefined,
      splits: keys.length > 0 ? splitEqually(amount, keys) : undefined,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selection, participants, excludedKeys, paidBy, newParticipants, amount, description]);

  const selectGroup = (groupId: string) => {
    setSelection(groupId);
    setExcludedKeys(new Set());
    setPaidBy(currentUser?.id || '');
  };

  const selectMe = () => setSelection('me');

  const selectNew = () => {
    setSelection('new');
    setExcludedKeys(new Set());
    setPaidBy(currentUser?.id || '');
  };

  const handleAddParticipant = (p: { name: string; email?: string; phone?: string }) => {
    setNewParticipants((prev) => [...prev, { key: `new:${prev.length}`, ...p }]);
  };

  const toggleParticipant = (key: string) => {
    setExcludedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const setPaidByKey = (key: string) => setPaidBy(key);

  const equalSplits = useMemo(() => {
    const keys = participants.map((p) => p.key).filter((k) => !excludedKeys.has(k));
    return splitEqually(amount, keys);
  }, [participants, excludedKeys, amount]);

  const summaryLabel = useMemo(() => {
    if (selection === 'me') return 'you, not split';
    if (selection === 'new') {
      return newParticipants.length
        ? `you and ${newParticipants.length} ${newParticipants.length === 1 ? 'person' : 'people'}, split equally`
        : 'you, new split';
    }
    const group = groupList.find((g: any) => g.id === selection) || selectedGroup;
    return group ? `you and split equally with ${(group as any).name}` : 'you, split equally';
  }, [selection, newParticipants, groupList, selectedGroup]);

  if (!expanded) {
    return (
      <button
        type="button"
        onClick={() => setExpanded(true)}
        className="flex w-full items-center justify-between rounded-lg border border-border px-3 py-2.5 text-sm hover:bg-muted/10"
      >
        <span>
          <span className="text-muted-foreground">Paid by </span>
          <span className="font-medium text-foreground">{summaryLabel}</span>
        </span>
        <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
      </button>
    );
  }

  return (
    <div className="space-y-3">
      <label className="block text-sm font-medium text-foreground">Paid by</label>

      <div className="flex gap-2 overflow-x-auto pb-1">
        <Button
          type="button"
          onClick={selectMe}
          variant={selection === 'me' ? 'secondary' : 'outline'}
          size="sm"
          className="shrink-0 gap-1.5"
        >
          {selection === 'me' && <Check className="h-3.5 w-3.5" />}
          Me
        </Button>
        {carouselGroups.map((g: any) => (
          <Button
            key={g.id}
            type="button"
            onClick={() => selectGroup(g.id)}
            variant={selection === g.id ? 'secondary' : 'outline'}
            size="sm"
            className="shrink-0 gap-1.5"
          >
            <Users className="h-3.5 w-3.5" />
            {g.name}
          </Button>
        ))}
        <Button
          type="button"
          onClick={selectNew}
          variant={selection === 'new' ? 'secondary' : 'outline'}
          size="sm"
          className="shrink-0"
        >
          + New split
        </Button>
      </div>

      {selection === 'me' ? null : (
        <>
          {selection !== 'new' && (
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search groups or people…"
                className="w-full rounded-lg border border-border py-2 pl-8 pr-3 text-sm"
              />
              {filteredGroups.length > 0 && (
                <div className="mt-1 max-h-40 overflow-y-auto rounded-lg border border-border">
                  {filteredGroups.map((g: any) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => {
                        selectGroup(g.id);
                        setSearch('');
                      }}
                      className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-muted/10"
                    >
                      <Users className="h-3.5 w-3.5 text-muted-foreground" />
                      {g.name}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {selection === 'new' && (
            <div className="space-y-2">
              <div className="flex flex-wrap gap-2">
                {newParticipants.map((p) => (
                  <span
                    key={p.key}
                    className="rounded-full border border-border bg-muted/5 px-3 py-1.5 text-sm"
                  >
                    {p.name}
                  </span>
                ))}
                <AddParticipantForm onAdd={handleAddParticipant} />
              </div>
            </div>
          )}

          {participants.length > 0 && (
            <div className="space-y-2 rounded-lg border border-border p-3">
              <div className="mb-1 flex items-center justify-between">
                <span className="text-xs font-medium text-muted-foreground">Split with</span>
                <span className="text-xs text-muted-foreground">
                  {participants.length - excludedKeys.size} of {participants.length} selected
                </span>
              </div>
              {participants.map((p) => (
                <div key={p.key} className="flex items-center gap-3 text-sm">
                  <button
                    type="button"
                    onClick={() => toggleParticipant(p.key)}
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded border-2 ${
                      excludedKeys.has(p.key)
                        ? 'border-border'
                        : 'border-primary bg-primary text-primary-foreground'
                    }`}
                  >
                    {!excludedKeys.has(p.key) && <Check className="h-3.5 w-3.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaidByKey(p.key)}
                    className={`flex-1 truncate text-left ${paidBy === p.key ? 'font-semibold text-primary' : 'text-foreground'}`}
                    title="Set as who paid"
                  >
                    {p.name}
                    {paidBy === p.key && ' (paid)'}
                  </button>
                  <span className="text-muted-foreground">
                    {excludedKeys.has(p.key)
                      ? '—'
                      : `${symbol ? symbol() : ''} ${(equalSplits[p.key] || 0).toFixed(2)}`}
                  </span>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
