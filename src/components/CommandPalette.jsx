import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Search, ArrowRight, X } from 'lucide-react';

/**
 * Keyboard-accessible Command Palette (Cmd/Ctrl + K) for instant navigation
 * to any module, goal preset, body region, clinical condition, or action.
 */
export default function CommandPalette({
  open,
  onClose,
  navItems,
  bodyParts,
  goalPresets,
  conditions,
  onNavigateTab,
  onSelectBodyPart,
  onSelectGoal,
  onOpenTimer,
  onOpenPrint,
  onToggleTheme,
  darkMode
}) {
  const [query, setQuery] = useState('');
  const inputRef = useRef(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const items = useMemo(() => {
    const list = [];
    navItems.forEach((n) =>
      list.push({
        id: `tab-${n.id}`,
        group: 'Navigate',
        label: n.label,
        hint: 'Module',
        run: () => onNavigateTab(n.id)
      })
    );
    list.push(
      {
        id: 'act-timer',
        group: 'Quick Actions',
        label: 'Start Guided Walk Timer',
        hint: 'Steady / Intervals',
        run: () => onOpenTimer()
      },
      {
        id: 'act-print',
        group: 'Quick Actions',
        label: 'Export / Print Clinical Summary',
        hint: 'PDF / Share',
        run: () => onOpenPrint()
      },
      {
        id: 'act-theme',
        group: 'Quick Actions',
        label: darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode',
        hint: 'Appearance',
        run: () => onToggleTheme()
      }
    );
    goalPresets.forEach((g) =>
      list.push({
        id: `goal-${g.id}`,
        group: 'Goals',
        label: g.title,
        hint: g.subtitle,
        run: () => onSelectGoal(g)
      })
    );
    bodyParts.forEach((p) =>
      list.push({
        id: `body-${p.id}`,
        group: 'Body Explorer',
        label: p.name,
        hint: 'Inspect region',
        run: () => onSelectBodyPart(p.id)
      })
    );
    conditions.slice(1).forEach((c) =>
      list.push({
        id: `cond-${c.id}`,
        group: 'Condition Caps',
        label: c.name,
        hint: c.target,
        run: () => onNavigateTab('reference', c.name)
      })
    );
    return list;
  }, [
    navItems,
    bodyParts,
    goalPresets,
    conditions,
    onNavigateTab,
    onSelectBodyPart,
    onSelectGoal,
    onOpenTimer,
    onOpenPrint,
    onToggleTheme,
    darkMode
  ]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items.slice(0, 12);
    return items
      .filter(
        (it) =>
          it.label.toLowerCase().includes(q) ||
          it.group.toLowerCase().includes(q) ||
          (it.hint || '').toLowerCase().includes(q)
      )
      .slice(0, 12);
  }, [items, query]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-start justify-center pt-[12vh] p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Quick search command palette"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-lg rounded-2xl overflow-hidden shadow-2xl border ${
          darkMode
            ? 'bg-slate-900 border-slate-700 text-slate-100'
            : 'bg-white border-slate-200 text-slate-900'
        }`}
      >
        <div className={`flex items-center gap-2.5 px-4 py-3 border-b ${darkMode ? 'border-slate-800' : 'border-slate-200'}`}>
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to module, body part, condition, goal, or action..."
            className="flex-1 bg-transparent text-sm outline-none placeholder:text-slate-400"
          />
          <button
            onClick={onClose}
            aria-label="Close quick jump"
            className="p-1 rounded-lg hover:bg-slate-500/20 text-slate-400 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto p-2 space-y-1">
          {filtered.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-6">No matching commands found.</p>
          ) : (
            filtered.map((item) => (
              <button
                key={item.id}
                onClick={() => {
                  item.run();
                  onClose();
                }}
                className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-left transition cursor-pointer ${
                  darkMode ? 'hover:bg-slate-800' : 'hover:bg-slate-100'
                }`}
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold truncate">{item.label}</p>
                  <p className="text-[10px] text-slate-400 truncate">
                    {item.group} • {item.hint}
                  </p>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              </button>
            ))
          )}
        </div>

        <div className={`px-4 py-2 text-[10px] border-t flex items-center justify-between text-slate-400 ${darkMode ? 'border-slate-800' : 'border-slate-200'}`}>
          <span>Tip: Press <kbd className="px-1.5 py-0.5 rounded bg-slate-500/15 font-mono">⌘K</kbd> or <kbd className="px-1.5 py-0.5 rounded bg-slate-500/15 font-mono">Ctrl+K</kbd> anytime</span>
          <span>ESC to close</span>
        </div>
      </div>
    </div>
  );
}
