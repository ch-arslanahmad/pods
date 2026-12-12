import React, { useState, useEffect, useMemo } from 'react';
import {
  Search,
  Plus,
  Github,
  Settings,
  LayoutGrid,
  Table as TableIcon,
  Trash2,
  Tag,
  Folder,
  CheckSquare,
  Square,
  X,
  MoreVertical,
  Pin,
  ArrowLeft,
  FileText,
  Layers,
  Sparkles,
  Clock,
  ArrowRight,
  Sun,
  Moon,
  Edit3,
  Eye,
  PenLine,
  Save,
  RotateCcw,
} from 'lucide-react';

// ============================================================================
// DESIGN SYSTEM TOKENS & FONTS (Nordic Light 'nl' & Nordic Dark 'nd')
// ============================================================================

const DESIGN_STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@600;700;800&family=DM+Mono:wght@400;500&family=DM+Sans:ital,opsz,wght@0,9..40,400..700;1,9..40,400..700&family=Fraunces:opsz,wght@9..144,500..700&display=swap');

  :root,
  [data-palette="nl"] {
    --surface-page: #F4F6F8;
    --surface-raised: #E5EBF2;
    --surface-card: #FFFFFF;
    --surface-sunken: #EBF0F5;
    --text-default: #0E1724;
    --text-muted: #4F6178;
    --text-disabled: #788698;
    --border-subtle: rgba(14, 23, 36, 0.12);
    --border-strong: rgba(14, 23, 36, 0.22);

    --action-primary: #1B5488;
    --action-primary-ink: #FFFFFF;
    --primary-hi: #4d7aa2;
    --primary-lo: #194d7c;
    --primary-hover: #4d7aa2;
    --primary-edge: #17426a;

    --accent-secondary: #A85A22;
    --on-sc: #FFFFFF;
    --sc-ink: #A85A22;
    --sc-ink-sf: #a05620;

    --accent-pop: #C43228;
    --on-pop: #FFFFFF;
    --pop-ink: #C43228;
    --pop-ink-sf: #C43228;

    --accent-opt1: #506584;
    --on-o1: #FFFFFF;
    --o1-ink: #506584;
    --o1-ink-sf: #506584;

    --accent-opt2: #2B735D;
    --on-o2: #FFFFFF;
    --o2-ink: #2B735D;

    --destructive: #B71C1C;
    --danger-hi: #c74e4e;
    --danger-lo: #9c1b1d;
    --danger-hover: #c74e4e;
    --danger-edge: #811a1f;

    --state-success: #256F3E;
    --state-warning: #A85A22;
    --state-error: #C43228;
    --state-info: #1B5488;

    --elevation-1: 0 2px 0 rgba(0, 0, 0, 0.14);
    --elevation-2: 0 3px 0 rgba(0, 0, 0, 0.16), 0 12px 20px -14px rgba(0, 0, 0, 0.45);
    --elevation-3: 0 8px 24px rgba(0, 0, 0, 0.08);
  }

  [data-palette="nd"] {
    --surface-page: #0C1017;
    --surface-raised: #161D27;
    --surface-card: #121822;
    --surface-sunken: #0A0E14;
    --text-default: #E2E9F0;
    --text-muted: #7D90A6;
    --text-disabled: #617082;
    --border-subtle: rgba(226, 233, 240, 0.14);
    --border-strong: rgba(226, 233, 240, 0.26);

    --action-primary: #4A93D1;
    --action-primary-ink: #0C1017;
    --primary-hi: #72a9d9;
    --primary-lo: #4383bb;
    --primary-hover: #7fb1dc;
    --primary-edge: #376c99;

    --accent-secondary: #D4803B;
    --on-sc: #111111;
    --sc-ink: #D4803B;
    --sc-ink-sf: #D4803B;

    --accent-pop: #E05248;
    --on-pop: #111111;
    --pop-ink: #E05248;
    --pop-ink-sf: #e25b51;

    --accent-opt1: #43A884;
    --on-o1: #111111;
    --o1-ink: #43A884;
    --o1-ink-sf: #43A884;

    --accent-opt2: #849BB5;
    --on-o2: #111111;
    --o2-ink: #849BB5;

    --destructive: #FF3B30;
    --danger-hi: #f76862;
    --danger-lo: #e9372e;
    --danger-hover: #f47773;
    --danger-edge: #b12d28;

    --state-success: #43A884;
    --state-warning: #D4803B;
    --state-error: #E05248;
    --state-info: #4A93D1;

    --elevation-1: 0 2px 0 rgba(0, 0, 0, 0.45), 0 0 0 1px rgba(255, 255, 255, 0.06);
    --elevation-2: 0 3px 0 rgba(0, 0, 0, 0.50), 0 12px 20px -14px rgba(0, 0, 0, 0.85), 0 0 0 1px rgba(255, 255, 255, 0.05);
    --elevation-3: 0 8px 24px rgba(0, 0, 0, 0.75), 0 0 0 1px rgba(255, 255, 255, 0.05);
  }

  :root {
    --font-body: 'DM Sans', system-ui, sans-serif;
    --font-serif: 'Fraunces', Georgia, serif;
    --font-sans-title: 'Bricolage Grotesque', system-ui, sans-serif;
    --font-mono: 'DM Mono', ui-monospace, monospace;
    --font-title: var(--font-sans-title);
    --title-weight: 700;

    --r-sm: 7px;
    --r-md: 12px;
    --r-lg: 18px;
    --r-pill: 9999px;

    --row-pad: 8px;
    --cell-pad: 12px;
    --example-gap: 16px;
  }

  [data-density="compact"] {
    --row-pad: 8px;
    --cell-pad: 12px;
    --example-gap: 16px;
  }
  [data-density="compact"],
  :root {
    --row-pad: 8px;
    --cell-pad: 12px;
    --example-gap: 16px;
  }

  .ds-title {
    font-family: var(--font-title);
    font-weight: var(--title-weight);
    letter-spacing: -0.02em;
  }

  .ds-mono {
    font-family: var(--font-mono);
  }
