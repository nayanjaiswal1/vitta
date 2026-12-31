import { useState } from 'react';
import { Plus, UserPlus } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/design-system';

interface AddParticipantFormProps {
  onAdd: (participant: { name: string; email?: string; phone?: string }) => void;
}

/** Inline "add a person not yet in the app" mini-form: a toggle button that expands into
 * name/email/phone inputs. Shared by anything that lets a user build an ad-hoc split group. */
export function AddParticipantForm({ onAdd }: AddParticipantFormProps) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');

  const handleAdd = () => {
    if (!name.trim()) {
      toast.error('Enter a name');
      return;
    }
    onAdd({
      name: name.trim(),
      email: email.trim() || undefined,
      phone: phone.trim() || undefined,
    });
    setName('');
    setEmail('');
    setPhone('');
    setOpen(false);
  };

  if (!open) {
    return (
      <Button
        type="button"
        onClick={() => setOpen(true)}
        variant="outline"
        size="sm"
        className="gap-1"
      >
        <UserPlus className="h-3.5 w-3.5" />
        Add person
      </Button>
    );
  }

  return (
    <div className="flex flex-wrap items-end gap-2 rounded-lg border border-border p-3">
      <input
        aria-label="Name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Name"
        autoFocus
        className="min-w-[120px] flex-1 rounded-md border border-border px-2 py-1.5 text-sm"
      />
      <input
        aria-label="Email (optional)"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="Email (optional)"
        className="min-w-[140px] flex-1 rounded-md border border-border px-2 py-1.5 text-sm"
      />
      <input
        aria-label="Phone (optional)"
        value={phone}
        onChange={(e) => setPhone(e.target.value)}
        placeholder="Phone (optional)"
        className="min-w-[120px] flex-1 rounded-md border border-border px-2 py-1.5 text-sm"
      />
      <Button type="button" onClick={handleAdd} size="sm" className="gap-1">
        <Plus className="h-3.5 w-3.5" />
        Add
      </Button>
    </div>
  );
}
