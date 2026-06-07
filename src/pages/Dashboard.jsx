import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { db } from '@/lib/supabase';
import { format, differenceInDays, eachDayOfInterval, isToday, subDays, addDays } from 'date-fns';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { Clock } from 'lucide-react';

const SUBJECT_COLORS = { Physics: '#38BDF8', Chemistry: '#34D399', Mathematics: '#F472B6' };

function ExamCountdownCard({ profile }) {
  const [exam, setExam] = useState(null);

  useEffect(() => {
    if (!profile) return;
    // Use maybeSingle() — returns null (not error) when no row matches
    db.exams()
      .select('name,exam_date')
      .eq('user_id', profile.id)
      .eq('status', 'upcoming')
      .order('exam_date', { ascending: true })
      .limit(1)
      .maybeSingle()
      .then(({ data }) => { if (data) setExam(data); });
  }, [profile]);

  const examDate = exam?.exam_date
    ? new Date(exam.exam_date)
    : (profile?.exam_date ? new Date(profile.exam_date) : null);
  const daysLeft = examDate ? Math.max(0, differenceInDays(examDate, new Date())) : null;

  return (
    <div className="card" style={{ background: 'linear-gradient(135deg, rgba(108,99,255,0.15), rgba(167,139,250,0.08))', borderColor: 'rgba(108,99,255,0.2)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <div className="stat-label">Next Exam</div>
          <div style={{ fontWeight: 900, fontSize: 'var(--font-size-lg)', marginTop: 4 }}>
            {exam?.name || profile?.target_exam || 'JEE Advanced'}
          </div>
          {examDate && (
            <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-secondary)', marginTop: 2 }}>
              {format(examDate, 'dd MMM yyyy')}
            </div>
          )}
        </div>
        <div style={{ textAlign: 'right' }}>
          {daysLeft !== null ? (
            <>
              <div style={{ fontSize: 48, fontWeight: 900, color: 'var(--color-accent)', lineHeight: 1 }}>{daysLeft}</div>
              <div style={{ fontSize: 'var(--font-size-xs)', fontWeight: 700, color: 'var(--color-text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>days left</div>
            </>
          ) : (
            <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-tertiary)' }}>No exam set</div>
          )}
        </div>
      </div>
    </div>
  );
}

function TodayStudyCard({ userId }) {
  const [todayMinutes, setTodayMinutes] = useState(0);
  const [goalMinutes, setGoalMinutes]   = useState(480);

  useEffect(() => {
    if (!userId) return;
    const today = format(new Date(), 'yyyy-MM-dd');
    Promise.all([
      db.studyLogs().select('duration_minutes').eq('user_id', userId).eq('study_date', today),
      db.profiles().select('daily_goal_hours').eq('id', userId).maybeSingle(),
    ]).then(([{ data: logs }, { data: prof }]) => {
      if (logs) setTodayMinutes(logs.reduce((s, l) => s + (l.duration_minutes || 0), 0));
      if (prof) setGoalMinutes(Math.round((prof.daily_goal_hours || 8) * 60));
    });
  }, [userId]);

  const pct = Math.min(100, goalMinutes > 0 ? Math.round((todayMinutes / goalMinutes) * 100) : 0);
  const hrs = (todayMinutes / 60).toFixed(1);

  return (
    <div className="card">
      <div className="flex-between mb-sm">
        <div className="stat-label">Today's Study</div>
        <Clock size={16} style={{ color: 'var(--color-accent)' }} />
      </div>
      <div style={{ fontSize: 'var(--font-size-3xl)', fontWeight: 900, color: 'var(--color-accent)', lineHeight: 1 }}>
        {hrs}<span style={{ fontSize: 'var(--font-size-sm)', fontWeight: 600, color: 'var(--color-text-secondary)', marginLeft: 4 }}>hrs</span>
      </div>
      <div style={{ margin: '12px 0 6px' }}>
        <div className="flex-between" style={{ marginBottom: 6 }}>
          <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-tertiary)' }}>Goal: {(goalMinutes / 60).toFixed(0)}h</span>
          <span style={{ fontSize: 'var(--font-size-xs)', fontWeight: 700, color: pct >= 100 ? 'var(--color-success)' : 'var(--color-text-secondary)' }}>{pct}%</span>
        </div>
        <div className="progress-bar">
          <div className="progress-fill" style={{ width: `${pct}%`, background: pct >= 100 ? 'var(--color-success)' : 'var(--color-accent)' }} />
        </div>
      </div>
    </div>
  );
}

function StreakCard({ profile }) {
  const streak  = profile?.current_streak || 0;
  const longest = profile?.longest_streak  || 0;
  return (
    <div className="card" style={{
      background:   streak > 0 ? 'linear-gradient(135deg, rgba(251,191,36,0.1), rgba(251,191,36,0.05))' : undefined,
      borderColor:  streak > 0 ? 'rgba(251,191,36,0.2)' : undefined,
    }}>
      <div className="flex-between mb-sm">
        <div className="stat-label">Current Streak</div>
        <span className="streak-fire">🔥</span>
      </div>
      <div style={{ fontSize: 'var(--font-size-3xl)', fontWeight: 900, color: streak > 0 ? 'var(--color-warning)' : 'var(--color-text-tertiary)', lineHeight: 1 }}>
        {streak}<span style={{ fontSize: 'var(--font-size-sm)', fontWeight: 600, color: 'var(--color-text-secondary)', marginLeft: 4 }}>days</span>
      </div>
      <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-tertiary)', marginTop: 8 }}>Best: {longest} days</div>
    </div>
  );
}

