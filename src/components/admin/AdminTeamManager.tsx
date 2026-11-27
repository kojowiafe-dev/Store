'use client';

import React, { useState, useTransition } from 'react';
import {
  ArrowUpDown,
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
  updateAdminRole,
} from '@/actions/admin.actions';
import { formatAdminDateTime } from '@/lib/ad-lifecycle';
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

function generateStrongAdminPassword(): string {
  const randomDigits = String(Math.floor(1000 + Math.random() * 9000));
  return `CampusAdmin#${randomDigits}`;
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
  const [role, setRole] = useState<AdminRole>('admin');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const handleAddAdmin = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const res = await addAdminAccount({
        displayName,
        email,
        whatsappNumber,
        role,
        password: password || undefined,
      });

      if (!res.success) {
        toast.error(res.error);
        return;
      }

      toast.success(
        res.data.createdNewAuthUser
          ? `Created ${res.data.role === 'super_admin' ? 'Super Admin' : 'Hall Admin'} account for ${res.data.email}.`
          : `Promoted ${res.data.email} to ${res.data.role === 'super_admin' ? 'Super Admin' : 'Hall Admin'}.`
      );
      setDisplayName('');
      setEmail('');
      setWhatsappNumber('');
      setPassword('');
      setRole('admin');
    });
  };

  const handleToggleRole = (member: AdminTeamMemberRow) => {
    const nextRole: AdminRole =
      member.role === 'super_admin' ? 'admin' : 'super_admin';
    startTransition(async () => {
      const res = await updateAdminRole(member.id, nextRole);
      if (!res.success) {
        toast.error(res.error);
        return;
      }
      toast.success(
        nextRole === 'super_admin'
          ? `${member.display_name} promoted to Super Admin.`
          : `${member.display_name} updated to Hall Admin.`
      );
    });
  };

  const handleRevoke = (member: AdminTeamMemberRow) => {
    if (
      !window.confirm(
        `Revoke administrator access for ${member.display_name} (${member.email})?`
      )
    ) {
      return;
    }

    startTransition(async () => {
      const res = await revokeAdminAccess(member.id);
      if (!res.success) {
        toast.error(res.error);
        return;
      }
      toast.info(`Admin access revoked for ${member.display_name}.`);
    });
  };

  const normalizedCurrentEmail = currentAdminEmail?.trim().toLowerCase() ?? '';

  return (
    <div className="space-y-6">
      {/* Add / Promote Admin Form */}
      <section className="surface-card p-5 sm:p-7 space-y-5">
        <div className="flex items-center gap-3 pb-3.5 border-b border-[#E7E3DA]">
          <div className="w-10 h-10 rounded-2xl bg-[#141413] text-white flex items-center justify-center shrink-0">
            <UserPlus className="w-5 h-5 text-amber-300" />
          </div>
          <div>
            <h1 className="font-display text-lg sm:text-xl font-bold text-[#141413]">
              Add or Promote Administrator
            </h1>
            <p className="text-xs text-[#8A847A]">
              Create a brand-new admin login or promote an existing Campus Store user by email.
            </p>
          </div>
        </div>

        <form onSubmit={handleAddAdmin} className="space-y-4">
          {/* Role Selection Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setRole('admin')}
              className={`text-left p-4 rounded-2xl border transition-all cursor-pointer ${
                role === 'admin'
                  ? 'bg-[#141413] text-white border-[#141413] shadow-xs'
                  : 'bg-[#F6F4EF]/70 text-[#141413] border-[#E7E3DA] hover:bg-[#EFECE4]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold">
                  <ShieldCheck
                    className={`w-4 h-4 ${
                      role === 'admin' ? 'text-emerald-300' : 'text-[#0F7A5A]'
                    }`}
                  />
                  Hall Admin
                </span>
                <span
                  className={`text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full ${
                    role === 'admin'
                      ? 'bg-white/15 text-white'
                      : 'bg-white text-[#57534E] border border-[#E7E3DA]'
                  }`}
                >
                  Standard
                </span>
              </div>
              <p
                className={`text-[11px] mt-1.5 leading-relaxed ${
                  role === 'admin' ? 'text-white/75' : 'text-[#57534E]'
                }`}
              >
                Can approve sellers, record/revert ads, add halls, and moderate listings &amp; reports.
              </p>
            </button>

            <button
              type="button"
              onClick={() => setRole('super_admin')}
              className={`text-left p-4 rounded-2xl border transition-all cursor-pointer ${
                role === 'super_admin'
                  ? 'bg-[#141413] text-white border-[#141413] shadow-xs'
                  : 'bg-[#F6F4EF]/70 text-[#141413] border-[#E7E3DA] hover:bg-[#EFECE4]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold">
                  <Crown
                    className={`w-4 h-4 ${
                      role === 'super_admin' ? 'text-amber-300' : 'text-amber-600'
                    }`}
                  />
                  Super Admin
                </span>
                <span
                  className={`text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full ${
                    role === 'super_admin'
                      ? 'bg-amber-400/20 text-amber-200'
                      : 'bg-amber-100/80 text-amber-900'
                  }`}
                >
                  Full Control
                </span>
              </div>
              <p
                className={`text-[11px] mt-1.5 leading-relaxed ${
                  role === 'super_admin' ? 'text-white/75' : 'text-[#57534E]'
                }`}
              >
                Full operations access plus ability to add, promote, or revoke other administrators.
              </p>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#141413] mb-1">
                Full Name
              </label>
              <input
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="e.g. Kwesi Boateng"
                className="w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-xl border border-[#E2DDD3] bg-[#F6F4EF]/40 focus:bg-white focus:outline-none focus:border-[#141413]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#141413] mb-1">
                Admin Email Address
              </label>
              <div className="relative flex items-center">
                <Mail className="absolute left-3.5 w-4 h-4 text-[#8A847A] pointer-events-none" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="coordinator@st.ug.edu.gh"
                  className="w-full text-xs sm:text-sm pl-10 pr-3.5 py-2.5 rounded-xl border border-[#E2DDD3] bg-[#F6F4EF]/40 focus:bg-white focus:outline-none focus:border-[#141413]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#141413] mb-1">
                WhatsApp Number
              </label>
              <div className="relative flex items-center">
                <Phone className="absolute left-3.5 w-4 h-4 text-[#8A847A] pointer-events-none" />
                <input
                  type="tel"
                  required
                  value={whatsappNumber}
                  onChange={(e) => setWhatsappNumber(e.target.value)}
                  placeholder="0241234567 or +233241234567"
                  className="w-full text-xs sm:text-sm pl-10 pr-3.5 py-2.5 rounded-xl border border-[#E2DDD3] bg-[#F6F4EF]/40 focus:bg-white focus:outline-none focus:border-[#141413] font-mono placeholder:font-sans"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-semibold text-[#141413]">
                  Initial Password{' '}
                  <span className="font-normal text-[#8A847A]">(for new accounts)</span>
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setPassword(generateStrongAdminPassword());
                    setShowPassword(true);
                  }}
                  className="text-[11px] font-semibold text-[#0F7A5A] hover:underline cursor-pointer"
                >
                  Generate
                </button>
              </div>
              <div className="relative flex items-center">
                <KeyRound className="absolute left-3.5 w-4 h-4 text-[#8A847A] pointer-events-none" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min 8 chars (optional if existing user)"
                  className="w-full text-xs sm:text-sm pl-10 pr-10 py-2.5 rounded-xl border border-[#E2DDD3] bg-[#F6F4EF]/40 focus:bg-white focus:outline-none focus:border-[#141413]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 text-[#8A847A] hover:text-[#141413] cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E7E3DA]">
            <p className="text-[11px] text-[#8A847A]">
              New admins sign in directly at{' '}
              <span className="font-mono text-[#141413]">/admin/login</span>.
            </p>
            <button
              type="submit"
              disabled={isPending}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full text-xs sm:text-sm font-semibold text-white bg-[#0F7A5A] hover:bg-[#0B6E52] transition-colors shadow-xs disabled:opacity-50 cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              <span>{isPending ? 'Saving Admin...' : 'Add Admin to Team'}</span>
            </button>
          </div>
        </form>
      </section>

      {/* Admin Team Roster */}
      <section className="surface-card p-5 sm:p-7 space-y-4">
        <div className="flex items-center justify-between pb-3.5 border-b border-[#E7E3DA]">
          <div className="flex items-center gap-2.5">
            <Users className="w-4 h-4 text-[#0F7A5A]" />
            <div>
              <h2 className="font-display text-base sm:text-lg font-bold text-[#141413]">
                Active Administrators ({members.length})
              </h2>
              <p className="text-xs text-[#8A847A]">
                Promote Hall Admins to Super Admin or revoke admin permissions anytime.
              </p>
            </div>
          </div>
        </div>

        <div className="divide-y divide-[#E7E3DA]">
          {members.map((member) => {
            const isSelf =
              Boolean(normalizedCurrentEmail) &&
              member.email.trim().toLowerCase() === normalizedCurrentEmail;
            const locked = isSelf || Boolean(member.is_primary);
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
                        ? 'bg-[#141413] text-amber-300'
                        : 'bg-[#F6F4EF] text-[#141413] border border-[#E7E3DA]'
                    }`}
                  >
                    {initial}
                  </div>
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-display text-sm font-bold text-[#141413]">
                        {member.display_name}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide px-2.5 py-0.5 rounded-full ${
                          member.role === 'super_admin'
                            ? 'bg-amber-100 text-amber-900'
                            : 'bg-emerald-50 text-[#0F7A5A]'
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
                        <span className="text-[10px] font-semibold bg-[#F6F4EF] text-[#57534E] border border-[#E7E3DA] px-2 py-0.5 rounded-full">
                          You
                        </span>
                      )}
                      {member.is_primary && (
                        <span className="text-[10px] font-semibold bg-[#141413] text-white px-2 py-0.5 rounded-full">
                          Primary
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#8A847A]">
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
                    <span className="text-[11px] text-[#8A847A] px-3 py-1.5 rounded-full bg-[#F6F4EF] border border-[#E7E3DA]">
                      Protected account
                    </span>
                  ) : (
                    <>
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => handleToggleRole(member)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-[#F6F4EF] hover:bg-[#EFECE4] text-[#141413] border border-[#E7E3DA] transition-colors disabled:opacity-50 cursor-pointer"
                      >
                        <ArrowUpDown className="w-3 h-3 text-[#0F7A5A]" />
                        <span>
                          {member.role === 'super_admin'
                            ? 'Set as Hall Admin'
                            : 'Make Super Admin'}
                        </span>
                      </button>

                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => handleRevoke(member)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold text-rose-700 bg-white hover:bg-rose-50 border border-rose-200 transition-colors disabled:opacity-50 cursor-pointer"
                      >
                        <UserX className="w-3 h-3" />
                        <span>Revoke</span>
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
