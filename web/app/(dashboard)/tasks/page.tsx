"use client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { api, ApiError } from "@/lib/api";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { formatKES } from "@/lib/shared";
import Link from "next/link";
import type { TasksResponse, VideoProgressResponse, WalletResponse, VideoWithProgress, AiTaskListItem, AiTask } from "@/lib/types";
import {
  Play, CheckCircle2, Lock, ChevronDown, ChevronUp,
  Video, Brain, Zap, Trophy, ArrowLeftRight, Tag, FileText, PenLine,
  Clock, XCircle,
} from "lucide-react";

// ── YT IFrame API singleton ────────────────────────────────────────────────
const ytCallbacks: Array<() => void> = [];
let ytReady = false;
let ytLoading = false;

function onYTReady(cb: () => void) {
  if (ytReady) { cb(); return; }
  ytCallbacks.push(cb);
  if (ytLoading) return;
  ytLoading = true;
  const tag = document.createElement("script");
  tag.src = "https://www.youtube.com/iframe_api";
  document.head.appendChild(tag);
  (window as any).onYouTubeIframeAPIReady = () => {
    ytReady = true;
    ytCallbacks.splice(0).forEach((fn) => fn());
  };
}

const AI_CATEGORY_META: Record<string, { label: string; icon: React.ElementType }> = {
  RESPONSE_COMPARISON: { label: "Response Comparison", icon: ArrowLeftRight },
  DATA_ANNOTATION:     { label: "Data Annotation",     icon: Tag },
  TRANSCRIPTION:       { label: "Transcription",        icon: FileText },
  PROMPT_WRITING:      { label: "Prompt Writing",       icon: PenLine },
};

export default function TasksPage() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["tasks"],
    queryFn: () => api.get<TasksResponse>("/tasks"),
  });
  const { data: walletData } = useQuery({
    queryKey: ["wallet"],
    queryFn: () => api.get<WalletResponse>("/wallet"),
  });

  if (isLoading) return <TasksSkeleton />;

  const { videos = [], aiTasks = [], completedToday = 0, dailyLimit = 5, canEarnMore = true } = data ?? {};
  const isActivated = !!walletData?.membership?.isActive;
  const atLimit = isActivated && completedToday >= dailyLimit;

  return (
    <div className="space-y-8 page-enter">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Tasks</h1>
          <p className="text-sm text-slate-500 mt-1">Complete tasks to earn virtual credits.</p>
        </div>
        {isActivated && (
          <Badge variant={atLimit ? "danger" : "default"}>
            {completedToday}/{dailyLimit} done
          </Badge>
        )}
      </div>

      {!isActivated && (
        <div className="relative overflow-hidden bg-gradient-to-r from-sky-500 to-sky-600 rounded-xl p-5 text-white shadow-md">
          <div className="absolute -right-4 -top-4 w-32 h-32 rounded-full bg-white/10 blur-2xl pointer-events-none" />
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center flex-shrink-0">
              <Zap className="w-5 h-5 text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold">Activate to earn rewards</p>
              <p className="text-xs text-sky-100 mt-0.5">Watch videos free — rewards and AI tasks unlock after activation.</p>
            </div>
            <Link href="/wallet" className="flex-shrink-0 px-4 py-2 bg-white text-sky-700 text-xs font-semibold rounded-lg hover:bg-sky-50 transition-colors btn-micro">
              Activate
            </Link>
          </div>
        </div>
      )}

      {isActivated && (
        <div className="bg-white border border-slate-200 rounded-xl shadow-card p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-violet-50 border border-violet-100 flex items-center justify-center">
                <Trophy className="w-4 h-4 text-violet-600" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-slate-900">Daily progress</h2>
                <p className="text-xs text-slate-400">
                  {atLimit ? "All done for today!" : `${dailyLimit - completedToday} task${dailyLimit - completedToday !== 1 ? "s" : ""} remaining`}
                </p>
              </div>
            </div>
            <Badge variant={atLimit ? "success" : "default"}>{completedToday}/{dailyLimit}</Badge>
          </div>
          <div className="flex gap-2">
            {[...Array(dailyLimit)].map((_, i) => (
              <div
                key={i}
                className={`h-2.5 flex-1 rounded-full transition-all duration-500 ${i < completedToday ? "bg-violet-500" : "bg-slate-100"}`}
              />
            ))}
          </div>
          {atLimit && (
            <p className="text-xs text-slate-400 mt-3">Your earnings have been credited to your wallet. Come back tomorrow!</p>
          )}
        </div>
      )}

      <section>
        <div className="flex items-center gap-2 mb-4">
          <div className="w-7 h-7 rounded-md bg-red-50 border border-red-100 flex items-center justify-center">
            <Video className="w-3.5 h-3.5 text-red-500" />
          </div>
          <h2 className="text-sm font-semibold text-slate-700">Video Tasks</h2>
        </div>
        {videos.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl shadow-card p-10 text-center">
            <Video className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            <p className="text-sm text-slate-400">No videos available right now. Check back soon.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {videos.map((video, i) => (
              <VideoTaskCard
                key={video.id}
                index={i + 1}
                video={video}
                isActivated={isActivated}
                canEarnMore={canEarnMore}
                onComplete={() => {
                  qc.invalidateQueries({ queryKey: ["tasks"] });
                  qc.invalidateQueries({ queryKey: ["wallet"] });
                }}
              />
            ))}
          </div>
        )}
      </section>

      {aiTasks.length > 0 && (
        <section>
          <div className="flex items-center gap-2 mb-4">
            <div className="w-7 h-7 rounded-md bg-violet-50 border border-violet-100 flex items-center justify-center">
              <Brain className="w-3.5 h-3.5 text-violet-600" />
            </div>
            <h2 className="text-sm font-semibold text-slate-700">AI Data Tasks</h2>
          </div>
          <div className="space-y-3">
            {aiTasks.map((task) =>
              task.locked ? (
                <LockedAiTaskCard key={task.id} task={task} />
              ) : (
                <AiTaskCard
                  key={task.id}
                  task={task}
                  onSubmit={() => qc.invalidateQueries({ queryKey: ["tasks"] })}
                />
              )
            )}
          </div>
        </section>
      )}
    </div>
  );
}