function WeeklyChart({ userId }) {
  const [data, setData] = useState([]);

  useEffect(() => {
    if (!userId) return;
    const end   = new Date();
    const start = subDays(end, 6);
    const days  = eachDayOfInterval({ start, end });

    db.studyLogs()
      .select('study_date, duration_minutes')
      .eq('user_id', userId)
      .gte('study_date', format(start, 'yyyy-MM-dd'))
      .lte('study_date', format(end,   'yyyy-MM-dd'))
      .then(({ data: logs }) => {
        const byDate = {};
        (logs || []).forEach(l => {
          byDate[l.study_date] = (byDate[l.study_date] || 0) + (l.duration_minutes || 0);
        });
        setData(days.map(d => ({
          day:     format(d, 'EEE'),
          minutes: byDate[format(d, 'yyyy-MM-dd')] || 0,
          isToday: isToday(d),
        })));
      });
  }, [userId]);

  const totalHours = data.reduce((s, d) => s + d.minutes, 0);

  return (
    <div className="card" style={{ gridColumn: 'span 2' }}>
      <div className="section-header">
        <div className="section-title">Weekly Progress</div>
        <span className="badge badge-accent">
          {totalHours > 0 ? `${(totalHours / 60).toFixed(1)}h total` : 'No data'}
        </span>
      </div>
      <div style={{ height: 160 }}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="studyGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%"  stopColor="#6C63FF" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#6C63FF" stopOpacity={0}   />
              </linearGradient>
            </defs>
            <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: 'rgba(255,255,255,0.4)' }} />
            <YAxis axisLine={false} tickLine={false} tickFormatter={v => `${(v / 60).toFixed(0)}h`} tick={{ fontSize: 10, fill: 'rgba(255,255,255,0.4)' }} />
            <Tooltip
              formatter={v => [`${(v / 60).toFixed(1)}h`, 'Study Time']}
              contentStyle={{ background: 'var(--color-surface-2)', border: '1px solid var(--color-border)', borderRadius: 8, fontSize: 12 }}
            />
            <Area type="monotone" dataKey="minutes" stroke="#6C63FF" strokeWidth={2.5} fill="url(#studyGrad)"
              dot={{ fill: '#6C63FF', r: 3, strokeWidth: 0 }} activeDot={{ r: 5, fill: '#6C63FF' }} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

