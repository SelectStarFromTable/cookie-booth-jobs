/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useCallback, type ReactNode } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Plus,
  Trash2,
  Shuffle,
  Users,
  Cookie,
  Coins,
  Megaphone,
  Package,
  LayoutDashboard,
  Sparkles,
  RotateCcw,
} from 'lucide-react';

interface Girl {
  id: string;
  name: string;
}

type JobId = 'greeter' | 'sales' | 'money' | 'runner' | 'organizer';

interface JobDefinition {
  id: JobId;
  title: string;
  description: string;
  renderIcon: () => ReactNode;
}

interface Assignment {
  girlId: string;
  girlName: string;
  jobId: JobId;
}

interface PersistedState {
  girls: Girl[];
  assignments: Assignment[];
  round: number;
  lastJobByGirl: Record<string, JobId>;
}

const STORAGE_KEY = 'cookie-booth-jobs:v1';

const JOBS: JobDefinition[] = [
  {
    id: 'greeter',
    title: 'Greeter',
    renderIcon: () => <Megaphone className="w-5 h-5" />,
    description: 'Welcomes customers and invites them to the booth with a smile!',
  },
  {
    id: 'sales',
    title: 'Sales Expert',
    renderIcon: () => <Cookie className="w-5 h-5" />,
    description: 'Explains the different cookie flavors and helps customers choose.',
  },
  {
    id: 'money',
    title: 'Money Manager',
    renderIcon: () => <Coins className="w-5 h-5" />,
    description: 'Handles the cash box and records sales on the app.',
  },
  {
    id: 'runner',
    title: 'Cookie Runner',
    renderIcon: () => <Package className="w-5 h-5" />,
    description: 'Retrieves cookie boxes from the stash and restocks the table.',
  },
  {
    id: 'organizer',
    title: 'Booth Organizer',
    renderIcon: () => <LayoutDashboard className="w-5 h-5" />,
    description: 'Keeps the booth looking neat and tidy for our customers.',
  },
];

const JOB_MAP: Record<JobId, JobDefinition> = Object.fromEntries(
  JOBS.map((job) => [job.id, job]),
) as Record<JobId, JobDefinition>;

function fisherYatesShuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Generates fair assignments using Fisher-Yates shuffling while minimizing
 * (and eliminating whenever possible) back-to-back repeat jobs for each scout.
 */
function generateFairAssignments(
  girls: Girl[],
  lastJobByGirl: Record<string, JobId>,
): Assignment[] {
  if (girls.length === 0) return [];

  const jobPool: JobId[] = girls.map((_, i) => JOBS[i % JOBS.length].id);
  const maxAttempts = 40;

  let bestAssignments: Assignment[] = [];
  let lowestRepeats = Number.POSITIVE_INFINITY;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const shuffledGirls = fisherYatesShuffle(girls);
    const shuffledJobs = fisherYatesShuffle(jobPool);

    let repeats = 0;
    const candidate: Assignment[] = shuffledGirls.map((girl, index) => {
      const jobId = shuffledJobs[index];
      if (lastJobByGirl[girl.id] === jobId) {
        repeats++;
      }
      return {
        girlId: girl.id,
        girlName: girl.name,
        jobId,
      };
    });

    if (repeats === 0) {
      return candidate;
    }

    if (repeats < lowestRepeats) {
      lowestRepeats = repeats;
      bestAssignments = candidate;
    }
  }

  return bestAssignments;
}

function loadState(): PersistedState {
  const fallback: PersistedState = {
    girls: [],
    assignments: [],
    round: 0,
    lastJobByGirl: {},
  };

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    return {
      girls: Array.isArray(parsed.girls) ? parsed.girls : [],
      assignments: Array.isArray(parsed.assignments)
        ? parsed.assignments.filter((a) => a && a.jobId in JOB_MAP)
        : [],
      round: typeof parsed.round === 'number' ? parsed.round : 0,
      lastJobByGirl:
        parsed.lastJobByGirl && typeof parsed.lastJobByGirl === 'object'
          ? parsed.lastJobByGirl
          : {},
    };
  } catch {
    return fallback;
  }
}

