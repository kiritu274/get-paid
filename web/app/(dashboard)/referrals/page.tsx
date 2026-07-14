"use client";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useAuthStore } from "@/store/auth";
import { Badge } from "@/components/ui/badge";
import { formatKES, formatDate } from "@/lib/shared";
import type { ReferralsResponse } from "@/lib/types";
import {
  Link2, Copy, Check, Users, UserCheck, TrendingUp,
  UserPlus, Trophy, Medal,
} from "lucide-react";

function initials(name: string) {
  return name.split(" ").map((p) => p[0]).join("").toUpperCase().slice(0, 2);
}

const statusVariant = {
  REWARDED: "success",
  ACTIVE: "info",
  PENDING: "warning",
} as const;

export default function ReferralsPage() {
  const { user } = useAuthStore();
  const [copied, setCopied] = useState(false);
  const { data, isLoading } = useQuery({
    queryKey: ["referrals"],
    queryFn: () => api.get<ReferralsResponse>("/referrals"),
  });

  const referralLink =
    data?.referralLink ??
    (typeof window !== "undefined" ? `${window.location.origin}/register?ref=${user?.referralCode}` : "");

  function copyLink() {
    navigator.clipboard.writeText(referralLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  if (isLoading) return <ReferralsSkeleton />;

  const { stats, referrals } = data ?? {};

  const leaderboard = [
    { name: "Alex M.",  refs: 24 },
    { name: "Sarah K.", refs: 19 },
    { name: "James O.", refs: 15 },
    { name: "Priya R.", refs: 11 },
    { name: "David N.", refs: 8 },
  ];

  return (
    <div className="space-y-8 page-enter">
      <div>
        <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Referrals</h1>
        <p className="text-sm text-slate-500 mt-1">Earn KES 50 for every friend who activates their membership.</p>
      </div>

      <div className="relative overflow-hidden bg-gradient-to-br from-sky-500 to-sky-600 rounded-xl p-6 text-white shadow-md">
        <div className="absolute -right-6 -top-6 w-40 h-40 rounded-full bg-white/10 blur-2xl pointer-events-none" />
        <div className="absolute -left-4 -bottom-8 w-32 h-32 rounded-full bg-white/10 blur-2xl pointer-events-none" />
        <div className="relative">
          <div className="flex items-center gap-2 mb-1">
            <Link2 className="w-4 h-4 text-sky-200" />
            <p className="text-xs font-medium text-sky-100 uppercase tracking-wider">Your referral link</p>
          </div>
          <p className="text-xs text-sky-200 mb-4">
            Code: <span className="font-mono font-semibold text-white">{data?.referralCode ?? user?.referralCode}</span>
          </p>
          <div className="flex gap-2">
            <div className="flex-1 bg-white rounded-lg px-3 py-2.5 text-sm font-mono text-slate-700 truncate">
              {referralLink}
            </div>
            <button
              onClick={copyLink}
              className="flex-shrink-0 flex items-center gap-2 px-4 py-2.5 bg-white text-sky-700 text-sm font-semibold rounded-lg hover:bg-sky-50 transition-colors btn-micro"
            >
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copied ? "Copied!" : "Copy"}
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4">
        {[
          {
            label: "Total referred",
            value: stats?.totalReferrals ?? 0,
            icon: Users,
            iconCls: "bg-sky-50 text-sky-600 border-sky-100",
          },
          {
            label: "Activated",
            value: stats?.activeReferrals ?? 0,
            icon: UserCheck,
            iconCls: "bg-emerald-50 text-emerald-600 border-emerald-100",
          },
          {
            label: "Bonus earned",
            value: formatKES(stats?.totalBonus ?? 0),
            icon: TrendingUp,
            iconCls: "bg-violet-50 text-violet-600 border-violet-100",
          },
        ].map(({ label, value, icon: Icon, iconCls }) => (
          <div key={label} className="card-lift bg-white border border-slate-200 rounded-xl shadow-card p-5">
            <div className={`w-9 h-9 rounded-lg border flex items-center justify-center mb-3 ${iconCls}`}>
              <Icon className="w-4 h-4" />
            </div>
            <p className="text-2xl font-bold text-slate-900 tracking-tight leading-none">{value}</p>
            <p className="text-xs font-medium text-slate-500 mt-2">{label}</p>
          </div>
        ))}
      </div>

      <div className="bg-white border border-slate-200 rounded-xl shadow-card p-5">
        <h2 className="text-sm font-semibold text-slate-900 mb-4">Your referrals</h2>
        {referrals && referrals.length > 0 ? (
          <ul className="divide-y divide-slate-100">
            {referrals.map((r) => (
              <li key={r.id} className="py-3 flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-slate-100 flex items-center justify-center flex-shrink-0 text-xs font-bold text-slate-600">
                  {initials(r.referred.name)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-800">{r.referred.name}</p>
                  <p className="text-xs text-slate-400">{r.referred.email} · {formatDate(r.createdAt)}</p>
                </div>
                <Badge variant={statusVariant[r.status] ?? "secondary"}>
                  {r.status.charAt(0) + r.status.slice(1).toLowerCase()}
                </Badge>
              </li>
            ))}
          </ul>
        ) : (
          <div className="flex flex-col items-center justify-center py-10 gap-3">
            <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center">
              <UserPlus className="w-6 h-6 text-slate-400" />
            </div>
            <div className="text-center">
              <p className="text-sm font-medium text-slate-600">No referrals yet</p>
              <p className="text-xs text-slate-400 mt-0.5">Share your link above to get started</p>
            </div>
          </div>
        )}
      </div>

      <div className="bg-white border border-slate-200 rounded-xl shadow-card p-5">
        <div className="flex items-center gap-2 mb-5">
          <div className="w-9 h-9 rounded-lg bg-amber-50 border border-amber-100 flex items-center justify-center">
            <Trophy className="w-4 h-4 text-amber-600" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Top referrers</h2>
            <p className="text-xs text-slate-400">Community leaderboard</p>
          </div>
        </div>
        <ul className="space-y-3">
          {leaderboard.map((entry, i) => (
            <li key={entry.name} className="flex items-center gap-3">
              <span className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 ${
                i === 0 ? "bg-amber-100 text-amber-700" :
                i === 1 ? "bg-slate-200 text-slate-600" :
                i === 2 ? "bg-orange-100 text-orange-600" :
                "bg-slate-100 text-slate-400"
              }`}>
                {i < 3 ? <Medal className="w-3.5 h-3.5" /> : i + 1}
              </span>
              <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center flex-shrink-0 text-xs font-bold text-slate-600">
                {initials(entry.name)}
              </div>
              <p className="flex-1 text-sm font-medium text-slate-800 truncate">{entry.name}</p>
              <Badge variant="secondary">{entry.refs} refs</Badge>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function ReferralsSkeleton() {
  return (
    <div className="space-y-8 animate-pulse">
      <div className="space-y-2">
        <div className="h-8 bg-slate-200 rounded w-36" />
        <div className="h-3 bg-slate-200 rounded w-56" />
      </div>
      <div className="h-32 bg-slate-200 rounded-xl" />
      <div className="grid grid-cols-3 gap-4">
        {[...Array(3)].map((_, i) => <div key={i} className="h-28 bg-slate-200 rounded-xl" />)}
      </div>
      <div className="h-52 bg-slate-200 rounded-xl" />
      <div className="h-52 bg-slate-200 rounded-xl" />
    </div>
  );
}