function VideoTaskCard({
  index, video, isActivated, canEarnMore, onComplete,
}: {
  index: number;
  video: VideoWithProgress;
  isActivated: boolean;
  canEarnMore: boolean;
  onComplete: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [rewarded, setRewarded] = useState(video.isRewarded);
  const [watched, setWatched] = useState(false);
  const [embedError, setEmbedError] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<any>(null);

  const completeMutation = useMutation({
    mutationFn: () =>
      api.post<VideoProgressResponse>(`/tasks/videos/${video.id}/progress`, {
        watchedSeconds: video.duration ?? 600,
        percentWatched: 100,
      }),
    onSuccess: (res) => {
      if (res.rewarded) {
        setRewarded(true);
        setOpen(false);
        onComplete();
      }
    },
  });

  useEffect(() => {
    if (!open || rewarded || !containerRef.current) return;

    let active = true;
    setEmbedError(false);

    onYTReady(() => {
      if (!active || !containerRef.current) return;

      playerRef.current = new (window as any).YT.Player(containerRef.current, {
        videoId: video.youtubeId,
        width: "100%",
        height: "100%",
        playerVars: { rel: 0, modestbranding: 1, origin: window.location.origin },
        events: {
          onStateChange: ({ data }: { data: number }) => {
            if (data === 0 && active) {
              if (isActivated) {
                completeMutation.mutate();
              } else {
                setWatched(true);
                setOpen(false);
              }
            }
          },
          onError: () => { if (active) setEmbedError(true); },
        },
      });
    });

    return () => {
      active = false;
      try { playerRef.current?.destroy?.(); } catch {}
      playerRef.current = null;
    };
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  const canOpen = !rewarded && (!isActivated || canEarnMore);

  return (
    <div className={cn(
      "bg-white border rounded-xl shadow-card p-4",
      rewarded ? "border-emerald-200" : "border-slate-200"
    )}>
      <div className="flex items-start gap-4">
        <button
          onClick={() => canOpen && setOpen((v) => !v)}
          disabled={!canOpen}
          className="relative w-24 h-16 rounded-lg overflow-hidden flex-shrink-0 bg-slate-900 disabled:cursor-default"
        >
          <Image
            src={video.thumbnail ?? `https://img.youtube.com/vi/${video.youtubeId}/mqdefault.jpg`}
            alt=""
            fill
            className="object-cover"
            unoptimized
          />
          {!open && !rewarded && (
            <span className="absolute inset-0 flex items-center justify-center bg-black/40">
              <span className="w-8 h-8 bg-red-600 rounded-full flex items-center justify-center">
                <Play className="w-3.5 h-3.5 text-white fill-white ml-0.5" />
              </span>
            </span>
          )}
          {rewarded && (
            <span className="absolute inset-0 flex items-center justify-center bg-emerald-600/80">
              <CheckCircle2 className="w-7 h-7 text-white" />
            </span>
          )}
          <span className="absolute top-1 left-1 bg-black/60 text-white text-[10px] font-bold px-1.5 py-0.5 rounded">
            #{index}
          </span>
        </button>

        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <h3 className="text-sm font-medium text-slate-900 leading-snug line-clamp-2">{video.title}</h3>
            {(rewarded || isActivated) && (
              <Badge variant={rewarded ? "success" : "info"} className="flex-shrink-0 whitespace-nowrap">
                {rewarded ? "Done" : `+${formatKES(video.reward)}`}
              </Badge>
            )}
          </div>

          <div className="flex items-center gap-3 mt-2">
            {canOpen && (
              <button
                onClick={() => setOpen((v) => !v)}
                className="inline-flex items-center gap-1 text-xs font-medium text-sky-600 hover:text-sky-700"
              >
                {open
                  ? <><ChevronUp className="w-3 h-3" /> Minimize</>
                  : <><Play className="w-3 h-3" /> {isActivated ? "Watch to earn" : "Watch"}</>
                }
              </button>
            )}
            {rewarded && (
              <span className="text-xs font-medium text-emerald-600">+{formatKES(video.reward)} earned</span>
            )}
            {isActivated && !canEarnMore && !rewarded && (
              <span className="text-xs text-amber-600">daily limit reached</span>
            )}
          </div>
        </div>
      </div>

      {open && !rewarded && (
        <div className="mt-4">
          {embedError ? (
            <div className="bg-amber-50 border border-amber-200 rounded-lg px-4 py-3 text-sm text-amber-800">
              This video can&apos;t be embedded.{" "}
              <a href={`https://www.youtube.com/watch?v=${video.youtubeId}`} target="_blank" rel="noopener noreferrer" className="font-medium underline">
                Watch on YouTube →
              </a>
            </div>
          ) : (
            <>
              <div className="aspect-video rounded-lg overflow-hidden bg-slate-900">
                <div ref={containerRef} className="w-full h-full" />
              </div>
              <p className="mt-2 text-xs text-center text-slate-400">
                {completeMutation.isPending
                  ? "Crediting reward…"
                  : isActivated
                  ? `Watch the full video to earn +${formatKES(video.reward)}`
                  : "Watch the full video — activate your account to claim the reward"}
              </p>
            </>
          )}
        </div>
      )}

      {watched && !rewarded && !open && (
        <div className="mt-4 bg-sky-50 border border-sky-200 rounded-lg px-4 py-3 flex items-center justify-between gap-3">
          <p className="text-sm font-medium text-sky-900">
            Activate your account to claim +{formatKES(video.reward)}
          </p>
          <Link href="/wallet" className="flex-shrink-0 px-4 py-1.5 bg-sky-500 text-white text-xs font-semibold rounded-lg hover:bg-sky-600 transition-colors btn-micro">
            Activate
          </Link>
        </div>
      )}

      {rewarded && (
        <div className="mt-4 bg-emerald-50 border border-emerald-200 rounded-lg px-4 py-3 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
          <p className="text-sm font-medium text-emerald-700">+{formatKES(video.reward)} credited to your wallet</p>
        </div>
      )}
    </div>
  );
}

function LockedAiTaskCard({ task }: { task: AiTaskListItem }) {
  const meta = AI_CATEGORY_META[task.category];
  const CategoryIcon = meta?.icon ?? Brain;

  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-card p-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center flex-shrink-0">
            <Lock className="w-4 h-4 text-slate-400" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap mb-0.5">
              <span className="text-sm font-medium text-slate-500 truncate">{task.title}</span>
              <Badge variant="secondary">{meta?.label ?? task.category}</Badge>
            </div>
            <p className="text-xs text-slate-400">+{formatKES(task.reward)} · Activate membership to unlock</p>
          </div>
        </div>
        <Link href="/wallet" className="flex-shrink-0 px-3 py-1.5 bg-sky-500 text-white text-xs font-semibold rounded-lg hover:bg-sky-600 transition-colors btn-micro">
          Activate
        </Link>
      </div>
    </div>
  );
}

function AiTaskCard({ task, onSubmit }: { task: AiTaskListItem; onSubmit: () => void }) {
  const [open, setOpen] = useState(false);
  const [fullTask, setFullTask] = useState<AiTask | null>(null);
  const [response, setResponse] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const alreadySubmitted = task.submissionStatus !== null;
  const isApproved = task.submissionStatus === "APPROVED";
  const isPending  = task.submissionStatus === "PENDING";
  const isRejected = task.submissionStatus === "REJECTED";

  const meta = AI_CATEGORY_META[task.category];
  const CategoryIcon = meta?.icon ?? Brain;

  async function handleOpen() {
    if (alreadySubmitted) return;
    setOpen((v) => !v);
    if (!fullTask && !open) {
      try {
        const data = await api.get<AiTask & { submissionStatus: string | null }>(`/tasks/ai/${task.id}`);
        setFullTask(data);
      } catch {}
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await api.post(`/tasks/ai/${task.id}/submit`, { response });
      setOpen(false);
      onSubmit();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Submission failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className={cn(
      "bg-white border rounded-xl shadow-card p-4",
      isApproved ? "border-emerald-200" : isPending ? "border-amber-200" : isRejected ? "border-red-200" : "border-slate-200"
    )}>
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <div className={cn(
            "w-9 h-9 rounded-lg border flex items-center justify-center flex-shrink-0",
            isApproved ? "bg-emerald-50 border-emerald-100" :
            isPending  ? "bg-amber-50 border-amber-100" :
            isRejected ? "bg-red-50 border-red-100" :
            "bg-violet-50 border-violet-100"
          )}>
            {isApproved ? <CheckCircle2 className="w-4 h-4 text-emerald-600" /> :
             isPending  ? <Clock className="w-4 h-4 text-amber-500" /> :
             isRejected ? <XCircle className="w-4 h-4 text-red-500" /> :
             <CategoryIcon className="w-4 h-4 text-violet-600" />}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap mb-0.5">
              <span className="text-sm font-medium text-slate-900">{task.title}</span>
              <Badge variant="secondary">{meta?.label ?? task.category}</Badge>
              {isApproved && <Badge variant="success">Approved</Badge>}
              {isPending  && <Badge variant="warning">Pending review</Badge>}
              {isRejected && <Badge variant="danger">Rejected — retry</Badge>}
            </div>
            <p className="text-xs text-slate-400">+{formatKES(task.reward)}</p>
          </div>
        </div>
        {!alreadySubmitted && (
          <button
            onClick={handleOpen}
            className="flex-shrink-0 inline-flex items-center gap-1 text-xs font-medium text-sky-600 hover:text-sky-700"
          >
            {open ? <><ChevronUp className="w-3.5 h-3.5" /> Collapse</> : <><ChevronDown className="w-3.5 h-3.5" /> Open task</>}
          </button>
        )}
      </div>

      {open && !alreadySubmitted && (
        <div className="mt-4 space-y-4 border-t border-slate-100 pt-4">
          {!fullTask ? (
            <div className="h-20 bg-slate-100 rounded-lg animate-pulse" />
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-1.5">Task</p>
                <p className="text-sm text-slate-800 whitespace-pre-wrap">{fullTask.prompt}</p>
              </div>
              {fullTask.rubric && (
                <div>
                  <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-1.5">Instructions</p>
                  <p className="text-xs text-slate-600 whitespace-pre-wrap">{fullTask.rubric}</p>
                </div>
              )}
              {fullTask.category === "RESPONSE_COMPARISON" && fullTask.options && (
                <div className="grid sm:grid-cols-2 gap-3">
                  <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
                    <p className="text-xs font-bold text-slate-400 mb-1.5">Response A</p>
                    <p className="text-sm text-slate-800 whitespace-pre-wrap">{fullTask.options.a}</p>
                  </div>
                  <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
                    <p className="text-xs font-bold text-slate-400 mb-1.5">Response B</p>
                    <p className="text-sm text-slate-800 whitespace-pre-wrap">{fullTask.options.b}</p>
                  </div>
                </div>
              )}
              <div>
                <label className="text-xs font-semibold text-slate-400 uppercase tracking-wide block mb-1.5">Your response</label>
                <textarea
                  value={response}
                  onChange={(e) => setResponse(e.target.value)}
                  rows={5}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent resize-y"
                  placeholder="Write your response here (min. 30 characters)…"
                  required
                />
                <p className="text-xs text-slate-400 mt-1">{response.length} characters</p>
              </div>
              {error && <p className="text-sm text-red-600">{error}</p>}
              <button
                type="submit"
                disabled={loading || response.trim().length < 30}
                className="inline-flex items-center gap-2 px-5 py-2 bg-sky-500 hover:bg-sky-600 text-white text-sm font-semibold rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors btn-micro"
              >
                {loading ? "Submitting…" : "Submit for review"}
              </button>
            </form>
          )}
        </div>
      )}
    </div>
  );
}

function TasksSkeleton() {
  return (
    <div className="space-y-8 animate-pulse">
      <div className="space-y-2">
        <div className="h-8 bg-slate-200 rounded w-32" />
        <div className="h-3 bg-slate-200 rounded w-52" />
      </div>
      <div className="h-28 bg-slate-200 rounded-xl" />
      <div className="space-y-4">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="h-24 bg-slate-200 rounded-xl" />
        ))}
      </div>
    </div>
  );
}