export default function App() {
  const [initial] = useState<PersistedState>(() => loadState());
  const [girls, setGirls] = useState<Girl[]>(initial.girls);
  const [assignments, setAssignments] = useState<Assignment[]>(initial.assignments);
  const [round, setRound] = useState<number>(initial.round);
  const [lastJobByGirl, setLastJobByGirl] = useState<Record<string, JobId>>(
    initial.lastJobByGirl,
  );
  const [newName, setNewName] = useState('');
  const [isAssigning, setIsAssigning] = useState(false);

  useEffect(() => {
    try {
      const state: PersistedState = { girls, assignments, round, lastJobByGirl };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota or private-browsing errors
    }
  }, [girls, assignments, round, lastJobByGirl]);

  const addGirl = useCallback(() => {
    const trimmed = newName.trim();
    if (!trimmed) return;
    setGirls((prev) => [...prev, { id: crypto.randomUUID(), name: trimmed }]);
    setNewName('');
  }, [newName]);

  const removeGirl = (id: string) => {
    setGirls((prev) => prev.filter((g) => g.id !== id));
    setAssignments((prev) => prev.filter((a) => a.girlId !== id));
    setLastJobByGirl((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  };

  const assignJobs = () => {
    if (girls.length === 0 || isAssigning) return;

    setIsAssigning(true);

    window.setTimeout(() => {
      const newAssignments = generateFairAssignments(girls, lastJobByGirl);
      const updatedLastJobs: Record<string, JobId> = { ...lastJobByGirl };
      for (const item of newAssignments) {
        updatedLastJobs[item.girlId] = item.jobId;
      }

      setAssignments(newAssignments);
      setLastJobByGirl(updatedLastJobs);
      setRound((prev) => prev + 1);
      setIsAssigning(false);
    }, 650);
  };

  const clearAssignments = () => {
    setAssignments([]);
    setRound(0);
    setLastJobByGirl({});
  };

  return (
    <div className="min-h-dvh bg-[#fdfcf0] text-[#2d4a22] font-sans selection:bg-[#00ae58] selection:text-white">
      {/* Decorative Background Elements */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden opacity-5">
        <Cookie className="absolute top-10 left-10 w-32 h-32 rotate-12" />
        <Cookie className="absolute bottom-20 right-10 w-48 h-48 -rotate-12" />
        <Cookie className="absolute top-1/2 left-1/4 w-24 h-24 rotate-45" />
      </div>

      <div
        className="max-w-2xl mx-auto px-5 relative z-10"
        style={{
          paddingTop: 'max(2rem, env(safe-area-inset-top))',
          paddingBottom: 'max(2.5rem, env(safe-area-inset-bottom))',
        }}
      >
        {/* Header */}
        <header className="text-center mb-8">
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="inline-block p-3.5 bg-[#00ae58] rounded-full mb-3 shadow-lg shadow-green-200"
          >
            <Cookie className="w-9 h-9 text-white" />
          </motion.div>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight mb-1.5 text-[#1a3311]">
            Cookie Booth Jobs
          </h1>
          <p className="text-[#4a6b3c] font-medium">
            Fairly rotate roles for today&apos;s sale!
          </p>
        </header>

        <div className="space-y-6">
          {/* Input Section */}
          <section className="bg-white p-5 sm:p-6 rounded-3xl shadow-sm border border-[#e8f0e3]">
            <h2 className="flex items-center gap-2 text-lg font-semibold mb-4">
              <Users className="w-5 h-5 text-[#00ae58]" />
              Who&apos;s working today?
            </h2>
            <div className="flex gap-2">
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && addGirl()}
                placeholder="Enter scout's name..."
                autoCapitalize="words"
                enterKeyHint="done"
                className="flex-1 min-h-[48px] px-4 py-3 text-base rounded-xl border border-[#d1e0c9] focus:outline-none focus:ring-2 focus:ring-[#00ae58] focus:border-transparent transition-all"
              />
              <button
                type="button"
                onClick={addGirl}
                disabled={!newName.trim()}
                aria-label="Add scout"
                className="min-h-[48px] min-w-[48px] flex items-center justify-center bg-[#00ae58] text-white px-4 rounded-xl hover:bg-[#008c47] active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-md shadow-green-100"
              >
                <Plus className="w-6 h-6" />
              </button>
            </div>

            {/* Scouts List */}
            <div className="mt-5 flex flex-wrap gap-2">
              <AnimatePresence mode="popLayout">
                {girls.map((girl) => (
                  <motion.div
                    key={girl.id}
                    layout
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.8, opacity: 0 }}
                    className="flex items-center bg-[#f0f7eb] pl-3.5 pr-1 py-1 rounded-xl border border-[#d1e0c9]"
                  >
                    <span className="font-medium text-base mr-1">{girl.name}</span>
                    <button
                      type="button"
                      onClick={() => removeGirl(girl.id)}
                      aria-label={`Remove ${girl.name}`}
                      className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-[#7a966c] hover:text-red-600 active:bg-red-50 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </motion.div>
                ))}
              </AnimatePresence>
              {girls.length === 0 && (
                <p className="text-sm text-[#7a966c] italic w-full text-center py-4">
                  Add some names to get started!
                </p>
              )}
            </div>
          </section>

          {/* Action Button */}
          <div className="flex justify-center">
            <button
              type="button"
              onClick={assignJobs}
              disabled={girls.length === 0 || isAssigning}
              className="group relative min-h-[56px] bg-[#1a3311] text-white px-8 py-4 rounded-2xl font-bold text-lg flex items-center gap-3 hover:bg-[#2d4a22] transition-all shadow-xl disabled:opacity-50 disabled:cursor-not-allowed active:scale-95"
            >
              {isAssigning ? (
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}
                >
                  <Shuffle className="w-6 h-6" />
                </motion.div>
              ) : (
                <Shuffle className="w-6 h-6 group-hover:rotate-180 transition-transform duration-500" />
              )}
              {isAssigning
                ? 'Shuffling...'
                : round > 0
                  ? 'Rotate Jobs!'
                  : 'Assign Jobs!'}
              {!isAssigning && girls.length > 0 && (
                <motion.div
                  className="absolute -top-1 -right-1"
                  animate={{ scale: [1, 1.2, 1] }}
                  transition={{ repeat: Infinity, duration: 2 }}
                >
                  <Sparkles className="w-5 h-5 text-yellow-400 fill-yellow-400" />
                </motion.div>
              )}
            </button>
          </div>

          {/* Results Section */}
          <AnimatePresence>
            {assignments.length > 0 && !isAssigning && (
              <motion.section
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                className="space-y-4"
              >
                <div className="flex items-center justify-between px-1">
                  <div className="flex items-center gap-2">
                    <h2 className="text-xl font-bold text-[#1a3311]">
                      Current Assignments
                    </h2>
                    <span className="text-xs font-semibold text-[#00ae58] bg-[#e8f5e9] px-2.5 py-1 rounded-full">
                      Round {round}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={clearAssignments}
                    className="min-h-[44px] px-3 flex items-center gap-1.5 text-sm font-medium text-[#4a6b3c] hover:text-[#1a3311] active:bg-[#f0f7eb] rounded-lg transition-colors"
                  >
                    <RotateCcw className="w-4 h-4" />
                    Reset
                  </button>
                </div>
                <div className="grid gap-3.5">
                  {assignments.map((assignment, index) => {
                    const job = JOB_MAP[assignment.jobId];
                    return (
                      <motion.div
                        key={`${round}-${assignment.girlId}`}
                        initial={{ x: -16, opacity: 0 }}
                        animate={{ x: 0, opacity: 1 }}
                        transition={{ delay: index * 0.07 }}
                        className="bg-white p-4 sm:p-5 rounded-2xl shadow-sm border border-[#e8f0e3] flex items-start gap-4"
                      >
                        <div className="p-3 bg-[#f0f7eb] rounded-xl text-[#00ae58] shrink-0">
                          {job.renderIcon()}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-baseline justify-between gap-2 mb-1">
                            <h3 className="font-bold text-lg truncate">
                              {assignment.girlName}
                            </h3>
                            <span className="text-xs font-bold uppercase tracking-wider text-[#00ae58] bg-[#e8f5e9] px-2 py-0.5 rounded shrink-0">
                              {job.title}
                            </span>
                          </div>
                          <p className="text-sm text-[#4a6b3c] leading-relaxed">
                            {job.description}
                          </p>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              </motion.section>
            )}
          </AnimatePresence>
        </div>

        {/* Footer */}
        <footer className="mt-14 text-center text-[#7a966c] text-sm">
          <p>Made for Girl Scout Troops everywhere! 🍪</p>
        </footer>
      </div>
    </div>
  );
}