`;

// ============================================================================
// SAMPLE DATA (Categories: idea, learning, meeting, decision, reference, snippet, general)
// (Projects: pods, workbase, dyno-matching-app, career-counselor-ai, personal-portfolio)
// ============================================================================

const INITIAL_PODS = [
  {
    id: 'pod-1',
    title: 'Dyno matching algorithm idea',
    category: 'idea',
    project: 'dyno-matching-app',
    content:
      'Graph-based spatial index combining pickup ETA bounds with rider tolerance windows. Prune candidates outside 4-minute detour delta before scoring.',
    createdAt: '2026-11-26',
    updatedAt: '2026-11-28T18:40:00Z',
    updatedLabel: '2h ago',
    lastAction: 'Edited',
    pinned: true,
    tags: ['algorithm', 'routing', 'latency'],
  },
  {
    id: 'pod-2',
    title: 'Meeting: UI scope for issue #2',
    category: 'meeting',
    project: 'pods',
    content:
      'Agreed to keep top navigation clean at 64px, place search and filter controls directly in the pod workspace toolbar, and open a dedicated pod editor page on card click.',
    createdAt: '2026-11-25',
    updatedAt: '2026-11-28T15:10:00Z',
    updatedLabel: '5h ago',
    lastAction: 'Edited',
    pinned: false,
    tags: ['ui-ux', 'scope', 'issue-2'],
  },
  {
    id: 'pod-3',
    title: 'Pods contract decisions & API schema',
    category: 'decision',
    project: 'pods',
    content:
      'Standardized pod payloads with explicit category, project slug, tags array, and ISO timestamps. Soft-archive flag retained for safe recovery.',
    createdAt: '2026-11-20',
    updatedAt: '2026-11-27T19:00:00Z',
    updatedLabel: '1d ago',
    lastAction: 'Created',
    pinned: true,
    tags: ['schema', 'api', 'contracts'],
  },
  {
    id: 'pod-4',
    title: 'FTS5 search notes & tokenizer tuning',
    category: 'learning',
    project: 'pods',
    content:
      'Tested porter stemmer and unicode61 tokenizers in SQLite FTS5 for prefix + phrase queries across markdown pod bodies.',
    createdAt: '2026-11-18',
    updatedAt: '2026-11-26T11:25:00Z',
    updatedLabel: '2d ago',
    lastAction: 'Edited',
    pinned: false,
    tags: ['sqlite', 'fts5', 'search'],
  },
  {
    id: 'pod-5',
    title: 'Workbase RBAC policy matrix',
    category: 'reference',
    project: 'workbase',
    content:
      'Role hierarchy covering workspace owner, project maintainer, editor, and read-only reviewer with resource-level scope checks.',
    createdAt: '2026-11-14',
    updatedAt: '2026-11-24T09:50:00Z',
    updatedLabel: '4d ago',
    pinned: false,
    tags: ['rbac', 'auth', 'workbase'],
  },
  {
    id: 'pod-6',
    title: 'Career counselor roadmap graph model',
    category: 'learning',
    project: 'career-counselor-ai',
    content:
      'Prerequisite DAG representing foundational skills, portfolio milestones, and role transitions with confidence weights.',
    createdAt: '2026-11-10',
    updatedAt: '2026-11-21T16:15:00Z',
    updatedLabel: '7d ago',
    pinned: false,
    tags: ['roadmap', 'graph', 'ai'],
  },
  {
    id: 'pod-7',
    title: 'SQLite WAL connection helper snippet',
    category: 'snippet',
    project: 'pods',
    content:
      'PRAGMA journal_mode = WAL;\nPRAGMA synchronous = NORMAL;\nPRAGMA busy_timeout = 5000;\nPRAGMA foreign_keys = ON;',
    createdAt: '2026-11-05',
    updatedAt: '2026-11-16T13:00:00Z',
    updatedLabel: '12d ago',
    pinned: false,
    tags: ['sql', 'sqlite', 'wal'],
  },
  {
    id: 'pod-8',
    title: 'Portfolio hero copy & case study notes',
    category: 'general',
    project: 'personal-portfolio',
    content:
      'Concise positioning around systems thinking, product craft, and readable interface architecture with concrete case study outcomes.',
    createdAt: '2026-10-29',
    updatedAt: '2026-11-10T10:20:00Z',
    updatedLabel: '18d ago',
    pinned: false,
    tags: ['portfolio', 'copy', 'case-study'],
  },
  {
    id: 'pod-9',
    title: 'Match queue retry backoff decision',
    category: 'decision',
    project: 'dyno-matching-app',
    content:
      'Use jittered exponential backoff capped at 8s for transient dispatch timeouts; drop stale requests older than 30s.',
    createdAt: '2026-10-22',
    updatedAt: '2026-10-25T14:45:00Z',
    updatedLabel: '34d ago',
    pinned: false,
    tags: ['resilience', 'queue', 'dispatch'],
  },
];

const CATEGORIES = [
  { key: 'all', label: 'All Categories' },
  { key: 'idea', label: 'Idea' },
  { key: 'learning', label: 'Learning' },
  { key: 'meeting', label: 'Meeting' },
  { key: 'decision', label: 'Decision' },
  { key: 'reference', label: 'Reference' },
  { key: 'snippet', label: 'Snippet' },
  { key: 'general', label: 'General' },
];

const PROJECTS = [
  'pods',
  'workbase',
  'dyno-matching-app',
  'career-counselor-ai',
  'personal-portfolio',
];

const PROJECT_DESCRIPTIONS = {
  pods: 'Core knowledge workspace, search/filter tooling, and pod editor workflows.',
  workbase: 'Team workspace permissions, RBAC policies, and operational runbooks.',
  'dyno-matching-app': 'Real-time matching engine ideas, dispatch reliability, and routing notes.',
  'career-counselor-ai': 'Skill progression graphs, structured learning paths, and evaluation notes.',
  'personal-portfolio': 'Case study drafts, editorial copy, and personal engineering notes.',
};

// Map categories to balanced palette roles (60% neutral / 30% supporting / 10% accent)
function getCategoryBadgeStyle(category) {
  switch (category) {
    case 'idea':
      return {
        backgroundColor: 'color-mix(in srgb, var(--accent-opt1) 16%, transparent)',
        color: 'var(--o1-ink-sf)',
        borderColor: 'color-mix(in srgb, var(--accent-opt1) 36%, transparent)',
      };
    case 'learning':
      return {
        backgroundColor: 'color-mix(in srgb, var(--action-primary) 15%, transparent)',
        color: 'var(--primary-lo)',
        borderColor: 'color-mix(in srgb, var(--action-primary) 34%, transparent)',
      };
    case 'decision':
      return {
        backgroundColor: 'color-mix(in srgb, var(--accent-secondary) 16%, transparent)',
        color: 'var(--sc-ink-sf)',
        borderColor: 'color-mix(in srgb, var(--accent-secondary) 36%, transparent)',
      };
    case 'meeting':
      return {
        backgroundColor: 'color-mix(in srgb, var(--accent-opt2) 16%, transparent)',
        color: 'var(--o2-ink)',
        borderColor: 'color-mix(in srgb, var(--accent-opt2) 36%, transparent)',
      };
    case 'reference':
      return {
        backgroundColor: 'var(--surface-raised)',
        color: 'var(--text-default)',
        borderColor: 'var(--border-strong)',
      };
    case 'snippet':
      return {
        backgroundColor: 'var(--surface-raised)',
        color: 'var(--text-muted)',
        borderColor: 'var(--border-subtle)',
      };
    case 'general':
    default:
      return {
        backgroundColor: 'var(--surface-raised)',
        color: 'var(--text-default)',
        borderColor: 'var(--border-subtle)',
      };
  }
}

// ============================================================================
// SHADCN-STYLE UI PRIMITIVES (Card, Badge, Button, Input, Select, Table, Checkbox, DropdownMenu, Dialog)
// ============================================================================

function Card({ children, className = '', style = {}, onClick, elevated = false }) {
  return (
    <div
      onClick={onClick}
      style={{
        backgroundColor: 'var(--surface-card)',
        borderColor: 'var(--border-subtle)',
        borderRadius: 'var(--r-md)',
        boxShadow: elevated ? 'var(--elevation-2)' : 'var(--elevation-1)',
        ...style,
      }}
      className={`border transition-colors ${onClick ? 'cursor-pointer' : ''} ${className}`}
    >
      {children}
    </div>
  );
}

function Badge({ children, className = '', style = {} }) {
  return (
    <span
      style={{
        borderRadius: 'var(--r-pill)',
        ...style,
      }}
      className={`ds-mono inline-flex items-center gap-1 px-2.5 py-0.5 text-[11px] font-medium leading-tight border select-none ${className}`}
    >
      {children}
    </span>
  );
}

function Button({
  children,
  onClick,
  type = 'button',
  variant = 'secondary', // 'primary' | 'secondary' | 'ghost' | 'destructive'
  size = 'md', // 'icon' | 'sm' | 'md'
  disabled = false,
  title,
  ariaLabel,
  className = '',
}) {
  const sizeClasses =
    size === 'icon'
      ? 'h-8 w-8 p-0 justify-center'
      : size === 'sm'
      ? 'h-8 px-2.5 text-xs gap-1.5'
      : 'h-9 px-3.5 text-xs font-medium gap-1.5';

  const getVariantStyle = () => {
    if (disabled) {
      return {
        backgroundColor: 'var(--surface-raised)',
        color: 'var(--text-disabled)',
        borderColor: 'var(--border-subtle)',
        opacity: 0.55,
      };
    }
    if (variant === 'primary') {
      return {
        backgroundColor: 'var(--action-primary)',
        color: 'var(--action-primary-ink)',
        borderColor: 'var(--primary-edge)',
        boxShadow: 'var(--elevation-1)',
      };
    }
    if (variant === 'destructive') {
      return {
        backgroundColor: 'var(--destructive)',
        color: '#FFFFFF',
        borderColor: 'var(--danger-edge)',
        boxShadow: 'var(--elevation-1)',
      };
    }
    if (variant === 'ghost') {
      return {
        backgroundColor: 'transparent',
        color: 'var(--text-muted)',
        borderColor: 'transparent',
      };
    }
    return {
      backgroundColor: 'var(--surface-card)',
      color: 'var(--text-default)',
      borderColor: 'var(--border-subtle)',
    };
  };

  return (
    <button
      type={type}
      onClick={disabled ? undefined : onClick}
      disabled={disabled}
      title={title}
      aria-label={ariaLabel || title}
      style={{
        borderRadius: 'var(--r-sm)',
        ...getVariantStyle(),
      }}
      className={`inline-flex items-center border font-medium transition-colors shrink-0 ${
        disabled ? 'cursor-not-allowed' : 'cursor-pointer hover:opacity-95'
      } ${sizeClasses} ${className}`}
    >
      {children}
    </button>
  );
}

function Input({ value, onChange, placeholder, type = 'text', id, className = '', onKeyDown }) {
  return (
    <input
      id={id}
      type={type}
      value={value}
      onChange={onChange}
      onKeyDown={onKeyDown}
      placeholder={placeholder}
      style={{
        backgroundColor: 'var(--surface-sunken)',
        color: 'var(--text-default)',
        borderColor: 'var(--border-subtle)',
        borderRadius: 'var(--r-sm)',
      }}
      className={`w-full border px-3 py-1.5 text-xs outline-none transition-colors focus:border-[var(--action-primary)] ${className}`}
    />
  );
}

function Select({ value, onChange, options, id, ariaLabel, className = '' }) {
  return (
    <select
      id={id}
      value={value}
      onChange={onChange}
      aria-label={ariaLabel || id}
      style={{
        backgroundColor: 'var(--surface-sunken)',
        color: 'var(--text-default)',
        borderColor: 'var(--border-subtle)',
        borderRadius: 'var(--r-sm)',
      }}
      className={`border px-2.5 py-1.5 text-xs outline-none transition-colors focus:border-[var(--action-primary)] cursor-pointer ${className}`}
    >
      {options.map((opt) => (
        <option
          key={opt.value}
          value={opt.value}
          style={{
            backgroundColor: 'var(--surface-card)',
            color: 'var(--text-default)',
          }}
        >
          {opt.label}
        </option>
      ))}
    </select>
  );
}

function Checkbox({ checked, onChange, ariaLabel }) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={ariaLabel}
      onClick={(e) => {
        e.stopPropagation();
        onChange(!checked);
      }}
      style={{
        color: checked ? 'var(--action-primary)' : 'var(--text-muted)',
      }}
      className="inline-flex items-center justify-center p-0.5 rounded cursor-pointer hover:opacity-80"
    >
      {checked ? <CheckSquare className="w-4 h-4" /> : <Square className="w-4 h-4" />}
    </button>
  );
}

function Table({ children, className = '' }) {
  return (
    <div
      style={{
        backgroundColor: 'var(--surface-card)',
        borderColor: 'var(--border-subtle)',
        borderRadius: 'var(--r-md)',
        boxShadow: 'var(--elevation-1)',
      }}
      className={`w-full overflow-x-auto border ${className}`}
    >
      <table className="w-full border-collapse text-left">{children}</table>
    </div>
  );
}

function TableHeader({ children }) {
  return (
    <thead
      style={{
        backgroundColor: 'var(--surface-raised)',
        borderColor: 'var(--border-subtle)',
        color: 'var(--text-muted)',
      }}
      className="border-b text-[11px] font-semibold uppercase tracking-wider ds-mono"
    >
      {children}
    </thead>
  );
}

function TableBody({ children }) {
  return (
    <tbody
      style={{ borderColor: 'var(--border-subtle)' }}
      className="divide-y divide-[var(--border-subtle)] text-xs"
    >
      {children}
    </tbody>
  );
}

function TableRow({ children, onClick, selected = false, className = '' }) {
  return (
    <tr
      onClick={onClick}
      style={{
        backgroundColor: selected
          ? 'color-mix(in srgb, var(--action-primary) 10%, var(--surface-card))'
          : 'transparent',
        paddingTop: 'var(--row-pad)',
        paddingBottom: 'var(--row-pad)',
      }}
      className={`transition-colors hover:bg-[var(--surface-raised)]/60 ${
        onClick ? 'cursor-pointer' : ''
      } ${className}`}
    >
      {children}
    </tr>
  );
}

function TableHeadCell({ children, className = '' }) {
  return (
    <th
      style={{
        paddingTop: 'var(--row-pad)',
        paddingBottom: 'var(--row-pad)',
        paddingLeft: 'var(--cell-pad)',
        paddingRight: 'var(--cell-pad)',
      }}
      className={`whitespace-nowrap ${className}`}
    >
      {children}
    </th>
  );
}

function TableCell({ children, className = '', onClick }) {
  return (
    <td
      onClick={onClick}
      style={{
        paddingTop: 'var(--row-pad)',
        paddingBottom: 'var(--row-pad)',
        paddingLeft: 'var(--cell-pad)',
        paddingRight: 'var(--cell-pad)',
      }}
      className={`${className}`}
    >
      {children}
    </td>
  );
}

function DropdownMenu({ trigger, items, open, onToggle, onClose }) {
  return (
    <div className="relative inline-block" onClick={(e) => e.stopPropagation()}>
      <button
        type="button"
        onClick={onToggle}
        aria-label="More actions"
        style={{
          color: 'var(--text-muted)',
          borderRadius: 'var(--r-sm)',
        }}
        className="p-1.5 hover:bg-[var(--surface-raised)] hover:text-[var(--text-default)] transition-colors cursor-pointer"
      >
        {trigger || <MoreVertical className="w-4 h-4" />}
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-20" onClick={onClose} />
          <div
            style={{
              backgroundColor: 'var(--surface-card)',
              borderColor: 'var(--border-strong)',
              borderRadius: 'var(--r-md)',
              boxShadow: 'var(--elevation-3)',
            }}
            className="absolute right-0 mt-1 w-36 border py-1 z-30 text-xs"
          >
            {items.map((item, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  item.onClick();
                  onClose();
                }}
                style={{
                  color: item.destructive ? 'var(--destructive)' : 'var(--text-default)',
                }}
                className="w-full px-3 py-1.5 text-left flex items-center gap-2 hover:bg-[var(--surface-raised)] transition-colors cursor-pointer"
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function Dialog({ open, onClose, title, children }) {
  if (!open) return null;
  return (
    <div
      style={{ backgroundColor: 'rgba(12, 16, 23, 0.55)' }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          backgroundColor: 'var(--surface-card)',
          borderColor: 'var(--border-strong)',
          borderRadius: 'var(--r-lg)',
          boxShadow: 'var(--elevation-3)',
        }}
        className="w-full max-w-md border p-5 space-y-4"
      >
        <div
          style={{ borderColor: 'var(--border-subtle)' }}
          className="flex items-center justify-between border-b pb-3"
        >
          <h3 className="ds-title text-base" style={{ color: 'var(--text-default)' }}>
            {title}
          </h3>
          <Button variant="ghost" size="icon" onClick={onClose} ariaLabel="Close dialog">
            <X className="w-4 h-4" />
          </Button>
        </div>
        {children}
      </div>
    </div>
  );
}

// ============================================================================
// MAIN APPLICATION
// ============================================================================

export default function App() {
  // Persisted design profile settings: palette ('nl' | 'nd') & density ('compact' | 'comfortable')
  const [palette, setPalette] = useState(() => {
    try {
      const saved = localStorage.getItem('ds.palette');
      return saved === 'nd' || saved === 'nl' ? saved : 'nl';
    } catch {
      return 'nl';
    }
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-palette', palette);
    document.documentElement.setAttribute('data-density', 'compact');
    try {
      localStorage.setItem('ds.palette', palette);
    } catch {
      // Ignore storage restrictions
    }
  }, [palette]);

  // Workspace pods & navigation state
  const [pods, setPods] = useState(INITIAL_PODS);
  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'all-pods' | 'projects'
  const [selectedProjectDrilldown, setSelectedProjectDrilldown] = useState(null);
  const [activePodId, setActivePodId] = useState(null);
  const [returnContext, setReturnContext] = useState({ tab: 'overview', project: null });

  // Search, filter, sort, view, and multi-select state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedProject, setSelectedProject] = useState('all');
  const [timeFilter, setTimeFilter] = useState('all'); // 'all' | '7d' | '30d'
  const [sortBy, setSortBy] = useState('updated-desc'); // 'updated-desc' | 'created-desc' | 'title-asc'
  const [viewMode, setViewMode] = useState('grid'); // 'grid' | 'table'
  const [multiSelectActive, setMultiSelectActive] = useState(false);
  const [selectedPodIds, setSelectedPodIds] = useState([]);
  const [openMenuPodId, setOpenMenuPodId] = useState(null);

  // Dedicated Pod Detail & Editor state
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');
  const [editCategory, setEditCategory] = useState('idea');
  const [editProject, setEditProject] = useState('pods');
  const [editTags, setEditTags] = useState([]);
  const [tagInput, setTagInput] = useState('');
  const [editorMode, setEditorMode] = useState('write'); // 'write' | 'preview'

  // Create New Pod modal state
  const [newPodOpen, setNewPodOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState('idea');
  const [newProject, setNewProject] = useState('pods');
  const [newContent, setNewContent] = useState('');
  const [newTagsText, setNewTagsText] = useState('');

  // Status toast
  const [toast, setToast] = useState(null);
  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  const activePod = useMemo(
    () => pods.find((p) => p.id === activePodId) || null,
    [pods, activePodId]
  );

  const loadEditorFromPod = (pod) => {
    if (!pod) return;
    setEditTitle(pod.title);
    setEditContent(pod.content);
    setEditCategory(pod.category);
    setEditProject(pod.project);
    setEditTags([...pod.tags]);
    setTagInput('');
    setEditorMode('write');
  };

  const handleOpenPod = (pod) => {
    setReturnContext({ tab: activeTab, project: selectedProjectDrilldown });
    loadEditorFromPod(pod);
    setActivePodId(pod.id);
    setOpenMenuPodId(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBackFromPod = () => {
    setActivePodId(null);
    setActiveTab(returnContext.tab);
    setSelectedProjectDrilldown(returnContext.project);
    setTagInput('');
  };

  const hasUnsavedChanges = useMemo(() => {
    if (!activePod) return false;
    const tagsChanged =
      editTags.length !== activePod.tags.length ||
      editTags.some((t, i) => t !== activePod.tags[i]);
    return (
      editTitle !== activePod.title ||
      editContent !== activePod.content ||
      editCategory !== activePod.category ||
      editProject !== activePod.project ||
      tagsChanged
    );
  }, [activePod, editTitle, editContent, editCategory, editProject, editTags]);

  const handleAddEditTag = (e) => {
    if (e && e.key && e.key !== 'Enter') return;
    if (e && e.preventDefault) e.preventDefault();
    const clean = tagInput.trim().replace(/^#+/, '').toLowerCase();
    if (!clean) return;
    if (!editTags.includes(clean)) {
      setEditTags((prev) => [...prev, clean]);
    }
    setTagInput('');
  };

  const handleRemoveEditTag = (tagToRemove) => {
    setEditTags((prev) => prev.filter((t) => t !== tagToRemove));
  };

  const handleSavePod = (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!activePod) return;
    if (!editTitle.trim()) {
      notify('Title is required');
      return;
    }

    setPods((prev) =>
      prev.map((p) =>
        p.id === activePod.id
          ? {
              ...p,
              title: editTitle.trim(),
              content: editContent,
              category: editCategory,
              project: editProject,
              tags: editTags,
              updatedAt: new Date().toISOString(),
              updatedLabel: 'Just now',
              lastAction: 'Edited',
            }
          : p
      )
    );
    notify('Pod saved');
  };

  const handleDiscardPod = () => {
    if (!activePod) return;
    loadEditorFromPod(activePod);
    notify('Changes discarded');
  };

  const handleDeletePod = (podId) => {
    setPods((prev) => prev.filter((p) => p.id !== podId));
    setSelectedPodIds((prev) => prev.filter((id) => id !== podId));
    if (activePodId === podId) {
      handleBackFromPod();
    }
    notify('Pod deleted');
  };

  const handleTogglePin = (podId) => {
    setPods((prev) =>
      prev.map((p) => (p.id === podId ? { ...p, pinned: !p.pinned } : p))
    );
    notify('Pin updated');
  };

  // Filtered & sorted pods for All Pods and Project drill-down views
  const visiblePods = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const scopedProject = selectedProjectDrilldown || (selectedProject !== 'all' ? selectedProject : null);
    const now = new Date('2026-11-28T22:00:00Z');

    return pods
      .filter((pod) => {
        if (scopedProject && pod.project !== scopedProject) return false;
        if (selectedCategory !== 'all' && pod.category !== selectedCategory) return false;

        if (timeFilter === '7d') {
          const days = (now - new Date(pod.updatedAt)) / (1000 * 60 * 60 * 24);
          if (days > 7) return false;
        } else if (timeFilter === '30d') {
          const days = (now - new Date(pod.updatedAt)) / (1000 * 60 * 60 * 24);
          if (days > 30) return false;
        }

        if (!query) return true;
        return (
          pod.title.toLowerCase().includes(query) ||
          pod.content.toLowerCase().includes(query) ||
          pod.project.toLowerCase().includes(query) ||
          pod.category.toLowerCase().includes(query) ||
          pod.tags.some((t) => t.toLowerCase().includes(query))
        );
      })
      .sort((a, b) => {
        if (sortBy === 'updated-desc') return new Date(b.updatedAt) - new Date(a.updatedAt);
        if (sortBy === 'created-desc') return new Date(b.createdAt) - new Date(a.createdAt);
        if (sortBy === 'title-asc') return a.title.localeCompare(b.title);
        return 0;
      });
  }, [pods, searchQuery, selectedCategory, selectedProject, selectedProjectDrilldown, timeFilter, sortBy]);

  const toggleSelectId = (id) => {
    setSelectedPodIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleSelectAllVisible = () => {
    const visibleIds = visiblePods.map((p) => p.id);
    const allSelected = visibleIds.length > 0 && visibleIds.every((id) => selectedPodIds.includes(id));
    if (allSelected) {
      setSelectedPodIds((prev) => prev.filter((id) => !visibleIds.includes(id)));
    } else {
      setSelectedPodIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
    }
  };

  const handleBulkDelete = () => {
    setPods((prev) => prev.filter((p) => !selectedPodIds.includes(p.id)));
    notify(`Deleted ${selectedPodIds.length} pods`);
    setSelectedPodIds([]);
  };

  const handleBulkAssignProject = (targetProject) => {
    if (!targetProject) return;
    setPods((prev) =>
      prev.map((p) =>
        selectedPodIds.includes(p.id)
          ? { ...p, project: targetProject, updatedLabel: 'Just now' }
          : p
      )
    );
    notify(`Moved ${selectedPodIds.length} pods to ${targetProject}`);
    setSelectedPodIds([]);
  };

  const handleCreateNewPod = (e) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const parsedTags = newTagsText
      .split(',')
      .map((t) => t.trim().replace(/^#+/, '').toLowerCase())
      .filter(Boolean);

    const created = {
      id: `pod-${Date.now()}`,
      title: newTitle.trim(),
      category: newCategory,
      project: selectedProjectDrilldown || newProject,
      content: newContent.trim(),
      createdAt: '2026-11-28',
      updatedAt: new Date().toISOString(),
      updatedLabel: 'Just now',
      lastAction: 'Created',
      pinned: false,
      tags: parsedTags.length ? parsedTags : [newCategory],
    };

    setPods((prev) => [created, ...prev]);
    setNewPodOpen(false);
    setNewTitle('');
    setNewContent('');
    setNewTagsText('');
    notify('Pod created');
  };

  const drillIntoProject = (projectName) => {
    setActivePodId(null);
    setSelectedProjectDrilldown(projectName);
    setSelectedProject(projectName);
    setActiveTab('all-pods');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Overview derived counts
  const quickIdeasCount = pods.filter((p) => p.category === 'idea').length;
  const recentNotesCount = pods.filter(
    (p) => p.category === 'learning' || p.category === 'reference'
  ).length;

  const isPodCollectionView = !activePod && (activeTab === 'all-pods' || Boolean(selectedProjectDrilldown));

  return (
    <div
      style={{
        backgroundColor: 'var(--surface-page)',
        color: 'var(--text-default)',
        fontFamily: 'var(--font-body)',
        minHeight: '100vh',
      }}
      className="flex flex-col"
    >
      <style>{DESIGN_STYLES}</style>

      {/* Toast Banner */}
      {toast && (
        <div
          style={{
            backgroundColor: 'var(--surface-card)',
            color: 'var(--text-default)',
            borderColor: 'var(--action-primary)',
            boxShadow: 'var(--elevation-3)',
            borderRadius: 'var(--r-md)',
          }}
          className="fixed bottom-5 right-5 z-50 border px-3.5 py-2 text-xs font-medium flex items-center gap-2"
        >
          <span
            style={{ backgroundColor: 'var(--action-primary)' }}
            className="w-2 h-2 rounded-full"
          />
          <span>{toast}</span>
        </div>
      )}

      {/* ====================================================================
          TOP HEADER (64px height, no left sidebar)
         ==================================================================== */}
      <header
        style={{
          height: '64px',
          backgroundColor: 'var(--surface-page)',
          borderColor: 'var(--border-subtle)',
        }}
        className="sticky top-0 z-30 border-b backdrop-blur-sm"
      >
        <div className="max-w-[1400px] mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-3">
          {/* Left: Brand + Subtitle + Tabs */}
          <div className="flex items-center gap-5 sm:gap-7 min-w-0">
            <button
              type="button"
              onClick={() => {
                setActivePodId(null);
                setSelectedProjectDrilldown(null);
                setSelectedProject('all');
                setActiveTab('overview');
              }}
              className="flex items-center gap-2.5 text-left cursor-pointer shrink-0"
            >
              <div
                style={{
                  backgroundColor: 'var(--action-primary)',
                  color: 'var(--action-primary-ink)',
                  borderRadius: 'var(--r-sm)',
                  boxShadow: 'var(--elevation-1)',
                }}
                className="w-8 h-8 flex items-center justify-center ds-title text-sm"
              >
                P
              </div>
              <div className="leading-tight">
                <div className="ds-title text-base" style={{ color: 'var(--text-default)' }}>
                  Pods
                </div>
                <div
                  style={{ color: 'var(--text-muted)' }}
                  className="ds-mono text-[10px] tracking-wider uppercase hidden sm:block"
                >
                  KNOWLEDGE WORKSPACE
                </div>
              </div>
            </button>

            <nav aria-label="Primary" className="flex items-center gap-1">
              {[
                { id: 'overview', label: 'Overview' },
                { id: 'all-pods', label: 'All Pods' },
                { id: 'projects', label: 'Projects' },
              ].map((tab) => {
                const isActive =
                  !activePod &&
                  ((tab.id === 'overview' && activeTab === 'overview' && !selectedProjectDrilldown) ||
                    (tab.id === 'all-pods' && activeTab === 'all-pods' && !selectedProjectDrilldown) ||
                    (tab.id === 'projects' &&
                      (activeTab === 'projects' || Boolean(selectedProjectDrilldown))));

                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setActivePodId(null);
                      setSelectedProjectDrilldown(null);
                      if (tab.id === 'all-pods') setSelectedProject('all');
                      setActiveTab(tab.id);
                    }}
                    style={{
                      backgroundColor: isActive ? 'var(--surface-raised)' : 'transparent',
                      color: isActive ? 'var(--action-primary)' : 'var(--text-muted)',
                      borderColor: isActive ? 'var(--border-subtle)' : 'transparent',
                      borderRadius: 'var(--r-sm)',
                    }}
                    className="px-3 py-1.5 text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {tab.label}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Right: GitHub icon, Disabled Settings icon, Palette/Density toggle icon, + New Pod */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <a
              href="https://github.com"
              target="_blank"
              rel="noreferrer"
              aria-label="GitHub"
              title="GitHub"
              style={{
                color: 'var(--text-muted)',
                borderColor: 'var(--border-subtle)',
                borderRadius: 'var(--r-sm)',
              }}
              className="h-8 w-8 inline-flex items-center justify-center border hover:bg-[var(--surface-raised)] hover:text-[var(--text-default)] transition-colors"
            >
              <Github className="w-4 h-4" />
            </a>

            {/* Disabled Settings button (kept visible in disabled state) */}
            <Button
              variant="secondary"
              size="icon"
              disabled
              title="Settings (currently disabled)"
              ariaLabel="Settings (currently disabled)"
            >
              <Settings className="w-4 h-4" />
            </Button>

            {/* Palette toggle icon (Nordic Light / Nordic Dark) */}
            <Button
              variant="secondary"
              size="icon"
              onClick={() => setPalette((p) => (p === 'nl' ? 'nd' : 'nl'))}
              title={palette === 'nl' ? 'Switch to Nordic Dark' : 'Switch to Nordic Light'}
              ariaLabel={palette === 'nl' ? 'Switch to Nordic Dark' : 'Switch to Nordic Light'}
            >
              {palette === 'nl' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </Button>

            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                if (selectedProjectDrilldown) setNewProject(selectedProjectDrilldown);
                setNewPodOpen(true);
              }}
              title="New Pod"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Pod</span>
            </Button>
          </div>
        </div>
      </header>

      {/* ====================================================================
          MAIN CONTENT CONTAINER (max-width 1400px)
         ==================================================================== */}
      <main
        style={{ gap: 'var(--example-gap)' }}
        className="flex-1 w-full max-w-[1400px] mx-auto px-4 sm:px-6 py-5 flex flex-col"
      >
        {/* ------------------------------------------------------------------
            1. DEDICATED POD DETAIL & EDITOR PAGE
           ------------------------------------------------------------------ */}
        {activePod && (
          <section className="flex flex-col gap-4">
            {/* Top Bar with Icon-Only Back Button & Icon Actions */}
            <Card className="px-4 py-2.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <Button
                  variant="secondary"
                  size="icon"
                  onClick={handleBackFromPod}
                  title="Back"
                  ariaLabel="Back"
                >
                  <ArrowLeft className="w-4 h-4" />
                </Button>
                <span className="ds-title text-sm truncate" style={{ color: 'var(--text-default)' }}>
                  {activePod.title}
                </span>
                {hasUnsavedChanges && (
                  <Badge
                    style={{
                      backgroundColor: 'color-mix(in srgb, var(--state-warning) 16%, transparent)',
                      color: 'var(--state-warning)',
                      borderColor: 'color-mix(in srgb, var(--state-warning) 35%, transparent)',
                    }}
                  >
                    edited
                  </Badge>
                )}
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <Button
                  variant="secondary"
                  size="icon"
                  onClick={() => handleTogglePin(activePod.id)}
                  title={activePod.pinned ? 'Unpin' : 'Pin'}
                  ariaLabel={activePod.pinned ? 'Unpin' : 'Pin'}
                >
                  <Pin
                    className="w-4 h-4"
                    style={{ color: activePod.pinned ? 'var(--action-primary)' : 'var(--text-muted)' }}
                  />
                </Button>
                <Button
                  variant="secondary"
                  size="icon"
                  onClick={handleDiscardPod}
                  disabled={!hasUnsavedChanges}
                  title="Discard changes"
                  ariaLabel="Discard changes"
                >
                  <RotateCcw className="w-4 h-4" />
                </Button>
                <Button
                  variant="primary"
                  size="icon"
                  onClick={handleSavePod}
                  title="Save"
                  ariaLabel="Save"
                >
                  <Save className="w-4 h-4" />
                </Button>
                <Button
                  variant="destructive"
                  size="icon"
                  onClick={() => handleDeletePod(activePod.id)}
                  title="Delete"
                  ariaLabel="Delete"
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            </Card>

            {/* Editor Main Body + Metadata Side Panel */}
            <form
              onSubmit={handleSavePod}
              style={{ gap: 'var(--example-gap)' }}
              className="grid grid-cols-1 lg:grid-cols-3 items-start"
            >
              {/* Left 2 Columns: Title + Write/Preview Content */}
              <Card className="lg:col-span-2 p-4 sm:p-5 space-y-4">
                <div>
                  <label
                    htmlFor="edit-pod-title"
                    style={{ color: 'var(--text-muted)' }}
                    className="ds-mono block text-[11px] uppercase tracking-wider mb-1.5"
                  >
                    Title
                  </label>
                  <Input
                    id="edit-pod-title"
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    placeholder="Pod title"
                    className="text-sm font-semibold py-2"
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="edit-pod-content"
                      style={{ color: 'var(--text-muted)' }}
                      className="ds-mono text-[11px] uppercase tracking-wider"
                    >
                      Content
                    </label>

                    <div
                      style={{
                        backgroundColor: 'var(--surface-sunken)',
                        borderColor: 'var(--border-subtle)',
                        borderRadius: 'var(--r-sm)',
                      }}
                      className="inline-flex items-center border p-0.5 gap-0.5"
                    >
                      <button
                        type="button"
                        onClick={() => setEditorMode('write')}
                        title="Write"
                        aria-label="Write"
                        style={{
                          backgroundColor:
                            editorMode === 'write' ? 'var(--surface-card)' : 'transparent',
                          color:
                            editorMode === 'write' ? 'var(--action-primary)' : 'var(--text-muted)',
                          borderRadius: 'var(--r-sm)',
                        }}
                        className="px-2.5 py-1 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <PenLine className="w-3.5 h-3.5" />
                        <span>Write</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditorMode('preview')}
                        title="Preview"
                        aria-label="Preview"
                        style={{
                          backgroundColor:
                            editorMode === 'preview' ? 'var(--surface-card)' : 'transparent',
                          color:
                            editorMode === 'preview'
                              ? 'var(--action-primary)'
                              : 'var(--text-muted)',
                          borderRadius: 'var(--r-sm)',
                        }}
                        className="px-2.5 py-1 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Preview</span>
                      </button>
                    </div>
                  </div>

                  {editorMode === 'write' ? (
                    <textarea
                      id="edit-pod-content"
                      rows={13}
                      value={editContent}
                      onChange={(e) => setEditContent(e.target.value)}
                      placeholder="Write pod content..."
                      style={{
                        backgroundColor: 'var(--surface-sunken)',
                        color: 'var(--text-default)',
                        borderColor: 'var(--border-subtle)',
                        borderRadius: 'var(--r-sm)',
                      }}
                      className="w-full border p-3 text-xs leading-relaxed outline-none focus:border-[var(--action-primary)] resize-y"
                    />
                  ) : (
                    <div
                      style={{
                        backgroundColor: 'var(--surface-sunken)',
                        color: 'var(--text-default)',
                        borderColor: 'var(--border-subtle)',
                        borderRadius: 'var(--r-sm)',
                      }}
                      className="min-h-[292px] border p-3.5 text-xs leading-relaxed whitespace-pre-wrap"
                    >
                      {editContent.trim() ? (
                        editContent
                      ) : (
                        <span style={{ color: 'var(--text-muted)' }}>Empty content</span>
                      )}
                    </div>
                  )}
                </div>
              </Card>

              {/* Right Column: Category, Project, Tags, Timestamps */}
              <div className="space-y-4">
                <Card className="p-4 sm:p-5 space-y-4">
                  <div>
                    <label
                      htmlFor="edit-pod-category"
                      style={{ color: 'var(--text-muted)' }}
                      className="ds-mono block text-[11px] uppercase tracking-wider mb-1.5"
                    >
                      Category
                    </label>
                    <Select
                      id="edit-pod-category"
                      value={editCategory}
                      onChange={(e) => setEditCategory(e.target.value)}
                      options={CATEGORIES.filter((c) => c.key !== 'all').map((c) => ({
                        value: c.key,
                        label: c.label,
                      }))}
                      className="w-full"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="edit-pod-project"
                      style={{ color: 'var(--text-muted)' }}
                      className="ds-mono block text-[11px] uppercase tracking-wider mb-1.5"
                    >
                      Project
                    </label>
                    <Select
                      id="edit-pod-project"
                      value={editProject}
                      onChange={(e) => setEditProject(e.target.value)}
                      options={PROJECTS.map((p) => ({ value: p, label: p }))}
                      className="w-full ds-mono"
                    />
                  </div>

                  <div className="space-y-2">
                    <label
                      htmlFor="edit-pod-tag-input"
                      style={{ color: 'var(--text-muted)' }}
                      className="ds-mono block text-[11px] uppercase tracking-wider"
                    >
                      Tags
                    </label>
                    <div className="flex items-center gap-1.5">
                      <Input
                        id="edit-pod-tag-input"
                        value={tagInput}
                        onChange={(e) => setTagInput(e.target.value)}
                        onKeyDown={handleAddEditTag}
                        placeholder="Add tag"
                      />
                      <Button
                        type="button"
                        variant="secondary"
                        size="icon"
                        onClick={handleAddEditTag}
                        title="Add tag"
                        ariaLabel="Add tag"
                      >
                        <Plus className="w-4 h-4" />
                      </Button>
                    </div>

                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {editTags.map((tag) => (
                        <Badge
                          key={tag}
                          style={{
                            backgroundColor: 'var(--surface-raised)',
                            color: 'var(--text-default)',
                            borderColor: 'var(--border-subtle)',
                          }}
                        >
                          <span>#{tag}</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveEditTag(tag)}
                            aria-label={`Remove ${tag}`}
                            style={{ color: 'var(--text-muted)' }}
                            className="hover:text-[var(--destructive)] cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </Badge>
                      ))}
                    </div>
                  </div>
                </Card>

                <Card className="p-4 space-y-2 text-xs ds-mono">
                  <div className="flex items-center justify-between">
                    <span style={{ color: 'var(--text-muted)' }}>Created</span>
                    <span>{activePod.createdAt}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span style={{ color: 'var(--text-muted)' }}>Updated</span>
                    <span style={{ color: 'var(--action-primary)' }}>{activePod.updatedLabel}</span>
                  </div>
                </Card>
              </div>
            </form>
          </section>
        )}

        {/* ------------------------------------------------------------------
            2. OVERVIEW PAGE
           ------------------------------------------------------------------ */}
        {!activePod && activeTab === 'overview' && !selectedProjectDrilldown && (
          <section className="flex flex-col gap-6">
            <div>
              <h1 className="ds-title text-2xl sm:text-3xl" style={{ color: 'var(--text-default)' }}>
                Overview
              </h1>
              <p className="text-xs sm:text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
                Workspace summary, project repositories, and recent pod updates.
              </p>
            </div>

            {/* Top Metric Cards: Total Pods, Projects, Quick Ideas, Recent Notes */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <Card className="p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                    Total Pods
                  </span>
                  <FileText className="w-4 h-4" style={{ color: 'var(--action-primary)' }} />
                </div>
                <div className="ds-title text-2xl mt-2">{pods.length}</div>
              </Card>

              <Card className="p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                    Projects
                  </span>
                  <Layers className="w-4 h-4" style={{ color: 'var(--accent-secondary)' }} />
                </div>
                <div className="ds-title text-2xl mt-2">{PROJECTS.length}</div>
              </Card>

              {/* Quick Ideas: fast capture bucket for raw hypotheses, routing sketches, and feature angles */}
              <Card className="p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                    Quick Ideas
                  </span>
                  <Sparkles className="w-4 h-4" style={{ color: 'var(--accent-opt1)' }} />
                </div>
                <div className="ds-title text-2xl mt-2">{quickIdeasCount}</div>
                <p className="text-[11px] mt-1.5 leading-snug" style={{ color: 'var(--text-muted)' }}>
                  Early concepts and experiments ready to shape into specs or tasks.
                </p>
              </Card>

              {/* Recent Notes: curated study takeaways and technical reference entries */}
              <Card className="p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                    Recent Notes
                  </span>
                  <Clock className="w-4 h-4" style={{ color: 'var(--accent-opt2)' }} />
                </div>
                <div className="ds-title text-2xl mt-2">{recentNotesCount}</div>
                <p className="text-[11px] mt-1.5 leading-snug" style={{ color: 'var(--text-muted)' }}>
                  Learning takeaways and reference lookups for fast recall across builds.
                </p>
              </Card>
            </div>

            {/* Clickable Projects Grid (drills into that project's pods) */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="ds-title text-lg" style={{ color: 'var(--text-default)' }}>
                  Projects
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('projects')}
                  style={{ color: 'var(--action-primary)' }}
                  className="text-xs font-medium inline-flex items-center gap-1 hover:underline cursor-pointer"
                >
                  <span>All projects</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {PROJECTS.map((proj) => {
                  const count = pods.filter((p) => p.project === proj).length;
                  return (
                    <Card
                      key={proj}
                      onClick={() => drillIntoProject(proj)}
                      className="p-4 flex flex-col justify-between gap-3 hover:border-[var(--action-primary)]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <Folder
                            className="w-4 h-4 shrink-0"
                            style={{ color: 'var(--action-primary)' }}
                          />
                          <span className="ds-mono text-xs font-semibold truncate">{proj}</span>
                        </div>
                        <Badge
                          style={{
                            backgroundColor: 'var(--surface-raised)',
                            color: 'var(--text-default)',
                            borderColor: 'var(--border-subtle)',
                          }}
                        >
                          {count}
                        </Badge>
                      </div>
                      <p
                        className="text-xs leading-relaxed line-clamp-2"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        {PROJECT_DESCRIPTIONS[proj]}
                      </p>
                    </Card>
                  );
                })}
              </div>
            </div>

            {/* Recent Pods Table with Column Headers */}
            <div className="space-y-3">
              <h2 className="ds-title text-lg" style={{ color: 'var(--text-default)' }}>
                Recent Pods
              </h2>
              <Table>
                <TableHeader>
                  <tr>
                    <TableHeadCell>Title</TableHeadCell>
                    <TableHeadCell>Category</TableHeadCell>
                    <TableHeadCell>Project</TableHeadCell>
                    <TableHeadCell>Updated</TableHeadCell>
                    <TableHeadCell className="text-right">Action</TableHeadCell>
                  </tr>
                </TableHeader>
                <TableBody>
                  {pods.slice(0, 4).map((pod) => (
                    <TableRow
                      key={pod.id}
                      onClick={() => handleOpenPod(pod)}
                    >
                      <TableCell className="font-medium">{pod.title}</TableCell>
                      <TableCell>
                        <Badge style={getCategoryBadgeStyle(pod.category)}>{pod.category}</Badge>
                      </TableCell>
                      <TableCell>
                        {pod.project ? (
                          <Badge
                            style={{
                              backgroundColor: 'var(--surface-raised)',
                              color: 'var(--text-default)',
                              borderColor: 'var(--border-subtle)',
                            }}
                          >
                            <Folder className="w-3 h-3" style={{ color: 'var(--text-muted)' }} />
                            <span>{pod.project}</span>
                          </Badge>
                        ) : (
                          <span style={{ color: 'var(--text-muted)' }}>—</span>
                        )}
                      </TableCell>
                      <TableCell
                        className="ds-mono text-[11px] whitespace-nowrap"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        {pod.updatedLabel}
                      </TableCell>
                      <TableCell className="text-right whitespace-nowrap">
                        <Badge
                          style={{
                            backgroundColor: 'var(--surface-raised)',
                            color: 'var(--text-muted)',
                            borderColor: 'var(--border-subtle)',
                          }}
                        >
                          {pod.lastAction || 'Edited'}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </section>
        )}

        {/* ------------------------------------------------------------------
            3. PROJECTS INDEX VIEW
           ------------------------------------------------------------------ */}
        {!activePod && activeTab === 'projects' && !selectedProjectDrilldown && (
          <section className="flex flex-col gap-4">
            <div>
              <h1 className="ds-title text-2xl sm:text-3xl" style={{ color: 'var(--text-default)' }}>
                Projects
              </h1>
              <p className="text-xs sm:text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
                Select a project to filter and manage its pods.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {PROJECTS.map((proj) => {
                const count = pods.filter((p) => p.project === proj).length;
                return (
                  <Card
                    key={proj}
                    onClick={() => drillIntoProject(proj)}
                    className="p-5 flex flex-col justify-between gap-4 hover:border-[var(--action-primary)]"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Folder
                            className="w-4 h-4"
                            style={{ color: 'var(--action-primary)' }}
                          />
                          <span className="ds-mono text-sm font-semibold">{proj}</span>
                        </div>
                        <Badge
                          style={{
                            backgroundColor: 'var(--surface-raised)',
                            color: 'var(--text-default)',
                            borderColor: 'var(--border-subtle)',
                          }}
                        >
                          {count} pods
                        </Badge>
                      </div>
                      <p className="text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                        {PROJECT_DESCRIPTIONS[proj]}
                      </p>
                    </div>
                    <div className="flex justify-end" style={{ color: 'var(--action-primary)' }}>
                      <ArrowRight className="w-4 h-4" />
                    </div>
                  </Card>
                );
              })}
            </div>
          </section>
        )}

        {/* ------------------------------------------------------------------
            4. ALL PODS & PROJECT DRILL-DOWN VIEW
           ------------------------------------------------------------------ */}
        {isPodCollectionView && (
          <section className="flex flex-col gap-4">
            {/* Page Heading + Optional Project Drill-Down Back Button */}
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                {selectedProjectDrilldown && (
                  <Button
                    variant="secondary"
                    size="icon"
                    onClick={() => {
                      setSelectedProjectDrilldown(null);
                      setSelectedProject('all');
                      setActiveTab('projects');
                    }}
                    title="Back"
                    ariaLabel="Back"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </Button>
                )}
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h1
                      className="ds-title text-2xl sm:text-3xl truncate"
                      style={{ color: 'var(--text-default)' }}
                    >
                      {selectedProjectDrilldown || 'All Pods'}
                    </h1>
                    <Badge
                      style={{
                        backgroundColor: 'var(--surface-raised)',
                        color: 'var(--text-muted)',
                        borderColor: 'var(--border-subtle)',
                      }}
                    >
                      {visiblePods.length}
                    </Badge>
                  </div>
                </div>
              </div>
            </div>

            {/* Dedicated Search & Filter Toolbar */}
            <Card className="p-3 flex flex-col gap-2.5">
              <div className="relative">
                <Search
                  style={{ color: 'var(--text-muted)' }}
                  className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search title, content, project, or #tag..."
                  className="pl-9 pr-8"
                  ariaLabel="Search pods"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    style={{ color: 'var(--text-muted)' }}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 hover:text-[var(--text-default)] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Select
                    value={selectedCategory}
                    onChange={(e) => setSelectedCategory(e.target.value)}
                    ariaLabel="Filter by category"
                    options={CATEGORIES.map((c) => ({ value: c.key, label: c.label }))}
                  />

                  {!selectedProjectDrilldown && (
                    <Select
                      value={selectedProject}
                      onChange={(e) => setSelectedProject(e.target.value)}
                      ariaLabel="Filter by project"
                      options={[
                        { value: 'all', label: 'All Projects' },
                        ...PROJECTS.map((p) => ({ value: p, label: p })),
                      ]}
                    />
                  )}

                  <Select
                    value={timeFilter}
                    onChange={(e) => setTimeFilter(e.target.value)}
                    ariaLabel="Filter by timeframe"
                    options={[
                      { value: 'all', label: 'All Time' },
                      { value: '7d', label: 'Past 7d' },
                      { value: '30d', label: 'Past 30d' },
                    ]}
                  />

                  <Select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    ariaLabel="Sort pods"
                    options={[
                      { value: 'updated-desc', label: 'Updated' },
                      { value: 'created-desc', label: 'Created' },
                      { value: 'title-asc', label: 'A–Z' },
                    ]}
                  />
                </div>

                {/* Icon-first Multi-Select + Grid/Table View Switcher */}
                <div className="flex items-center gap-1.5">
                  <Button
                    variant={multiSelectActive ? 'primary' : 'secondary'}
                    size="icon"
                    onClick={() => {
                      setMultiSelectActive((prev) => {
                        if (prev) setSelectedPodIds([]);
                        return !prev;
                      });
                    }}
                    title="Multi-select"
                    ariaLabel="Multi-select"
                  >
                    <CheckSquare className="w-4 h-4" />
                  </Button>

                  <Button
                    variant={viewMode === 'grid' ? 'primary' : 'secondary'}
                    size="icon"
                    onClick={() => setViewMode('grid')}
                    title="Grid view"
                    ariaLabel="Grid view"
                  >
                    <LayoutGrid className="w-4 h-4" />
                  </Button>

                  <Button
                    variant={viewMode === 'table' ? 'primary' : 'secondary'}
                    size="icon"
                    onClick={() => setViewMode('table')}
                    title="Table view"
                    ariaLabel="Table view"
                  >
                    <TableIcon className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </Card>

            {/* Floating Bulk Action Bar when Multi-Select is active */}
            {multiSelectActive && (
              <Card
                elevated
                style={{
                  borderColor: 'var(--action-primary)',
                }}
                className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 sticky bottom-4 z-20"
              >
                <div className="flex items-center gap-3">
                  <Checkbox
                    checked={
                      visiblePods.length > 0 &&
                      visiblePods.every((p) => selectedPodIds.includes(p.id))
                    }
                    onChange={toggleSelectAllVisible}
                    ariaLabel="Select all visible pods"
                  />
                  <span className="ds-mono text-xs font-medium">
                    {selectedPodIds.length} selected
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <Select
                    value=""
                    onChange={(e) => handleBulkAssignProject(e.target.value)}
                    ariaLabel="Move selected pods to project"
                    options={[
                      { value: '', label: 'Move to project...' },
                      ...PROJECTS.map((p) => ({ value: p, label: p })),
                    ]}
                  />
                  <Button
                    variant="destructive"
                    size="icon"
                    disabled={selectedPodIds.length === 0}
                    onClick={handleBulkDelete}
                    title="Delete selected"
                    ariaLabel="Delete selected"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => {
                      setSelectedPodIds([]);
                      setMultiSelectActive(false);
                    }}
                    title="Exit multi-select"
                    ariaLabel="Exit multi-select"
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>
              </Card>
            )}

            {/* Empty State */}
            {visiblePods.length === 0 ? (
              <Card className="p-8 text-center space-y-3">
                <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                  No pods match the current search or filter criteria.
                </p>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedCategory('all');
                    if (!selectedProjectDrilldown) setSelectedProject('all');
                    setTimeFilter('all');
                  }}
                >
                  Reset filters
                </Button>
              </Card>
            ) : viewMode === 'grid' ? (
              /* GRID VIEW: Whole card is clickable to open Pod Detail & Editor */
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {visiblePods.map((pod) => {
                  const isSelected = selectedPodIds.includes(pod.id);
                  return (
                    <Card
                      key={pod.id}
                      onClick={() => handleOpenPod(pod)}
                      style={{
                        borderColor: isSelected ? 'var(--action-primary)' : 'var(--border-subtle)',
                      }}
                      className="p-4 flex flex-col justify-between gap-3 hover:border-[var(--action-primary)]"
                    >
                      <div className="space-y-2.5">
                        {/* Top row: optional selection checkbox + round category pill + icon dropdown */}
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            {multiSelectActive && (
                              <Checkbox
                                checked={isSelected}
                                onChange={() => toggleSelectId(pod.id)}
                                ariaLabel={`Select ${pod.title}`}
                              />
                            )}
                            <Badge style={getCategoryBadgeStyle(pod.category)}>{pod.category}</Badge>
                            {pod.pinned && (
                              <Pin
                                className="w-3.5 h-3.5 shrink-0"
                                style={{ color: 'var(--action-primary)' }}
                              />
                            )}
                          </div>

                          <DropdownMenu
                            open={openMenuPodId === pod.id}
                            onToggle={() =>
                              setOpenMenuPodId((prev) => (prev === pod.id ? null : pod.id))
                            }
                            onClose={() => setOpenMenuPodId(null)}
                            items={[
                              {
                                label: 'Edit',
                                icon: <Edit3 className="w-3.5 h-3.5" />,
                                onClick: () => handleOpenPod(pod),
                              },
                              {
                                label: pod.pinned ? 'Unpin' : 'Pin',
                                icon: <Pin className="w-3.5 h-3.5" />,
                                onClick: () => handleTogglePin(pod.id),
                              },
                              {
                                label: 'Delete',
                                icon: <Trash2 className="w-3.5 h-3.5" />,
                                destructive: true,
                                onClick: () => handleDeletePod(pod.id),
                              },
                            ]}
                          />
                        </div>

                        {/* Title & Excerpt */}
                        <h3
                          className="ds-title text-base leading-snug"
                          style={{ color: 'var(--text-default)' }}
                        >
                          {pod.title}
                        </h3>
                        <p
                          className="text-xs leading-relaxed line-clamp-2"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          {pod.content}
                        </p>

                        {/* Round Tags */}
                        {pod.tags.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 pt-0.5">
                            {pod.tags.map((tag) => (
                              <Badge
                                key={tag}
                                style={{
                                  backgroundColor: 'var(--surface-raised)',
                                  color: 'var(--text-muted)',
                                  borderColor: 'var(--border-subtle)',
                                }}
                              >
                                <Tag className="w-2.5 h-2.5" />
                                <span>{tag}</span>
                              </Badge>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Footer: Round Project Pill with Folder icon + Updated timestamp */}
                      <div
                        style={{ borderColor: 'var(--border-subtle)' }}
                        className="pt-2.5 border-t flex items-center justify-between gap-2 text-[11px]"
                      >
                        {pod.project ? (
                          <Badge
                            style={{
                              backgroundColor: 'var(--surface-raised)',
                              color: 'var(--text-default)',
                              borderColor: 'var(--border-subtle)',
                            }}
                          >
                            <Folder className="w-3 h-3" style={{ color: 'var(--text-muted)' }} />
                            <span>{pod.project}</span>
                          </Badge>
                        ) : (
                          <span />
                        )}
                        <span className="ds-mono" style={{ color: 'var(--text-muted)' }}>
                          {pod.updatedLabel}
                        </span>
                      </div>
                    </Card>
                  );
                })}
              </div>
            ) : (
              /* TABLE VIEW with Column Headers */
              <Table>
                <TableHeader>
                  <tr>
                    {multiSelectActive && (
                      <TableHeadCell className="w-10">
                        <Checkbox
                          checked={
                            visiblePods.length > 0 &&
                            visiblePods.every((p) => selectedPodIds.includes(p.id))
                          }
                          onChange={toggleSelectAllVisible}
                          ariaLabel="Select all rows"
                        />
                      </TableHeadCell>
                    )}
                    <TableHeadCell>Title</TableHeadCell>
                    <TableHeadCell>Category</TableHeadCell>
                    <TableHeadCell>Project</TableHeadCell>
                    <TableHeadCell>Updated</TableHeadCell>
                    <TableHeadCell className="text-right">Action</TableHeadCell>
                  </tr>
                </TableHeader>
                <TableBody>
                  {visiblePods.map((pod) => {
                    const isSelected = selectedPodIds.includes(pod.id);
                    return (
                      <TableRow
                        key={pod.id}
                        selected={isSelected}
                        onClick={() => handleOpenPod(pod)}
                      >
                        {multiSelectActive && (
                          <TableCell onClick={(e) => e.stopPropagation()}>
                            <Checkbox
                              checked={isSelected}
                              onChange={() => toggleSelectId(pod.id)}
                              ariaLabel={`Select ${pod.title}`}
                            />
                          </TableCell>
                        )}
                        <TableCell className="font-medium">
                          <div className="flex items-center gap-2">
                            {pod.pinned && (
                              <Pin
                                className="w-3.5 h-3.5 shrink-0"
                                style={{ color: 'var(--action-primary)' }}
                              />
                            )}
                            <span>{pod.title}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge style={getCategoryBadgeStyle(pod.category)}>{pod.category}</Badge>
                        </TableCell>
                        <TableCell>
                          {pod.project ? (
                            <Badge
                              style={{
                                backgroundColor: 'var(--surface-raised)',
                                color: 'var(--text-default)',
                                borderColor: 'var(--border-subtle)',
                              }}
                            >
                              <Folder className="w-3 h-3" style={{ color: 'var(--text-muted)' }} />
                              <span>{pod.project}</span>
                            </Badge>
                          ) : (
                            <span style={{ color: 'var(--text-muted)' }}>—</span>
                          )}
                        </TableCell>
                        <TableCell
                          className="ds-mono text-[11px] whitespace-nowrap"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          {pod.updatedLabel}
                        </TableCell>
                        <TableCell
                          className="text-right whitespace-nowrap"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <DropdownMenu
                            open={openMenuPodId === pod.id}
                            onToggle={() =>
                              setOpenMenuPodId((prev) => (prev === pod.id ? null : pod.id))
                            }
                            onClose={() => setOpenMenuPodId(null)}
                            items={[
                              {
                                label: 'Edit',
                                icon: <Edit3 className="w-3.5 h-3.5" />,
                                onClick: () => handleOpenPod(pod),
                              },
                              {
                                label: pod.pinned ? 'Unpin' : 'Pin',
                                icon: <Pin className="w-3.5 h-3.5" />,
                                onClick: () => handleTogglePin(pod.id),
                              },
                              {
                                label: 'Delete',
                                icon: <Trash2 className="w-3.5 h-3.5" />,
                                destructive: true,
                                onClick: () => handleDeletePod(pod.id),
                              },
                            ]}
                          />
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )}
          </section>
        )}
      </main>

      {/* ====================================================================
          NEW POD DIALOG
         ==================================================================== */}
      <Dialog open={newPodOpen} onClose={() => setNewPodOpen(false)} title="New Pod">
        <form onSubmit={handleCreateNewPod} className="space-y-3">
          <div>
            <label
              htmlFor="new-pod-title"
              style={{ color: 'var(--text-muted)' }}
              className="ds-mono block text-[11px] uppercase tracking-wider mb-1"
            >
              Title
            </label>
            <Input
              id="new-pod-title"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Pod title"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label
                htmlFor="new-pod-category"
                style={{ color: 'var(--text-muted)' }}
                className="ds-mono block text-[11px] uppercase tracking-wider mb-1"
              >
                Category
              </label>
              <Select
                id="new-pod-category"
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                options={CATEGORIES.filter((c) => c.key !== 'all').map((c) => ({
                  value: c.key,
                  label: c.label,
                }))}
                className="w-full"
              />
            </div>

            <div>
              <label
                htmlFor="new-pod-project"
                style={{ color: 'var(--text-muted)' }}
                className="ds-mono block text-[11px] uppercase tracking-wider mb-1"
              >
                Project
              </label>
              <Select
                id="new-pod-project"
                value={selectedProjectDrilldown || newProject}
                onChange={(e) => setNewProject(e.target.value)}
                options={PROJECTS.map((p) => ({ value: p, label: p }))}
                className="w-full ds-mono"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="new-pod-tags"
              style={{ color: 'var(--text-muted)' }}
              className="ds-mono block text-[11px] uppercase tracking-wider mb-1"
            >
              Tags
            </label>
            <Input
              id="new-pod-tags"
              value={newTagsText}
              onChange={(e) => setNewTagsText(e.target.value)}
              placeholder="tag1, tag2"
            />
          </div>

          <div>
            <label
              htmlFor="new-pod-content"
              style={{ color: 'var(--text-muted)' }}
              className="ds-mono block text-[11px] uppercase tracking-wider mb-1"
            >
              Content
            </label>
            <textarea
              id="new-pod-content"
              rows={4}
              value={newContent}
              onChange={(e) => setNewContent(e.target.value)}
              placeholder="Write notes..."
              style={{
                backgroundColor: 'var(--surface-sunken)',
                color: 'var(--text-default)',
                borderColor: 'var(--border-subtle)',
                borderRadius: 'var(--r-sm)',
              }}
              className="w-full border p-2.5 text-xs outline-none focus:border-[var(--action-primary)] resize-y"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" size="sm" onClick={() => setNewPodOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm">
              Create
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}