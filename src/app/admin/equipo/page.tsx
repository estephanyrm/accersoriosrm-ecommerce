import type { Metadata } from 'next';
import { tableHeadClass, thClass } from '@/components/admin/table-styles';
import { PageHeader, StatusBadge } from '@/components/admin/PageHeader';
import { AddTeamMember, TeamMemberActions } from '@/components/admin/TeamControls';
import { Role } from '@/generated/prisma/client';
import { formatDate } from '@/lib/format';
import { TEAM_ROLE_INFO as ROLE_INFO } from '@/lib/labels';
import { db } from '@/server/db';
import { requireStaff } from '@/server/session';

export const metadata: Metadata = { title: 'Equipo' };

export default async function TeamPage() {
  const { user: me } = await requireStaff([Role.SUPER_ADMIN], '/admin/equipo');
  const members = await db.user.findMany({
    where: { role: { in: [Role.SUPER_ADMIN, Role.OPERATOR] } },
    orderBy: [{ role: 'asc' }, { createdAt: 'asc' }],
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      createdAt: true,
      sessions: { orderBy: { updatedAt: 'desc' }, take: 1, select: { updatedAt: true } },
    },
  });

  return (
    <>
      <PageHeader title="Equipo" description="Personas con acceso al panel y lo que puede hacer cada una." actions={<AddTeamMember />} />
      <div className="space-y-6 p-6 lg:p-10">
        <div className="overflow-x-auto rounded-xl border bg-white">
          <table className="w-full text-sm">
            <thead className={tableHeadClass}>
              <tr>
                <th className={thClass}>Persona</th>
                <th className={thClass}>Último ingreso</th>
                <th className={`${thClass} text-right`}>Rol</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {members.map(m => {
                const role = m.role as keyof typeof ROLE_INFO;
                const lastSeen = m.sessions[0]?.updatedAt;
                return (
                  <tr key={m.id} className="hover:bg-rm-cream/40">
                    <td className="px-4 py-3">
                      <span className="font-medium">{m.name}</span> {m.id === me.id && <span className="text-xs text-muted-foreground">(tú)</span>}
                      <span className="block text-xs text-muted-foreground">{m.email}</span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">{lastSeen ? formatDate(lastSeen) : 'Sin sesión activa'}</td>
                    <td className="px-4 py-3">
                      {m.id === me.id ? (
                        <div className="flex justify-end">
                          <StatusBadge label={ROLE_INFO[role].title} tone="bg-rm-navy text-white" />
                        </div>
                      ) : (
                        <TeamMemberActions userId={m.id} name={m.name} role={role} />
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <section className="grid gap-3 sm:grid-cols-2">
          {Object.values(ROLE_INFO).map(r => (
            <div key={r.title} className="rounded-xl border bg-white p-4 text-sm">
              <p className="font-heading text-lg">{r.title}</p>
              <p className="mt-1 text-muted-foreground">{r.hint}</p>
            </div>
          ))}
        </section>
      </div>
    </>
  );
}
