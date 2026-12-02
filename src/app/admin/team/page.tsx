import React from 'react';
import Link from 'next/link';
import { ShieldAlert } from 'lucide-react';
import { createAdminClient } from '@/lib/supabase/admin';
import { getAdminShellSummary, isLiveAdminBackend } from '@/lib/admin-data';
import { getAdminDemoState } from '@/lib/admin-demo-store';
import { AdminShell } from '@/components/admin/AdminShell';
import {
  AdminTeamManager,
  type AdminTeamMemberRow,
} from '@/components/admin/AdminTeamManager';

export const dynamic = 'force-dynamic';

export default async function AdminTeamPage() {
  const shell = await getAdminShellSummary();

  if (!shell.isSuperAdmin) {
    return (
      <AdminShell
        active="team"
        pendingSellersCount={shell.pendingSellersCount}
        activeAdsCount={shell.activeAdsCount}
        pendingReportsCount={shell.pendingReportsCount}
        adminTeamCount={shell.adminTeamCount}
        isLiveBackend={shell.isLiveBackend}
        isSuperAdmin={false}
        adminEmail={shell.adminEmail}
      >
        <div className="surface-card p-8 text-center space-y-3">
          <ShieldAlert className="w-10 h-10 text-amber-600 dark:text-amber-400 mx-auto" />
          <h1 className="font-display text-lg font-bold text-ink">
            Super Admin Access Required
          </h1>
          <p className="text-xs sm:text-sm text-ink-muted max-w-md mx-auto">
            Only the Super Admin can add or revoke Campus Store administrators.
          </p>
          <Link
            href="/admin"
            className="btn-primary inline-flex items-center justify-center px-5 py-2.5 rounded-full text-xs font-semibold"
          >
            Back to Overview
          </Link>
        </div>
      </AdminShell>
    );
  }

  let members: AdminTeamMemberRow[] = [];
  let migrationPending = false;

  if (isLiveAdminBackend()) {
    try {
      const admin = createAdminClient();
      const profRes = await admin
        .from('profiles')
        .select('id, display_name, whatsapp_number, is_admin, is_super_admin, created_at')
        .or('is_admin.eq.true,is_super_admin.eq.true')
        .order('created_at', { ascending: true });

      let rawProfiles: Array<{
        id: string;
        display_name: string;
        whatsapp_number: string;
        is_admin: boolean;
        is_super_admin?: boolean;
        created_at: string;
      }> = [];

      if (profRes.error) {
        migrationPending = true;
        const legacy = await admin
          .from('profiles')
          .select('id, display_name, whatsapp_number, is_admin, created_at')
          .eq('is_admin', true)
          .order('created_at', { ascending: true });
        rawProfiles = (legacy.data ?? []) as unknown as typeof rawProfiles;
      } else {
        rawProfiles = (profRes.data ?? []) as unknown as typeof rawProfiles;
      }

      const authEmailMap = new Map<string, string>();
      const usersRes = await admin.auth.admin.listUsers({ page: 1, perPage: 500 });
      for (const u of usersRes.data?.users ?? []) {
        if (u.id && u.email) {
          authEmailMap.set(u.id, u.email);
        }
      }

      members = rawProfiles.map((p) => ({
        id: p.id,
        email: authEmailMap.get(p.id) ?? 'admin@campusstore.ug',
        display_name: p.display_name,
        whatsapp_number: p.whatsapp_number,
        role: p.is_super_admin ? 'super_admin' : 'admin',
        is_primary: false,
        created_at: p.created_at,
      }));

      if (
        shell.adminEmail &&
        !members.some(
          (m) =>
            m.role === 'super_admin' ||
            m.email.trim().toLowerCase() === shell.adminEmail!.trim().toLowerCase()
        )
      ) {
        members.unshift({
          id: 'primary-super-admin',
          email: shell.adminEmail,
          display_name: 'Campus Store Super Admin',
          whatsapp_number: process.env.NEXT_PUBLIC_ADMIN_WHATSAPP ?? '+233547226840',
          role: 'super_admin',
          is_primary: true,
          created_at: new Date().toISOString(),
        });
      }
    } catch {
      members = [];
    }
  } else {
    const state = getAdminDemoState();
    members = state.admins.map((a) => ({
      id: a.id,
      email: a.email,
      display_name: a.display_name,
      whatsapp_number: a.whatsapp_number,
      role: a.role,
      is_primary: a.is_primary,
      created_at: a.created_at,
    }));
  }

  return (
    <AdminShell
      active="team"
      pendingSellersCount={shell.pendingSellersCount}
      activeAdsCount={shell.activeAdsCount}
      pendingReportsCount={shell.pendingReportsCount}
      adminTeamCount={members.length}
      isLiveBackend={shell.isLiveBackend}
      isSuperAdmin={shell.isSuperAdmin}
      adminEmail={shell.adminEmail}
    >
      {migrationPending && (
        <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-400/10 border border-amber-200/80 dark:border-amber-400/25 text-xs text-amber-900 dark:text-amber-300 leading-relaxed">
          <strong className="font-semibold">Phase 5 Migration Pending:</strong> Run{' '}
          <code className="font-mono bg-amber-100/80 dark:bg-amber-400/15 px-1 py-0.5 rounded">
            supabase/migrations/20261127000001_phase5_super_admin_roles.sql
          </code>{' '}
          in Supabase SQL Editor to distinguish Super Admins from Hall Admins cleanly.
        </div>
      )}

      <AdminTeamManager members={members} currentAdminEmail={shell.adminEmail} />
    </AdminShell>
  );
}
