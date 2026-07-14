"use client";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useAuthStore } from "@/store/auth";
import { Badge } from "@/components/ui/badge";
import { formatKES, formatDate, DAILY_TASK_LIMIT } from "@/lib/shared";
import Link from "next/link";
import { ScrollReveal } from "@/components/ui/scroll-reveal";
import type { DashboardResponse } from "@/lib/types";
import {
  Wallet, CheckCircle2, TrendingUp, Users,
  ArrowUpRight, ArrowDownLeft, Bell, ChevronRight,
  Zap, Trophy,
} from "lucide-react";

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

export default function DashboardPage() {
  const { user } = useAuthStore();
  const { data, isLoading } = useQuery({
    queryKey: ["dashboard"],
    queryFn: () => api.get<DashboardResponse>("/tasks/dashboard"),
    refetchInterval: 60_000,
  });

  if (isLoading) return <DashboardSkeleton />;

  const { wallet, membership, stats, recentActivity, notifications } = data ?? {};
  const tasksDone = stats?.tasksCompletedToday ?? 0;

  return (
    <div className="space-y-8 page-enter">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-slate-500 font-medium mb-0.5">{getGreeting()}</p>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">{user?.name?.split(" ")[0]}</h1>
          <p className="text-xs text-slate-400 mt-1">
            {new Date().toLocaleDateString("en-KE", { weekday: "long", month: "long", day: "numeric" })}
          </p>
        </div>
        {membership?.isActive && (
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse-dot" />
            Active member
          </span>
        )}
      </div>

      {!membership?.isActive && (
        <div className="relative overflow-hidden bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 rounded-xl p-5">
          <div className="absolute right-5 top-1/2 -translate-y-1/2 text-7xl opacity-[0.07] select-none pointer-events-none">
            ⚡
          </div>
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center flex-shrink-0">
              <Zap className="w-5 h-5 text-amber-600" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-amber-900">Activate your membership</p>
              <p className="text-xs text-amber-700 mt-0.5">Pay KES 150 once to unlock tasks and start earning video rewards.</p>
            </div>
            <Link
              href="/wallet"
              className="flex-shrink-0 px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold rounded-lg transition-colors btn-micro"
            >
              Activate
            </Link>
          </div>
        </div>
      )}

      <ScrollReveal stagger className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          {
            label: "Balance",
            value: formatKES(wallet?.virtualBalance ?? 0),
            sub: "KES",
            icon: Wallet,
            iconCls: "bg-sky-50 text-sky-600 border-sky-100",
          },
          {
            label: "Tasks Today",
            value: `${tasksDone} / ${DAILY_TASK_LIMIT}`,
            sub: "completed",
            icon: CheckCircle2,
            iconCls: "bg-violet-50 text-violet-600 border-violet-100",
          },
          {
            label: "Total Earned",
            value: formatKES(wallet?.totalEarned ?? 0),
            sub: "lifetime KES",
            icon: TrendingUp,
            iconCls: "bg-emerald-50 text-emerald-600 border-emerald-100",
          },
          {
            label: "Referrals",
            value: String(stats?.totalReferrals ?? 0),
            sub: "activated",
            icon: Users,
            iconCls: "bg-orange-50 text-orange-600 border-orange-100",
          },
        ].map(({ label, value, sub, icon: Icon, iconCls }) => (
          <div key={label} className="card-lift bg-white border border-slate-200 rounded-xl shadow-card p-5">
            <div className={`w-9 h-9 rounded-lg border flex items-center justify-center mb-3 ${iconCls}`}>
              <Icon className="w-4 h-4" />
            </div>
            <p className="text-2xl font-bold text-slate-900 tracking-tight leading-none">{value}</p>
            <p className="text-xs font-medium text-slate-600 mt-2">{label}</p>
            <p className="text-xs text-slate-400">{sub}</p>
          </div>
        ))}
      </ScrollReveal>

      <div className="bg-white border border-slate-200 rounded-xl shadow-card p-5">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-violet-50 border border-violet-100 flex items-center justify-center">
              <Trophy className="w-4 h-4 text-violet-600" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Daily challenge</h2>
              <p className="text-xs text-slate-400">
                {tasksDone === DAILY_TASK_LIMIT
                  ? "All done for today!"
                  : `${DAILY_TASK_LIMIT - tasksDone} task${DAILY_TASK_LIMIT - tasksDone !== 1 ? "s" : ""} remaining`}
              </p>
            </div>
          </div>
          <Badge variant={tasksDone === DAILY_TASK_LIMIT ? "success" : "default"}>
            {tasksDone}/{DAILY_TASK_LIMIT}
          </Badge>
        </div>

        <div className="flex gap-2 mb-4">
          {[...Array(DAILY_TASK_LIMIT)].map((_, i) => (
            <div
              key={i}
              className={`h-2.5 flex-1 rounded-full transition-all duration-500 ${
                i < tasksDone ? "bg-violet-500" : "bg-slate-100"
              }`}
            />
          ))}
        </div>

        <div className="flex items-center justify-between">
          <p className="text-xs text-slate-400">
            {tasksDone === DAILY_TASK_LIMIT
              ? "Come back tomorrow for more tasks"
              : `${formatKES(stats?.dailyEarnings ?? 0)} earned today`}
          </p>
          <Link href="/tasks" className="flex items-center gap-1 text-xs text-sky-600 font-semibold hover:underline">
            Go to tasks <ChevronRight className="w-3 h-3" />
          </Link>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl shadow-card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-slate-900">Recent activity</h2>
            <Link href="/wallet" className="flex items-center gap-0.5 text-xs text-sky-600 font-medium hover:underline">
              View all <ChevronRight className="w-3 h-3" />
            </Link>
          </div>
          {recentActivity && recentActivity.length > 0 ? (
            <ul className="space-y-3">
              {recentActivity.map((tx) => (
                <li key={tx.id} className="flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                    tx.amount > 0 ? "bg-emerald-50" : "bg-red-50"
                  }`}>
                    {tx.amount > 0
                      ? <ArrowUpRight className="w-4 h-4 text-emerald-600" />
                      : <ArrowDownLeft className="w-4 h-4 text-red-500" />
                    }
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-slate-800 truncate">{tx.description ?? tx.type}</p>
                    <p className="text-xs text-slate-400">{formatDate(tx.createdAt)}</p>
                  </div>
                  <span className={`text-sm font-semibold flex-shrink-0 ${tx.amount > 0 ? "text-emerald-600" : "text-red-500"}`}>
                    {tx.amount > 0 ? "+" : ""}{formatKES(tx.amount)}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <div className="flex flex-col items-center justify-center py-8 gap-2">
              <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center">
                <Wallet className="w-5 h-5 text-slate-400" />
              </div>
              <p className="text-sm text-slate-400">No activity yet</p>
            </div>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-xl shadow-card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-slate-900">Notifications</h2>
            {notifications && notifications.length > 0 && (
              <Badge variant="info">{notifications.length} new</Badge>
            )}
          </div>
          {notifications && notifications.length > 0 ? (
            <ul className="space-y-4">
              {notifications.slice(0, 5).map((n) => (
                <li key={n.id} className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-full bg-sky-50 border border-sky-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <Bell className="w-3.5 h-3.5 text-sky-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-800">{n.title}</p>
                    <p className="text-xs text-slate-500 mt-0.5">{n.message}</p>
                    <p className="text-xs text-slate-400 mt-1">{formatDate(n.createdAt)}</p>
                  </div>
                  <span className="w-2 h-2 rounded-full bg-sky-500 flex-shrink-0 mt-2 animate-pulse-dot" />
                </li>
              ))}
            </ul>
          ) : (
            <div className="flex flex-col items-center justify-center py-8 gap-2">
              <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center">
                <Bell className="w-5 h-5 text-slate-400" />
              </div>
              <p className="text-sm text-slate-400">You&apos;re all caught up</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-8 animate-pulse">
      <div className="space-y-2">
        <div className="h-3 bg-slate-200 rounded w-24" />
        <div className="h-8 bg-slate-200 rounded w-44" />
        <div className="h-3 bg-slate-200 rounded w-36" />
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[...Array(4)].map((_, i) => <div key={i} className="h-28 bg-slate-200 rounded-xl" />)}
      </div>
      <div className="h-32 bg-slate-200 rounded-xl" />
      <div className="grid md:grid-cols-2 gap-6">
        <div className="h-52 bg-slate-200 rounded-xl" />
        <div className="h-52 bg-slate-200 rounded-xl" />
      </div>
    </div>
  );
}
