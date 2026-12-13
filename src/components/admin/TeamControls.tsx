'use client';

import { Loader2, UserMinus, UserPlus } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { confirmDialog, toast } from '@/lib/toast';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { TEAM_ROLE_INFO as ROLE_INFO } from '@/lib/labels';
import { cn } from '@/lib/utils';
import { addTeamMember, changeTeamRole, removeTeamMember } from '@/server/actions/admin-team';
import { FieldError, selectClass } from './fields';

type StaffRole = keyof typeof ROLE_INFO;

export const AddTeamMember = () => {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<StaffRole>('OPERATOR');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, start] = useTransition();

  const onOpenChange = (next: boolean) => {
    setOpen(next);
    if (next) {
      setEmail('');
      setRole('OPERATOR');
      setErrors({});
    }
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    start(async () => {
      const result = await addTeamMember({ email, role });
      if (!result.ok) {
        setErrors(result.fieldErrors ?? {});
        return void toast.error(result.error);
      }
      toast.success(`${result.name} ya tiene acceso al panel`);
      setOpen(false);
      router.refresh();
    });
  };

  return (
    <>
      <Button type="button" variant="ink" size="lg" onClick={() => onOpenChange(true)}>
        <UserPlus /> Agregar persona
      </Button>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-heading text-xl">Dar acceso al panel</DialogTitle>
            <DialogDescription>
              La persona debe crear primero su cuenta en la tienda con su correo. Después escribe ese correo aquí.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={submit} noValidate className="space-y-4">
            <div>
              <Label htmlFor="tm-email">Correo de su cuenta</Label>
              <Input id="tm-email" type="email" autoComplete="off" value={email} onChange={e => setEmail(e.target.value)} className="mt-1 bg-white!" />
              <FieldError message={errors.email} />
            </div>
            <fieldset>
              <legend className="text-sm font-medium">Rol</legend>
              <div className="mt-1 space-y-2">
                {(Object.keys(ROLE_INFO) as StaffRole[]).map(r => (
                  <label
                    key={r}
                    className={cn(
                      'block cursor-pointer rounded-lg border bg-white px-3 py-2 text-sm has-focus-visible:ring-3 has-focus-visible:ring-ring/50',
                      role === r ? 'border-rm-navy ring-1 ring-rm-navy' : 'hover:border-rm-navy/40',
                    )}
                  >
                    <input type="radio" name="tm-role" value={r} checked={role === r} onChange={() => setRole(r)} className="sr-only" />
                    <span className="font-medium">{ROLE_INFO[r].title}</span>
                    <span className="block text-xs text-muted-foreground">{ROLE_INFO[r].hint}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" variant="ink" disabled={saving || !email}>
                {saving && <Loader2 className="animate-spin" />} Dar acceso
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
};

export const TeamMemberActions = ({ userId, name, role }: { userId: string; name: string; role: StaffRole }) => {
  const router = useRouter();
  const [pending, start] = useTransition();

  const run = (action: () => Promise<{ ok: boolean; error?: string }>, success: string) =>
    start(async () => {
      const result = await action();
      if (!result.ok) {
        toast.error(result.error ?? 'No se pudo completar');
        return router.refresh();
      }
      toast.success(success);
      router.refresh();
    });

  return (
    <div className="flex items-center justify-end gap-2">
      <select
        aria-label={`Rol de ${name}`}
        className={cn(selectClass, 'mt-0 h-8 w-auto')}
        value={role}
        disabled={pending}
        onChange={async e => {
          const next = e.target.value as StaffRole;
          if (!(await confirmDialog(`¿Cambiar a ${name} a ${ROLE_INFO[next].title}? Tendrá que volver a iniciar sesión.`))) return;
          run(() => changeTeamRole(userId, next), `${name} ahora es ${ROLE_INFO[next].title.toLowerCase()}`);
        }}
      >
        {(Object.keys(ROLE_INFO) as StaffRole[]).map(r => (
          <option key={r} value={r}>
            {ROLE_INFO[r].title}
          </option>
        ))}
      </select>
      <Button
        type="button"
        size="icon-sm"
        variant="ghost"
        className="text-destructive"
        disabled={pending}
        aria-label={`Quitar acceso a ${name}`}
        onClick={async () => {
          if (!(await confirmDialog(`¿Quitarle el acceso al panel a ${name}? Conservará su cuenta de clienta.`))) return;
          run(() => removeTeamMember(userId), `${name} ya no tiene acceso al panel`);
        }}
      >
        {pending ? <Loader2 className="animate-spin" /> : <UserMinus />}
      </Button>
    </div>
  );
};
