import { useFormContext, Controller } from 'react-hook-form';
import { Users, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface Member {
  id: string;
  userId?: string;
  user?: { firstName: string; lastName: string };
  isExternalContact?: boolean;
  externalName?: string;
}

interface MemberSelectorProps {
  name: string;
  members: Member[];
  label?: string;
  required?: boolean;
}

export function MemberSelector({
  name,
  members,
  label = 'Select Member',
  required,
}: MemberSelectorProps) {
  const {
    control,
    formState: { errors },
    setValue,
    watch,
  } = useFormContext();
  const selectedValue = watch(name);

  const getMemberName = (member: Member) => {
    if (member.isExternalContact) {
      return member.externalName || 'External Contact';
    }
    return member.user ? `${member.user.firstName} ${member.user.lastName}` : 'You';
  };

  return (
    <div>
      <label className="mb-2 block text-sm font-medium text-foreground">
        {label} {required && <span className="text-destructive">*</span>}
      </label>
      <Controller
        name={name}
        control={control}
        rules={{ required }}
        render={() => (
          <div className="space-y-2">
            {members.map((member) => {
              const memberId = member.userId || member.id;
              const isSelected = selectedValue === memberId;

              return (
                <Button
                  key={memberId}
                  type="button"
                  variant="ghost"
                  onClick={() => setValue(name, memberId, { shouldValidate: true })}
                  className={`flex w-full items-center gap-3 rounded-lg border p-3 text-left transition-colors h-auto ${
                    isSelected
                      ? 'border-primary bg-primary/5'
                      : 'border-border bg-card hover:bg-accent/50'
                  }`}
                >
                  <div
                    className={`flex h-8 w-8 items-center justify-center rounded-full ${
                      isSelected ? 'bg-primary/20' : 'bg-muted'
                    }`}
                  >
                    <Users className="h-4 w-4" />
                  </div>
                  <span className="flex-1 text-sm font-medium">{getMemberName(member)}</span>
                  {isSelected && <Check className="h-4 w-4 text-primary" />}
                </Button>
              );
            })}
          </div>
        )}
      />
      {errors[name] && (
        <p className="mt-1 text-sm text-destructive">{errors[name]?.message as string}</p>
      )}
    </div>
  );
}
