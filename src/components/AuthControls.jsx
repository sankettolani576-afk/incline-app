import React from 'react';
import { LogOut, Cloud, CheckCircle2, AlertCircle } from 'lucide-react';
import { getStandaloneSignInUrl } from '../firebase';

export function AuthHeaderButton({ user, syncStatus, onSignIn, onSignOut, darkMode }) {
  if (user) {
    return (
      <div className="flex items-center gap-1.5">
        <div
          title={syncStatus === 'saving' ? 'Syncing your data…' : 'Synced to your account'}
          className={`hidden sm:flex items-center gap-1.5 pl-1 pr-2.5 py-1 rounded-full border text-[11px] font-semibold ${
            darkMode
              ? 'bg-slate-800/80 border-slate-700/80 text-slate-200'
              : 'bg-white border-slate-200 text-slate-700 shadow-xs'
          }`}
        >
          {user.photoURL ? (
            <img
              src={user.photoURL}
              alt=""
              className="w-5 h-5 rounded-full object-cover"
              referrerPolicy="no-referrer"
            />
          ) : (
            <span className="w-5 h-5 rounded-full bg-indigo-600 text-white text-[10px] font-bold flex items-center justify-center">
              {(user.displayName || user.email || 'U')[0].toUpperCase()}
            </span>
          )}
          <span className="max-w-[90px] truncate">{(user.displayName || 'Account').split(' ')[0]}</span>
          {syncStatus === 'saving' ? (
            <Cloud className="w-3 h-3 text-amber-400 animate-pulse" />
          ) : (
            <CheckCircle2 className="w-3 h-3 text-emerald-500" />
          )}
        </div>
        <button
          onClick={onSignOut}
          aria-label="Sign out"
          title="Sign out"
          className={`p-2 rounded-xl border transition cursor-pointer ${
            darkMode
              ? 'bg-slate-800/80 border-slate-700/80 text-slate-300 hover:text-rose-400'
              : 'bg-white border-slate-200 text-slate-600 hover:text-rose-600 shadow-xs'
          }`}
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    );
  }

  return (
    <button
      onClick={onSignIn}
      className={`flex items-center gap-1.5 text-[11px] font-bold px-2.5 sm:px-3 py-1.5 rounded-xl border transition cursor-pointer whitespace-nowrap ${
        darkMode
          ? 'bg-slate-800/90 border-slate-700 text-slate-100 hover:bg-slate-700'
          : 'bg-white border-slate-300 text-slate-800 hover:bg-slate-50 shadow-xs'
      }`}
    >
      <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 shrink-0" aria-hidden="true">
        <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/>
        <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/>
        <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/>
        <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/>
      </svg>
      <span className="hidden sm:inline">Sign in with Google</span>
      <span className="sm:hidden">Sign in</span>
    </button>
  );
}

export function AuthNoticeBanner({ authError, onDismiss, darkMode }) {
  if (!authError) return null;
  const standaloneUrl = getStandaloneSignInUrl();
  const isIframe = typeof window !== 'undefined' && window.self !== window.top;
  const showOpenLink =
    isIframe ||
    /popup-blocked|popup-closed-by-user|cancelled-popup-request|unauthorized-domain/i.test(authError);

  return (
    <div
      role="alert"
      className={`rounded-2xl p-3.5 border flex flex-wrap items-center justify-between gap-3 text-xs ${
        darkMode
          ? 'bg-amber-950/35 border-amber-500/40 text-amber-200'
          : 'bg-amber-50 border-amber-300 text-amber-900'
      }`}
    >
      <div className="flex items-start gap-2">
        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-500" />
        <div className="space-y-0.5">
          <p className="font-bold">Sign-in needed to save &amp; sync your training data</p>
          <p className="opacity-90">{authError}</p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        {showOpenLink && (
          <a
            href={standaloneUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold whitespace-nowrap"
          >
            Open in Browser to Sign In
          </a>
        )}
        <button
          onClick={onDismiss}
          className="px-2.5 py-1.5 rounded-xl bg-black/10 dark:bg-white/10 font-semibold cursor-pointer"
        >
          Dismiss
        </button>
      </div>
    </div>
  );
}
