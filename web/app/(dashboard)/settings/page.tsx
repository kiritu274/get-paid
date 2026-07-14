"use client";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, ApiError } from "@/lib/api";
import { useAuthStore } from "@/store/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/shared";
import type { MeResponse } from "@/lib/types";
import { User, ShieldCheck, LogOut, Hash, Calendar, CheckCircle2, AlertCircle } from "lucide-react";

function initials(name: string) {
  return name.split(" ").map((p) => p[0]).join("").toUpperCase().slice(0, 2);
}

export default function SettingsPage() {
  const { user, setUser } = useAuthStore();
  const qc = useQueryClient();

  const { data } = useQuery({
    queryKey: ["me"],
    queryFn: () => api.get<MeResponse>("/auth/me"),
    initialData: user ? { user } as MeResponse : undefined,
  });

  const [nameValue, setNameValue] = useState(data?.user?.name ?? "");
  const [nameSaved, setNameSaved] = useState(false);
  const [nameError, setNameError] = useState("");

  const logoutMutation = useMutation({
    mutationFn: () => api.post("/auth/logout"),
    onSuccess: () => { setUser(null); window.location.href = "/login"; },
  });

  async function saveName(e: React.FormEvent) {
    e.preventDefault();
    setNameError(""); setNameSaved(false);
    if (nameValue.trim().length < 2) { setNameError("Name must be at least 2 characters"); return; }
    try {
      const res = await api.put<MeResponse>("/auth/me", { name: nameValue.trim() });
      setUser(res.user);
      qc.invalidateQueries({ queryKey: ["me"] });
      setNameSaved(true);
    } catch (err) {
      setNameError(err instanceof ApiError ? err.message : "Failed to update name");
    }
  }

  const u = data?.user;

  return (
    <div className="space-y-8 max-w-xl page-enter">
      <div>
        <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Settings</h1>
        <p className="text-sm text-slate-500 mt-1">Manage your profile and account preferences.</p>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl shadow-card p-5">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-9 h-9 rounded-lg bg-sky-50 border border-sky-100 flex items-center justify-center">
            <User className="w-4 h-4 text-sky-600" />
          </div>
          <h2 className="text-sm font-semibold text-slate-900">Profile</h2>
        </div>

        <div className="flex items-center gap-4 mb-6 pb-6 border-b border-slate-100">
          <div className="w-14 h-14 rounded-full bg-sky-100 flex items-center justify-center flex-shrink-0 text-lg font-bold text-sky-700">
            {u?.name ? initials(u.name) : "—"}
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-900">{u?.name ?? "—"}</p>
            <p className="text-xs text-slate-400 mt-0.5">{u?.email}</p>
          </div>
        </div>

        <form onSubmit={saveName} className="space-y-4">
          <Input
            label="Full name"
            value={nameValue}
            onChange={(e) => { setNameValue(e.target.value); setNameSaved(false); }}
            required
            minLength={2}
          />
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Email</label>
            <p className="text-sm text-slate-500 bg-slate-50 border border-slate-200 rounded-md px-3 py-2.5">{u?.email}</p>
            <p className="text-xs text-slate-400 mt-1">Email cannot be changed</p>
          </div>

          {nameError && (
            <div className="flex items-center gap-2 text-sm text-red-600">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              {nameError}
            </div>
          )}
          {nameSaved && (
            <div className="flex items-center gap-2 text-sm text-emerald-600">
              <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
              Name updated successfully
            </div>
          )}

          <Button type="submit">Save changes</Button>
        </form>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl shadow-card p-5">
        <div className="flex items-center gap-3 mb-5">
          <div className="w-9 h-9 rounded-lg bg-violet-50 border border-violet-100 flex items-center justify-center">
            <ShieldCheck className="w-4 h-4 text-violet-600" />
          </div>
          <h2 className="text-sm font-semibold text-slate-900">Account</h2>
        </div>

        <div className="space-y-0 divide-y divide-slate-100">
          <div className="flex items-center justify-between py-3">
            <div className="flex items-center gap-2 text-sm text-slate-500">
              <ShieldCheck className="w-3.5 h-3.5" />
              Role
            </div>
            <Badge variant={u?.role === "ADMIN" ? "info" : "secondary"}>{u?.role}</Badge>
          </div>
          <div className="flex items-center justify-between py-3">
            <div className="flex items-center gap-2 text-sm text-slate-500">
              <Hash className="w-3.5 h-3.5" />
              Referral code
            </div>
            <span className="font-mono text-slate-800 text-xs bg-slate-100 px-2.5 py-1 rounded-md">{u?.referralCode}</span>
          </div>
          <div className="flex items-center justify-between py-3">
            <div className="flex items-center gap-2 text-sm text-slate-500">
              <Calendar className="w-3.5 h-3.5" />
              Member since
            </div>
            <span className="text-sm text-slate-700">{u?.createdAt ? formatDate(u.createdAt) : "—"}</span>
          </div>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl shadow-card p-5">
        <div className="flex items-center gap-3 mb-5">
          <div className="w-9 h-9 rounded-lg bg-red-50 border border-red-100 flex items-center justify-center">
            <LogOut className="w-4 h-4 text-red-500" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Session</h2>
            <p className="text-xs text-slate-400">Sign out of your account on this device.</p>
          </div>
        </div>
        <Button
          variant="danger"
          loading={logoutMutation.isPending}
          onClick={() => logoutMutation.mutate()}
        >
          <LogOut className="w-4 h-4" />
          Sign out
        </Button>
      </div>
    </div>
  );
}
