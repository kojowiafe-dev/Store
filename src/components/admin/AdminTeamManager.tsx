'use client';

import React, { useState, useTransition } from 'react';
import {
  Crown,
  Eye,
  EyeOff,
  KeyRound,
  Mail,
  Phone,
  ShieldCheck,
  UserPlus,
  UserX,
  Users,
} from 'lucide-react';
import {
  addAdminAccount,
  revokeAdminAccess,
} from '@/actions/admin.actions';
import { formatAdminDateTime } from '@/lib/ad-lifecycle';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useToast } from '@/components/ui/Toast';
import type { AdminRole } from '@/types/database.types';

export interface AdminTeamMemberRow {
  id: string;
  email: string;
  display_name: string;
  whatsapp_number: string;
  role: AdminRole;
  is_primary?: boolean;
  created_at: string;
}

interface AdminTeamManagerProps {
  members: AdminTeamMemberRow[];
  currentAdminEmail: string | null;
}

function generateStrongAdminPassword(length = 16): string {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnopqrstuvwxyz';
  const digits = '23456789';
  const symbols = '!@#$%^&*_-';
  const all = upper + lower + digits + symbols;

  const pick = (charset: string): string => {
    const buf = new Uint32Array(1);
    crypto.getRandomValues(buf);
    return charset[buf[0] % charset.length];
  };

  // Guarantee at least one character from each class, then fill remaining length.
  const chars = [pick(upper), pick(lower), pick(digits), pick(symbols)];
  while (chars.length < length) {
    chars.push(pick(all));
  }

  // Fisher-Yates shuffle using CSPRNG.
  const rand = new Uint32Array(chars.length);
  crypto.getRandomValues(rand);
  for (let i = chars.length - 1; i > 0; i -= 1) {
    const j = rand[i] % (i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }

  return chars.join('');
}

export function AdminTeamManager({
  members,
  currentAdminEmail,
}: AdminTeamManagerProps) {
  const toast = useToast();
  const [isPending, startTransition] = useTransition();

  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [memberToRevoke, setMemberToRevoke] = useState<AdminTeamMemberRow | null>(null);

  const handleAddAdmin = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const res = await addAdminAccount({
        displayName,
        email,
        whatsappNumber,
        role: 'admin',
        password: password || undefined,
      });

      if (!res.success) {
        toast.error(res.error);
        return;
      }

      toast.success(
        res.data.createdNewAuthUser
          ? `Created Hall Admin account for ${res.data.email}.`
          : `Granted Hall Admin access to ${res.data.email}.`
      );
      setDisplayName('');
      setEmail('');
      setWhatsappNumber('');
      setPassword('');
    });
  };

  const handleRevoke = async (member: AdminTeamMemberRow) => {
    const res = await revokeAdminAccess(member.id);
    if (!res.success) return res.error;
    toast.info(`Admin access revoked for ${member.display_name}.`);
    return null;
  };

  const normalizedCurrentEmail = currentAdminEmail?.trim().toLowerCase() ?? '';

  return (
    <div className="space-y-6">
      {/* Add / Promote Admin Form */}
      <section className="surface-card p-5 sm:p-7 space-y-5">
        <div className="flex items-center gap-3 pb-3.5 border-b border-line">
          <div>
            <h2 className="font-display text-base font-bold text-ink">
              Add Hall Administrator
            </h2>
            <p className="text-xs text-ink-subtle">
              Create a new Hall Admin login or grant Hall Admin access to an existing Campus Store user by email.
            </p>
          </div>
        </div>

        <form onSubmit={handleAddAdmin} className="space-y-4">
          {/* Role Policy Info Card */}
          <div className="p-4 rounded-2xl border border-line bg-canvas/70 text-ink">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold">
                <ShieldCheck className="w-4 h-4 text-accent" />
                Hall Admin Access
              </span>
              <span className="text-[11px] font-semibold uppercase px-2 py-0.5 rounded-full bg-surface text-ink-muted border border-line">
                Single Super Admin Policy
              </span>
            </div>
            <p className="text-[11px] mt-1.5 leading-relaxed text-ink-muted">
              New team members are added as <strong className="text-ink">Hall Admins</strong> (approve sellers, record/revert ads, add halls, and moderate listings &amp; reports). Campus Store allows only one <strong className="text-ink">Super Admin</strong>.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                Full Name
              </label>
              <input
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="e.g. Kwesi Boateng"
                className="w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-xl border border-line-strong bg-canvas/40 focus:bg-surface focus:outline-none focus:border-ink"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                Admin Email Address
              </label>
              <div className="relative flex items-center">
                <Mail className="absolute left-3.5 w-4 h-4 text-ink-subtle pointer-events-none" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="coordinator@st.ug.edu.gh"
                  className="w-full text-xs sm:text-sm pl-10 pr-3.5 py-2.5 rounded-xl border border-line-strong bg-canvas/40 focus:bg-surface focus:outline-none focus:border-ink"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                WhatsApp Number
              </label>
              <div className="relative flex items-center">
                <Phone className="absolute left-3.5 w-4 h-4 text-ink-subtle pointer-events-none" />
                <input
                  type="tel"
                  required
                  value={whatsappNumber}
                  onChange={(e) => setWhatsappNumber(e.target.value)}
                  placeholder="0241234567 or +233241234567"
                  className="w-full text-xs sm:text-sm pl-10 pr-3.5 py-2.5 rounded-xl border border-line-strong bg-canvas/40 focus:bg-surface focus:outline-none focus:border-ink font-mono placeholder:font-sans"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-semibold text-ink">
                  Initial Password{' '}
                  <span className="font-normal text-ink-subtle">(for new accounts)</span>
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setPassword(generateStrongAdminPassword());
                    setShowPassword(true);
                  }}
                  className="text-[11px] font-semibold text-accent hover:underline cursor-pointer"
                >
                  Generate
                </button>
              </div>
              <div className="relative flex items-center">
                <KeyRound className="absolute left-3.5 w-4 h-4 text-ink-subtle pointer-events-none" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min 8 chars (optional if existing user)"
                  className="w-full text-xs sm:text-sm pl-10 pr-10 py-2.5 rounded-xl border border-line-strong bg-canvas/40 focus:bg-surface focus:outline-none focus:border-ink"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 text-ink-subtle hover:text-ink cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-line">
            <p className="text-[11px] text-ink-subtle">
              New admins sign in directly at{' '}
              <span className="font-mono text-ink">/admin/login</span>.
            </p>
            <button
              type="submit"
              disabled={isPending}
              className="btn-green inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full text-xs sm:text-sm font-semibold transition-colors shadow-xs disabled:opacity-50 cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              <span>{isPending ? 'Saving Admin...' : 'Add Admin to Team'}</span>
            </button>
          </div>
        </form>
      </section>

      {/* Admin Team Roster */}
      <section className="surface-card p-5 sm:p-7 space-y-4">
        <div className="flex items-center justify-between pb-3.5 border-b border-line">
          <div className="flex items-center gap-2.5">
            <Users className="w-4 h-4 text-accent" />
            <div>
              <h2 className="font-display text-base sm:text-lg font-bold text-ink">
                Active Administrators ({members.length})
              </h2>
              <p className="text-xs text-ink-subtle">
                Campus Store allows only one Super Admin. Add Hall Admins above or revoke permissions anytime.
              </p>
            </div>
          </div>
        </div>

        <div className="divide-y divide-line">
          {members.map((member) => {
            const isSelf =
              Boolean(normalizedCurrentEmail) &&
              member.email.trim().toLowerCase() === normalizedCurrentEmail;
            const locked = isSelf || Boolean(member.is_primary) || member.role === 'super_admin';
            const initial = member.display_name.charAt(0).toUpperCase() || 'A';

            return (
              <div
                key={member.id}
                className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-3"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div
                    className={`w-10 h-10 rounded-2xl flex items-center justify-center font-display font-bold text-sm shrink-0 ${
                      member.role === 'super_admin'
                        ? 'bg-night text-amber-300'
                        : 'bg-canvas text-ink border border-line'
                    }`}
                  >
                    {initial}
                  </div>
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-display text-sm font-bold text-ink">
                        {member.display_name}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wide px-2.5 py-0.5 rounded-full ${
                          member.role === 'super_admin'
                            ? 'bg-amber-100 dark:bg-amber-400/15 text-amber-900 dark:text-amber-300'
                            : 'bg-emerald-50 dark:bg-emerald-400/10 text-accent'
                        }`}
                      >
                        {member.role === 'super_admin' ? (
                          <>
                            <Crown className="w-3 h-3" />
                            Super Admin
                          </>
                        ) : (
                          <>
                            <ShieldCheck className="w-3 h-3" />
                            Hall Admin
                          </>
                        )}
                      </span>
                      {isSelf && (
                        <span className="text-[11px] font-semibold bg-canvas text-ink-muted border border-line px-2 py-0.5 rounded-full">
                          You
                        </span>
                      )}
                      {member.is_primary && (
                        <span className="btn-primary text-[11px] font-semibold px-2 py-0.5 rounded-full">
                          Primary
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs text-ink-subtle">
                      <span>{member.email}</span>
                      <span>&middot;</span>
                      <span className="font-mono">{member.whatsapp_number}</span>
                      <span>&middot;</span>
                      <span>Added {formatAdminDateTime(member.created_at)}</span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {locked ? (
                    <span className="text-[11px] text-ink-subtle px-3 py-1.5 rounded-full bg-canvas border border-line">
                      Protected account
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => setMemberToRevoke(member)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold text-rose-700 dark:text-rose-300 bg-surface hover:bg-rose-50 dark:hover:bg-rose-400/10 border border-rose-200 dark:border-rose-400/25 transition-colors disabled:opacity-50 cursor-pointer"
                    >
                      <UserX className="w-3 h-3" />
                      <span>Revoke</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {memberToRevoke && (
        <ConfirmDialog
          title="Revoke admin access?"
          icon={UserX}
          confirmLabel="Revoke access"
          pendingLabel="Revoking…"
          onConfirm={() => handleRevoke(memberToRevoke)}
          onClose={() => setMemberToRevoke(null)}
        >
          <strong className="font-semibold text-ink">{memberToRevoke.display_name}</strong> (
          {memberToRevoke.email}) will no longer be able to use the admin console.
        </ConfirmDialog>
      )}
    </div>
  );
}
