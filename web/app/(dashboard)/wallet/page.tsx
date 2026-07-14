"use client";
import { useState, useEffect, useRef, useCallback } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api, ApiError } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { formatKES, formatDate, MEMBERSHIP_COST } from "@/lib/shared";
import type { WalletResponse, StkPushResponse, StkStatusResponse } from "@/lib/types";
import {
  Smartphone, Wallet, ArrowUpRight, ArrowDownLeft,
  SendHorizonal, Lock, CheckCircle2, XCircle, Zap, Receipt,
} from "lucide-react";

type ModalStage = "phone" | "pushing" | "waiting" | "success" | "failed";

export default function WalletPage() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["wallet"],
    queryFn: () => api.get<WalletResponse>("/wallet"),
  });

  const [modalOpen, setModalOpen] = useState(false);

  function openActivate() { setModalOpen(true); }
  function closeModal() {
    setModalOpen(false);
    qc.invalidateQueries({ queryKey: ["wallet"] });
    qc.invalidateQueries({ queryKey: ["dashboard"] });
  }

  if (isLoading) return <WalletSkeleton />;
  const { wallet, membership, transactions } = data ?? {};

  return (
    <div className="space-y-8 page-enter">
      <div>
        <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Wallet</h1>
        <p className="text-sm text-slate-500 mt-1">Your virtual balance and transaction history.</p>
      </div>

      <div className="relative overflow-hidden bg-gradient-to-br from-sky-500 to-sky-700 rounded-xl p-6 text-white shadow-md">
        <div className="absolute -right-8 -top-8 w-48 h-48 rounded-full bg-white/10 blur-2xl pointer-events-none" />
        <div className="absolute -left-6 -bottom-10 w-40 h-40 rounded-full bg-white/10 blur-2xl pointer-events-none" />
        <div className="relative">
          <div className="flex items-center gap-2 mb-1">
            <Wallet className="w-4 h-4 text-sky-200" />
            <p className="text-xs font-medium text-sky-200 uppercase tracking-wider">Virtual balance</p>
          </div>
          <p className="text-5xl font-bold tracking-tight mt-2">{formatKES(wallet?.virtualBalance ?? 0)}</p>
          <p className="text-xs text-sky-300 mt-1">KES</p>
          <div className="mt-5 pt-4 border-t border-white/20 flex items-center gap-2">
            <span className={`w-2 h-2 rounded-full flex-shrink-0 ${membership?.isActive ? "bg-emerald-400" : "bg-amber-400"}`} />
            <p className="text-sm text-sky-100">{membership?.isActive ? "GETPAID Member" : "Membership not activated"}</p>
          </div>
        </div>
      </div>

      <WithdrawTab balance={wallet?.virtualBalance ?? 0} isActivated={!!membership?.isActive} />

      {!membership?.isActive && (
        <div className="bg-white border border-slate-200 rounded-xl shadow-card p-5">
          <div className="flex items-start gap-4">
            <div className="w-10 h-10 rounded-lg bg-emerald-50 border border-emerald-100 flex items-center justify-center flex-shrink-0 mt-0.5">
              <Zap className="w-5 h-5 text-emerald-600" />
            </div>
            <div className="flex-1">
              <h2 className="text-sm font-semibold text-slate-900">Activate Membership</h2>
              <p className="text-sm text-slate-500 mt-0.5 mb-4">
                Pay KES {MEMBERSHIP_COST} via M-Pesa to unlock tasks and earn. You get a KES 20 bonus instantly.
              </p>
              <button
                onClick={openActivate}
                className="inline-flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 text-white text-sm font-semibold rounded-lg transition-colors btn-micro"
              >
                <Smartphone className="w-4 h-4" />
                Pay with M-Pesa — KES {MEMBERSHIP_COST}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-xl shadow-card p-5">
        <div className="flex items-center gap-3 mb-5">
          <div className="w-9 h-9 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center">
            <Receipt className="w-4 h-4 text-slate-500" />
          </div>
          <h2 className="text-sm font-semibold text-slate-900">Transaction history</h2>
        </div>
        {transactions && transactions.length > 0 ? (
          <ul className="divide-y divide-slate-100">
            {transactions.map((tx) => (
              <li key={tx.id} className="py-3 flex items-center gap-3">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${tx.amount > 0 ? "bg-emerald-50" : "bg-red-50"}`}>
                  {tx.amount > 0
                    ? <ArrowUpRight className="w-4 h-4 text-emerald-600" />
                    : <ArrowDownLeft className="w-4 h-4 text-red-500" />
                  }
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-slate-800 truncate">{tx.description ?? tx.type}</p>
                  <div className="flex items-center gap-2 mt-0.5">
                    <p className="text-xs text-slate-400">{formatDate(tx.createdAt)}</p>
                    <Badge variant={tx.amount > 0 ? "success" : "danger"} className="text-[10px] px-1.5 py-0">{tx.type}</Badge>
                  </div>
                </div>
                <span className={`text-sm font-semibold flex-shrink-0 ${tx.amount > 0 ? "text-emerald-600" : "text-red-500"}`}>
                  {tx.amount > 0 ? "+" : ""}{formatKES(tx.amount)}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <div className="flex flex-col items-center justify-center py-10 gap-2">
            <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center">
              <Receipt className="w-5 h-5 text-slate-400" />
            </div>
            <p className="text-sm text-slate-400">No transactions yet</p>
          </div>
        )}
      </div>

      {modalOpen && <StkPushModal onClose={closeModal} />}
    </div>
  );
}

// ─── STK Push Modal ───────────────────────────────────────────────────────────
function StkPushModal({ onClose }: { onClose: () => void }) {
  const [stage, setStage] = useState<ModalStage>("phone");
  const [phone, setPhone] = useState("");
  const [checkoutId, setCheckoutId] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [simMode, setSimMode] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(60);
  const [isVibrating, setIsVibrating] = useState(false);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const countdownRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const clearTimers = useCallback(() => {
    if (pollRef.current) clearInterval(pollRef.current);
    if (countdownRef.current) clearInterval(countdownRef.current);
  }, []);

  useEffect(() => () => clearTimers(), [clearTimers]);

  useEffect(() => {
    if (stage !== "waiting") return;
    const id = setInterval(() => {
      setIsVibrating(true);
      setTimeout(() => setIsVibrating(false), 500);
    }, 4000);
    setIsVibrating(true);
    setTimeout(() => setIsVibrating(false), 500);
    return () => clearInterval(id);
  }, [stage]);

  function startPolling(id: string) {
    let secs = 60;
    setSecondsLeft(60);

    countdownRef.current = setInterval(() => {
      secs -= 1;
      setSecondsLeft(secs);
      if (secs <= 0) {
        clearTimers();
        setStage("failed");
        setErrorMsg("Payment timed out. Please try again.");
      }
    }, 1000);

    pollRef.current = setInterval(async () => {
      try {
        const res = await api.get<StkStatusResponse>(`/wallet/mpesa/status/${id}`);
        if (res.status === "SUCCESS") {
          clearTimers();
          setStage("success");
        } else if (res.status === "FAILED") {
          clearTimers();
          setStage("failed");
          setErrorMsg(res.resultDesc ?? "Payment was declined or cancelled.");
        }
      } catch {
        // network hiccup — keep polling
      }
    }, 3000);
  }

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    setStage("pushing");
    try {
      const res = await api.post<StkPushResponse>("/wallet/stk-push", { phone: `+254${phone}` });
      setCheckoutId(res.checkoutRequestId);
      setSimMode(res.simMode);
      setStage("waiting");
      startPolling(res.checkoutRequestId);
    } catch (err) {
      setStage("failed");
      setErrorMsg(err instanceof ApiError ? err.message : "Failed to send STK push. Try again.");
    }
  }

  function handleRetry() {
    clearTimers();
    setStage("phone");
    setErrorMsg("");
    setCheckoutId("");
  }

  const circumference = 2 * Math.PI * 28;
  const dashOffset = circumference * (1 - secondsLeft / 60);

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="bg-white w-full sm:max-w-sm rounded-t-2xl sm:rounded-2xl shadow-2xl overflow-hidden">

        {stage === "phone" && (
          <div>
            <div className="bg-gradient-to-br from-green-500 to-green-700 px-6 pt-8 pb-10 text-white text-center relative overflow-hidden">
              <div className="absolute -top-6 -right-6 w-32 h-32 rounded-full bg-white/10" />
              <div className="absolute -bottom-8 -left-8 w-40 h-40 rounded-full bg-white/5" />
              <div className="relative z-10">
                <div className="w-14 h-14 bg-white/20 rounded-xl flex items-center justify-center mx-auto mb-3">
                  <Smartphone className="w-7 h-7 text-white" />
                </div>
                <p className="text-xl font-bold">M-Pesa Payment</p>
                <p className="text-green-100 text-sm mt-0.5">KES {MEMBERSHIP_COST} · Membership activation</p>
              </div>
            </div>

            <form onSubmit={handleSend} className="px-6 py-6 space-y-5 -mt-4">
              <div className="bg-white rounded-xl shadow-md p-5 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">M-Pesa Number</label>
                  <div className="flex items-center border-2 border-slate-200 rounded-lg overflow-hidden focus-within:border-green-500 transition-colors">
                    <span className="px-3 py-3 bg-slate-50 text-sm font-semibold text-slate-600 border-r border-slate-200 select-none">+254</span>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 9))}
                      placeholder="7XXXXXXXX"
                      required
                      pattern="\d{9}"
                      className="flex-1 px-3 py-3 text-sm text-slate-900 placeholder-slate-400 outline-none bg-white"
                      autoFocus
                    />
                  </div>
                  <p className="text-xs text-slate-400 mt-1.5">A payment prompt will be sent to this number</p>
                </div>

                <div className="bg-green-50 rounded-lg p-3 space-y-1.5">
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-500">Membership activation</span>
                    <span className="font-semibold text-slate-900">KES {MEMBERSHIP_COST}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-500">Bonus credited</span>
                    <span className="font-semibold text-green-600">+ KES 20</span>
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={phone.length !== 9}
                className="w-full bg-green-600 hover:bg-green-700 active:bg-green-800 disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold py-3.5 rounded-xl transition-all duration-150 text-sm flex items-center justify-center gap-2 btn-micro"
              >
                <Smartphone className="w-4 h-4" />
                Send STK Push
              </button>
              <button type="button" onClick={onClose} className="w-full text-slate-400 hover:text-slate-600 text-sm py-1 transition-colors">
                Cancel
              </button>
            </form>
          </div>
        )}

        {stage === "pushing" && (
          <div className="px-6 py-12 flex flex-col items-center">
            <div className="relative w-24 h-24 mb-8">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="absolute inset-0 rounded-full border-2 border-green-400 animate-ripple-out"
                  style={{ animationDelay: `${i * 0.6}s` }}
                />
              ))}
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="w-14 h-14 bg-green-100 rounded-full flex items-center justify-center">
                  <Smartphone className="w-7 h-7 text-green-600" />
                </div>
              </div>
            </div>

            <div className="flex items-end gap-1 mb-5">
              {[3, 5, 7, 9, 11].map((h, i) => (
                <div
                  key={i}
                  className="w-2 bg-green-500 rounded-[2px] origin-bottom"
                  style={{ height: `${h * 3}px`, animation: `signal-rise 0.6s ease-out ${i * 0.12}s both` }}
                />
              ))}
            </div>

            <p className="text-base font-semibold text-slate-800 mb-1">Sending to your phone</p>
            <div className="flex items-center gap-1">
              {[0, 1, 2].map((i) => (
                <div key={i} className="w-2 h-2 bg-green-500 rounded-full animate-pulse-dot" style={{ animationDelay: `${i * 0.25}s` }} />
              ))}
            </div>
          </div>
        )}

        {stage === "waiting" && (
          <div className="px-6 py-8 flex flex-col items-center">
            <div className="relative w-32 h-32 mb-6">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="absolute inset-0 rounded-full border-2 border-green-300 animate-ripple-out"
                  style={{ animationDelay: `${i * 0.7}s` }}
                />
              ))}
              <div className={`absolute inset-0 flex items-center justify-center transition-transform ${isVibrating ? "animate-phone-vibrate" : ""}`}>
                <div className="w-16 h-16 bg-green-600 rounded-xl flex items-center justify-center shadow-lg shadow-green-200">
                  <Smartphone className="w-8 h-8 text-white" />
                </div>
                <div className="absolute -top-1 -right-1 w-6 h-6 bg-red-500 rounded-full flex items-center justify-center animate-badge-pop">
                  <span className="text-white text-xs font-bold">1</span>
                </div>
              </div>
            </div>

            <p className="text-base font-bold text-slate-900 mb-1">Check your phone</p>
            <p className="text-sm text-slate-500 text-center mb-1">
              STK push sent to <strong className="text-slate-700">+254{phone}</strong>
            </p>
            <p className="text-sm text-slate-400 text-center mb-6">Enter your M-Pesa PIN to complete payment</p>

            {simMode && (
              <div className="w-full bg-amber-50 border border-amber-200 rounded-lg px-4 py-2.5 mb-4 text-center">
                <p className="text-xs text-amber-700 font-medium">Simulation mode — auto-completing in a moment</p>
              </div>
            )}

            <div className="relative w-16 h-16 mb-6">
              <svg className="w-16 h-16 -rotate-90" viewBox="0 0 64 64">
                <circle cx="32" cy="32" r="28" fill="none" stroke="#e2e8f0" strokeWidth="4" />
                <circle
                  cx="32" cy="32" r="28" fill="none"
                  stroke={secondsLeft > 20 ? "#16a34a" : secondsLeft > 10 ? "#d97706" : "#dc2626"}
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={dashOffset}
                  style={{ transition: "stroke-dashoffset 1s linear, stroke 0.3s" }}
                />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <span className={`text-sm font-bold tabular-nums ${secondsLeft <= 10 ? "text-red-600" : "text-slate-700"}`}>
                  {secondsLeft}
                </span>
              </div>
            </div>

            <div className="w-full space-y-2.5 mb-6">
              <Step n={1} text="Open the M-Pesa notification" done />
              <Step n={2} text="Enter your M-Pesa PIN" done={false} />
              <Step n={3} text="Confirm payment of KES 150" done={false} />
            </div>

            <button onClick={() => { clearTimers(); onClose(); }} className="text-sm text-slate-400 hover:text-slate-600 transition-colors">
              Cancel payment
            </button>
          </div>
        )}

        {stage === "success" && <SuccessStage onClose={onClose} phone={phone} />}

        {stage === "failed" && (
          <div className="px-6 py-10 flex flex-col items-center">
            <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mb-5 animate-burst-scale">
              <XCircle className="w-10 h-10 text-red-600" />
            </div>
            <p className="text-lg font-bold text-slate-900 mb-1">Payment failed</p>
            <p className="text-sm text-slate-500 text-center mb-6">{errorMsg}</p>
            <button
              onClick={handleRetry}
              className="w-full bg-slate-900 hover:bg-slate-800 text-white font-semibold py-3 rounded-xl text-sm transition-colors mb-2 btn-micro"
            >
              Try again
            </button>
            <button onClick={onClose} className="text-sm text-slate-400 hover:text-slate-600 transition-colors">
              Cancel
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function SuccessStage({ onClose, phone }: { onClose: () => void; phone: string }) {
  useEffect(() => {
    const t = setTimeout(onClose, 3200);
    return () => clearTimeout(t);
  }, [onClose]);

  const confettiItems = [
    { cx: "-60px", cy: "-70px", cr: "-30deg", color: "#16a34a", delay: "0s" },
    { cx: "60px",  cy: "-70px", cr: "30deg",  color: "#2563eb", delay: "0.05s" },
    { cx: "-80px", cy: "0px",   cr: "-45deg", color: "#d97706", delay: "0.1s" },
    { cx: "80px",  cy: "0px",   cr: "45deg",  color: "#dc2626", delay: "0.08s" },
    { cx: "-50px", cy: "60px",  cr: "20deg",  color: "#7c3aed", delay: "0.12s" },
    { cx: "50px",  cy: "60px",  cr: "-20deg", color: "#0891b2", delay: "0.06s" },
    { cx: "0px",   cy: "-85px", cr: "0deg",   color: "#16a34a", delay: "0.15s" },
    { cx: "0px",   cy: "80px",  cr: "0deg",   color: "#2563eb", delay: "0.03s" },
  ];

  return (
    <div className="px-6 py-12 flex flex-col items-center relative overflow-hidden">
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        {confettiItems.map((c, i) => (
          <div
            key={i}
            className="absolute w-3 h-3 rounded-sm"
            style={{
              backgroundColor: c.color,
              // @ts-expect-error css custom properties
              "--cx": c.cx, "--cy": c.cy, "--cr": c.cr,
              animation: `confetti-fly 0.9s cubic-bezier(0.25, 0.46, 0.45, 0.94) ${c.delay} both`,
            }}
          />
        ))}
      </div>

      <div className="relative w-24 h-24 mb-6">
        <div className="w-24 h-24 bg-green-100 rounded-full animate-burst-scale" />
        <div className="absolute inset-0 flex items-center justify-center">
          <svg className="w-12 h-12" viewBox="0 0 48 48" fill="none">
            <path
              d="M12 25l8 8 16-16"
              stroke="#16a34a"
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray="40"
              strokeDashoffset="40"
              style={{ animation: "check-draw 0.4s ease-out 0.3s forwards" }}
            />
          </svg>
        </div>
      </div>

      <div className="text-center animate-slide-up-fade" style={{ animationDelay: "0.35s", opacity: 0 }}>
        <p className="text-2xl font-bold text-slate-900">Payment confirmed!</p>
        <p className="text-sm text-slate-500 mt-1">KES 150 · M-Pesa · +254{phone}</p>
      </div>

      <div
        className="mt-5 bg-green-50 border border-green-200 rounded-xl px-6 py-4 text-center w-full animate-slide-up-fade"
        style={{ animationDelay: "0.55s", opacity: 0 }}
      >
        <p className="text-base font-bold text-green-700">Welcome to GETPAID!</p>
        <p className="text-sm text-green-600 mt-0.5">+ KES 20 bonus credited · Membership active</p>
      </div>
    </div>
  );
}

function Step({ n, text, done }: { n: number; text: string; done: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <div className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 text-xs font-bold transition-all duration-500 ${done ? "bg-green-500 text-white" : "bg-slate-100 text-slate-400"}`}>
        {done ? <CheckCircle2 className="w-4 h-4" /> : n}
      </div>
      <span className={`text-sm transition-colors duration-500 ${done ? "text-slate-800 font-medium" : "text-slate-400"}`}>{text}</span>
    </div>
  );
}

// ─── Withdraw tab ─────────────────────────────────────────────────────────────
function WithdrawTab({ balance, isActivated }: { balance: number; isActivated: boolean }) {
  const [phone, setPhone] = useState("");
  const [amount, setAmount] = useState("");
  const [submitted, setSubmitted] = useState(false);

  if (!isActivated) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl shadow-card p-5 flex flex-col items-center py-10 text-center">
        <div className="w-12 h-12 bg-amber-50 border border-amber-100 rounded-full flex items-center justify-center mb-3">
          <Lock className="w-6 h-6 text-amber-500" />
        </div>
        <p className="text-sm font-medium text-slate-700">Activate your membership to withdraw</p>
        <p className="text-xs text-slate-400 mt-1">Withdrawals are available to active members only.</p>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl shadow-card p-5 flex flex-col items-center py-10 text-center">
        <div className="w-14 h-14 bg-emerald-50 border border-emerald-100 rounded-full flex items-center justify-center mb-4">
          <CheckCircle2 className="w-7 h-7 text-emerald-600" />
        </div>
        <p className="text-base font-semibold text-slate-900">Request received</p>
        <p className="text-sm text-slate-500 mt-1">Processing withdrawal to <strong>+254{phone}</strong>.</p>
        <button
          onClick={() => { setSubmitted(false); setPhone(""); setAmount(""); }}
          className="mt-5 text-sm text-sky-600 font-medium hover:underline"
        >
          Make another request
        </button>
      </div>
    );
  }

  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-card p-5">
      <div className="flex items-center gap-3 mb-5">
        <div className="w-9 h-9 rounded-lg bg-sky-50 border border-sky-100 flex items-center justify-center flex-shrink-0">
          <SendHorizonal className="w-4 h-4 text-sky-600" />
        </div>
        <div>
          <h2 className="text-sm font-semibold text-slate-900 leading-tight">Withdraw</h2>
          <p className="text-xs text-slate-400">Send earnings to your M-Pesa</p>
        </div>
      </div>
      <form onSubmit={(e) => { e.preventDefault(); setSubmitted(true); }} className="space-y-4">
        <div className="space-y-1.5">
          <label className="block text-sm font-medium text-slate-700">M-Pesa phone number</label>
          <div className="flex items-center border border-slate-300 rounded-lg overflow-hidden focus-within:ring-2 focus-within:ring-sky-500 focus-within:border-sky-500 transition-colors">
            <span className="px-3 py-2.5 bg-slate-50 text-sm text-slate-500 font-medium border-r border-slate-300 select-none">+254</span>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 9))}
              placeholder="7XXXXXXXX"
              required
              pattern="\d{9}"
              className="flex-1 px-3 py-2.5 text-sm text-slate-900 placeholder-slate-400 outline-none"
            />
          </div>
        </div>
        <div className="space-y-1.5">
          <label className="block text-sm font-medium text-slate-700">Amount (KES)</label>
          <input
            type="number"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0"
            min="10"
            max={balance}
            required
            className="block w-full px-4 py-2.5 border border-slate-300 rounded-lg text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500 transition-colors"
          />
          <p className="text-xs text-slate-400">Available: {formatKES(balance)}</p>
        </div>
        <button
          type="submit"
          className="w-full bg-sky-500 hover:bg-sky-600 text-white font-semibold py-2.5 rounded-lg transition-colors text-sm btn-micro"
        >
          Request withdrawal
        </button>
      </form>
    </div>
  );
}

function WalletSkeleton() {
  return (
    <div className="space-y-8 animate-pulse">
      <div className="space-y-2">
        <div className="h-8 bg-slate-200 rounded w-28" />
        <div className="h-3 bg-slate-200 rounded w-48" />
      </div>
      <div className="h-40 bg-slate-200 rounded-xl" />
      <div className="h-44 bg-slate-200 rounded-xl" />
      <div className="h-64 bg-slate-200 rounded-xl" />
    </div>
  );
}