function SubjectDistribution({ userId }) {
  const [data, setData] = useState([]);

  useEffect(() => {
    if (!userId) return;
    const since = format(subDays(new Date(), 30), 'yyyy-MM-dd');
    db.studyLogs()
      .select('subject, duration_minutes')
      .eq('user_id', userId)
      .gte('study_date', since)
      .then(({ data: logs }) => {
        const totals = {};
        (logs || []).forEach(l => {
          totals[l.subject] = (totals[l.subject] || 0) + (l.duration_minutes || 0);
        });
        const total = Object.values(totals).reduce((a, b) => a + b, 0) || 1;
        setData(
          Object.entries(totals).map(([name, mins]) => ({
            name,
            value: Math.round((mins / total) * 100),
            hours: (mins / 60).toFixed(1),
            color: SUBJECT_COLORS[name] || '#6C63FF',
          }))
        );
      });
  }, [userId]);

  if (!data.length) return null;

  return (
    <div className="card">
      <div className="section-header">
        <div className="section-title">Subject Split</div>
        <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-tertiary)' }}>30 days</span>
      </div>
      <div style={{ height: 120, marginBottom: 12 }}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={data} cx="50%" cy="50%" innerRadius={35} outerRadius={55} paddingAngle={3} dataKey="value">
              {data.map(entry => <Cell key={entry.name} fill={entry.color} />)}
            </Pie>
            <Tooltip
              formatter={(v, _n, p) => [`${p.payload.hours}h (${v}%)`, _n]}
              contentStyle={{ background: 'var(--color-surface-2)', border: '1px solid var(--color-border)', borderRadius: 8, fontSize: 12 }}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {data.map(d => (
          <div key={d.name} className="flex-between">
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <div className="color-dot" style={{ background: d.color }} />
              <span style={{ fontSize: 'var(--font-size-xs)', fontWeight: 600 }}>{d.name}</span>
            </div>
            <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-secondary)', fontWeight: 700 }}>{d.hours}h</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function PendingTasksCard({ userId }) {
  const [tasks, setTasks] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    if (!userId) return;
    db.tasks()
      .select('id,title,priority,due_date,subject')
      .eq('user_id', userId)
      .in('status', ['todo', 'in_progress'])
      .is('parent_id', null)
      .order('due_date', { ascending: true, nullsFirst: false })
      .limit(5)
      .then(({ data }) => { if (data) setTasks(data); });
  }, [userId]);

  const priorityColor = { urgent: 'var(--color-danger)', high: 'var(--color-warning)', medium: 'var(--color-info)', low: 'var(--color-text-tertiary)' };

  return (
    <div className="card">
      <div className="section-header">
        <div className="section-title">Pending Tasks</div>
        <span className="section-action" onClick={() => navigate('/tasks')} role="button" tabIndex={0} onKeyDown={e => e.key === 'Enter' && navigate('/tasks')}>View all →</span>
      </div>
      {tasks.length === 0 ? (
        <div style={{ textAlign: 'center', padding: 'var(--spacing-lg)', color: 'var(--color-text-tertiary)', fontSize: 'var(--font-size-sm)' }}>✅ All caught up!</div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-sm)' }}>
          {tasks.map(t => (
            <div
              key={t.id} className="card card-xs"
              style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-sm)', cursor: 'pointer' }}
              onClick={() => navigate('/tasks')} role="button" tabIndex={0} onKeyDown={e => e.key === 'Enter' && navigate('/tasks')}
            >
              <div style={{ width: 4, height: 32, borderRadius: 2, background: priorityColor[t.priority] || 'var(--color-text-tertiary)', flexShrink: 0 }} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 'var(--font-size-sm)', fontWeight: 600 }} className="truncate">{t.title}</div>
                <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-tertiary)' }}>
                  {t.subject}{t.due_date ? ` · Due ${format(new Date(t.due_date), 'dd MMM')}` : ''}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function UpcomingRevisionsCard({ userId }) {
  const [revisions, setRevisions] = useState([]);
  const navigate = useNavigate();
  const today = format(new Date(), 'yyyy-MM-dd');

  useEffect(() => {
    if (!userId) return;
    db.revisions()
      .select('id,subject,chapter,scheduled_date,revision_number')
      .eq('user_id', userId)
      .eq('status', 'pending')
      .lte('scheduled_date', format(addDays(new Date(), 3), 'yyyy-MM-dd'))
      .order('scheduled_date', { ascending: true })
      .limit(5)
      .then(({ data }) => { if (data) setRevisions(data); });
  }, [userId]);

  const isOverdue = d => d < today;
  const subjectColor = { Physics: 'var(--color-physics)', Chemistry: 'var(--color-chemistry)', Mathematics: 'var(--color-mathematics)' };

  return (
    <div className="card">
      <div className="section-header">
        <div className="section-title">Upcoming Revisions</div>
        <span className="section-action" onClick={() => navigate('/revision')} role="button" tabIndex={0} onKeyDown={e => e.key === 'Enter' && navigate('/revision')}>View all →</span>
      </div>
      {revisions.length === 0 ? (
        <div style={{ textAlign: 'center', padding: 'var(--spacing-lg)', color: 'var(--color-text-tertiary)', fontSize: 'var(--font-size-sm)' }}>📚 No upcoming revisions</div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-sm)' }}>
          {revisions.map(r => (
            <div key={r.id} className="card card-xs flex-between" style={{ borderColor: isOverdue(r.scheduled_date) ? 'rgba(248,113,113,0.3)' : undefined }}>
              <div style={{ display: 'flex', gap: 'var(--spacing-sm)', alignItems: 'center', minWidth: 0, flex: 1 }}>
                <div className="color-dot" style={{ background: subjectColor[r.subject] || 'var(--color-accent)', flexShrink: 0 }} />
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ fontSize: 'var(--font-size-xs)', fontWeight: 700 }} className="truncate">{r.chapter}</div>
                  <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-tertiary)' }}>{r.subject} · Rev #{r.revision_number}</div>
                </div>
              </div>
              <span className={`badge ${isOverdue(r.scheduled_date) ? 'badge-danger' : 'badge-info'}`}>
                {isOverdue(r.scheduled_date) ? 'Overdue' : format(new Date(r.scheduled_date + 'T00:00:00'), 'dd MMM')}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function RecentMistakesCard({ userId }) {
  const [mistakes, setMistakes] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    if (!userId) return;
    db.mistakes()
      .select('id,subject,chapter,mistake_type,difficulty')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(4)
      .then(({ data }) => { if (data) setMistakes(data); });
  }, [userId]);

  const typeLabel = { conceptual: '💡', calculation: '🔢', silly: '🤦', formula: '📐', time_management: '⏱', guessing: '🎲', reading: '📖', other: '❓' };
  const diffBadge = d => d === 'hard' || d === 'very_hard' ? 'badge-danger' : d === 'medium' ? 'badge-warning' : 'badge-success';

  return (
    <div className="card">
      <div className="section-header">
        <div className="section-title">Recent Mistakes</div>
        <span className="section-action" onClick={() => navigate('/mistakes')} role="button" tabIndex={0} onKeyDown={e => e.key === 'Enter' && navigate('/mistakes')}>View all →</span>
      </div>
      {mistakes.length === 0 ? (
        <div style={{ textAlign: 'center', padding: 'var(--spacing-lg)', color: 'var(--color-text-tertiary)', fontSize: 'var(--font-size-sm)' }}>🎯 No mistakes logged yet</div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-sm)' }}>
          {mistakes.map(m => (
            <div key={m.id} className="flex-between" style={{ padding: '6px 0', borderBottom: '1px solid var(--color-border)' }}>
              <div style={{ display: 'flex', gap: 6, alignItems: 'center', minWidth: 0, flex: 1 }}>
                <span style={{ fontSize: 14 }}>{typeLabel[m.mistake_type] || '❓'}</span>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 'var(--font-size-xs)', fontWeight: 700 }} className="truncate">{m.chapter}</div>
                  <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-tertiary)' }}>{m.subject}</div>
                </div>
              </div>
              <span className={`badge ${diffBadge(m.difficulty)}`}>{m.difficulty?.replace('_', ' ')}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function SyllabusOverviewCard({ userId }) {
  const [subjects, setSubjects] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    if (!userId) return;
    db.syllabus()
      .select('subject, theory_completion, questions_completion, mock_readiness')
      .eq('user_id', userId)
      .then(({ data }) => {
        if (!data || data.length === 0) return;
        const bySubject = {};
        data.forEach(r => {
          if (!bySubject[r.subject]) bySubject[r.subject] = { theory: [], readiness: [] };
          bySubject[r.subject].theory.push(r.theory_completion || 0);
          bySubject[r.subject].readiness.push(r.mock_readiness || 0);
        });
        setSubjects(
          Object.entries(bySubject).map(([name, vals]) => ({
            name,
            theory:    Math.round(vals.theory.reduce((a, b) => a + b, 0) / vals.theory.length),
            readiness: Math.round(vals.readiness.reduce((a, b) => a + b, 0) / vals.readiness.length),
            color: SUBJECT_COLORS[name] || 'var(--color-accent)',
          }))
        );
      });
  }, [userId]);

  if (!subjects.length) return null;

  return (
    <div className="card">
      <div className="section-header">
        <div className="section-title">Syllabus Status</div>
        <span className="section-action" onClick={() => navigate('/syllabus')} role="button" tabIndex={0} onKeyDown={e => e.key === 'Enter' && navigate('/syllabus')}>View →</span>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-md)' }}>
        {subjects.map(s => (
          <div key={s.name}>
            <div className="flex-between mb-sm">
              <span style={{ fontSize: 'var(--font-size-sm)', fontWeight: 700, color: s.color }}>{s.name}</span>
              <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-tertiary)', fontWeight: 600 }}>{s.theory}%</span>
            </div>
            <div className="progress-bar progress-sm">
              <div className="progress-fill" style={{ width: `${s.theory}%`, background: s.color }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function QuickActionsCard() {
  const navigate = useNavigate();
  const actions = [
    { icon: '📝', label: 'Log Study',    to: '/study-log' },
    { icon: '✅', label: 'Add Task',     to: '/tasks'     },
    { icon: '❌', label: 'Log Mistake',  to: '/mistakes'  },
    { icon: '📖', label: 'New Note',     to: '/notes'     },
  ];
  return (
    <div className="card">
      <div className="section-title mb-md">Quick Actions</div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--spacing-sm)' }}>
        {actions.map(a => (
          <button
            key={a.to}
            onClick={() => navigate(a.to)}
            className="btn btn-secondary"
            style={{ flexDirection: 'column', gap: 4, padding: 'var(--spacing-sm)', height: 64, justifyContent: 'center' }}
          >
            <span style={{ fontSize: 20 }}>{a.icon}</span>
            <span style={{ fontSize: 'var(--font-size-xs)', fontWeight: 700 }}>{a.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { user, profile } = useAuth();
  const hour     = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const name     = profile?.full_name?.split(' ')[0] || 'Aspirant';

  return (
    <div className="animate-fade-in">
      <div style={{ marginBottom: 'var(--spacing-xl)' }}>
        <h1 style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 900, letterSpacing: '-0.02em' }}>
          {greeting}, {name} 👋
        </h1>
        <p style={{ color: 'var(--color-text-secondary)', fontSize: 'var(--font-size-sm)', marginTop: 4 }}>
          {format(new Date(), 'EEEE, dd MMMM yyyy')} · Let's make today count
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 'var(--spacing-md)' }}>
        <ExamCountdownCard       profile={profile} />
        <TodayStudyCard          userId={user?.id} />
        <StreakCard               profile={profile} />
        <QuickActionsCard />
        <WeeklyChart             userId={user?.id} />
        <SubjectDistribution     userId={user?.id} />
        <PendingTasksCard        userId={user?.id} />
        <UpcomingRevisionsCard   userId={user?.id} />
        <RecentMistakesCard      userId={user?.id} />
        <SyllabusOverviewCard    userId={user?.id} />
      </div>
    </div>
  );
}
