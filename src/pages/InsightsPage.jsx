import { useState, useEffect } from 'react';
import { db } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { format, subDays } from 'date-fns';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis, LineChart, Line, CartesianGrid, Cell } from 'recharts';

const SUBJECTS = ['Physics', 'Chemistry', 'Mathematics'];
const SUBJECT_COLORS = { Physics: '#38BDF8', Chemistry: '#34D399', Mathematics: '#F472B6' };

function InsightCard({ title, value, subtitle, color, icon, trend }) {
  return (
    <div className="card" style={{ borderTop: `3px solid ${color || 'var(--color-accent)'}` }}>
      <div className="flex-between mb-sm">
        <div className="stat-label">{title}</div>
        <span style={{ fontSize: 20 }}>{icon}</span>
      </div>
      <div style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 900, color: color || 'var(--color-accent)', lineHeight: 1 }}>{value}</div>
      {subtitle && <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-tertiary)', marginTop: 4 }}>{subtitle}</div>}
      {trend !== undefined && trend !== null && (
        <div style={{ fontSize: 'var(--font-size-xs)', fontWeight: 700, marginTop: 4, color: trend >= 0 ? 'var(--color-success)' : 'var(--color-danger)' }}>
          {trend >= 0 ? '↑' : '↓'} {Math.abs(trend)} vs last week
        </div>
      )}
    </div>
  );
}

export default function InsightsPage() {
  const { user, profile } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      setLoading(true);
      const since30 = format(subDays(new Date(), 30), 'yyyy-MM-dd');
      const since7 = format(subDays(new Date(), 6), 'yyyy-MM-dd');
      const since14 = format(subDays(new Date(), 13), 'yyyy-MM-dd');

      const [
        { data: studyLogs },
        { data: tasks },
        { data: mistakes },
        { data: revisions },
        { data: syllabus },
        { data: mockTests },
        { data: dpps }
      ] = await Promise.all([
        db.studyLogs().select('*').eq('user_id', user.id).gte('study_date', since30),
        db.tasks().select('*').eq('user_id', user.id),
        db.mistakes().select('*').eq('user_id', user.id),
        db.revisions().select('*').eq('user_id', user.id),
        db.syllabus().select('*').eq('user_id', user.id),
        db.mockTests().select('*').eq('user_id', user.id).order('test_date'),
        db.dpps().select('*').eq('user_id', user.id),
      ]);

      // Study hours analysis
      const totalHours30 = (studyLogs || []).reduce((s, l) => s + (l.duration_minutes || 0), 0) / 60;
      const week1Logs = (studyLogs || []).filter(l => l.study_date >= since7);
      const week2Logs = (studyLogs || []).filter(l => l.study_date >= since14 && l.study_date < since7);
      const week1Hours = week1Logs.reduce((s, l) => s + (l.duration_minutes || 0), 0) / 60;
      const week2Hours = week2Logs.reduce((s, l) => s + (l.duration_minutes || 0), 0) / 60;

      // Subject distribution (30 days)
      const subjectHours = SUBJECTS.map(s => ({
        subject: s,
        hours: (studyLogs || []).filter(l => l.subject === s).reduce((sum, l) => sum + (l.duration_minutes || 0), 0) / 60,
        color: SUBJECT_COLORS[s]
      }));

      // Mistake patterns
      const mistakesByType = (mistakes || []).reduce((acc, m) => {
        acc[m.mistake_type] = (acc[m.mistake_type] || 0) + 1;
        return acc;
      }, {});

      // Chapter mistake heatmap
      const mistakesByChapter = Object.entries(
        (mistakes || []).reduce((acc, m) => {
          const key = `${m.subject}|${m.chapter}`;
          acc[key] = (acc[key] || 0) + 1;
          return acc;
        }, {})
      ).map(([key, count]) => {
        const [subject, chapter] = key.split('|');
        return { subject, chapter, count };
      }).sort((a, b) => b.count - a.count).slice(0, 10);

      // Task completion rate
      const totalTasks = (tasks || []).length;
      const doneTasks = (tasks || []).filter(t => t.status === 'done').length;
      const taskRate = totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;

      // Syllabus readiness
      const subjectReadiness = SUBJECTS.map(s => {
        const chapters = (syllabus || []).filter(c => c.subject === s);
        if (chapters.length === 0) return { subject: s, readiness: 0, theory: 0, practice: 0, mock: 0 };
        return {
          subject: s,
          readiness: Math.round(chapters.reduce((sum, c) => sum + c.mock_readiness, 0) / chapters.length),
          theory: Math.round(chapters.reduce((sum, c) => sum + c.theory_completion, 0) / chapters.length),
          practice: Math.round(chapters.reduce((sum, c) => sum + c.questions_completion, 0) / chapters.length),
          mock: Math.round(chapters.reduce((sum, c) => sum + c.mock_readiness, 0) / chapters.length),
          color: SUBJECT_COLORS[s]
        };
      });

      // Revision compliance
      const totalRevisions = (revisions || []).length;
      const doneRevisions = (revisions || []).filter(r => r.status === 'done').length;
      const overdueRevisions = (revisions || []).filter(r => r.status === 'pending' && r.scheduled_date < format(new Date(), 'yyyy-MM-dd')).length;

      // Mock test trend
      const mockTrend = (mockTests || []).slice(-6).map(t => ({
        date: format(new Date(t.test_date), 'dd MMM'),
        score: t.scored_marks || 0,
        percentile: t.percentile || 0,
        accuracy: t.attempted > 0 ? Math.round(t.correct / t.attempted * 100) : 0
      }));

      // Productivity score (0-100) — holistic
      const studyScore = Math.min(100, (week1Hours / (profile?.daily_goal_hours * 7 || 56)) * 100);
      const taskScore = taskRate;
      const revisionScore = totalRevisions > 0 ? Math.round(((totalRevisions - overdueRevisions) / totalRevisions) * 100) : 50;
      const syllabusScore = Math.round(subjectReadiness.reduce((s, r) => s + r.readiness, 0) / 3);
      const predictiveScore = Math.round((studyScore * 0.3 + taskScore * 0.15 + revisionScore * 0.2 + syllabusScore * 0.35));

      // Weekly study pattern (last 30 days by day of week)
      const dayPattern = Array(7).fill(0).map((_, i) => ({ day: ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][i], minutes: 0, count: 0 }));
      (studyLogs || []).forEach(l => {
        const dow = new Date(l.study_date).getDay();
        dayPattern[dow].minutes += l.duration_minutes || 0;
        dayPattern[dow].count += 1;
      });

      // DPP completion
      const dppTotal = (dpps || []).length;
      const dppDone = (dpps || []).filter(d => d.status === 'done').length;

      // Consistency: days studied in last 30
      const studiedDays = new Set((studyLogs || []).map(l => l.study_date)).size;
      const consistencyScore = Math.round((studiedDays / 30) * 100);

      // Radar data
      const radarData = [
        { metric: 'Study Time', value: Math.round(studyScore) },
        { metric: 'Task Rate', value: taskScore },
        { metric: 'Revisions', value: revisionScore },
        { metric: 'Syllabus', value: syllabusScore },
        { metric: 'DPP', value: dppTotal > 0 ? Math.round(dppDone/dppTotal*100) : 0 },
        { metric: 'Consistency', value: consistencyScore },
      ];

      setData({
        totalHours30, week1Hours, week2Hours,
        subjectHours, mistakesByType, mistakesByChapter,
        taskRate, doneTasks, totalTasks,
        subjectReadiness, totalRevisions, doneRevisions, overdueRevisions,
        mockTrend, predictiveScore, dayPattern, radarData,
        studiedDays, consistencyScore, dppDone, dppTotal
      });
      setLoading(false);
    };
    load();
  }, [user, profile]);

  if (loading) return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Insights Engine</h1></div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 'var(--spacing-md)' }}>
        {[1,2,3,4,5,6].map(i => <div key={i} className="skeleton" style={{ height: 100, borderRadius: 'var(--radius-lg)' }} />)}
      </div>
    </div>
  );

  const hoursTrend = data.week1Hours - data.week2Hours;

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Insights Engine</h1>
          <p className="page-subtitle">Your JEE preparation analytics — last 30 days</p>
        </div>
      </div>

      {/* Predictive score hero */}
      <div className="card" style={{ background: 'linear-gradient(135deg, rgba(108,99,255,0.15), rgba(167,139,250,0.08))', borderColor: 'rgba(108,99,255,0.25)', marginBottom: 'var(--spacing-xl)', textAlign: 'center', padding: 'var(--spacing-xl)' }}>
        <div style={{ fontSize: 'var(--font-size-sm)', fontWeight: 700, color: 'var(--color-text-secondary)', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Exam Preparedness Score</div>
        <div style={{ fontSize: 72, fontWeight: 900, color: 'var(--color-accent)', lineHeight: 1, marginBottom: 8 }}>{data.predictiveScore}</div>
        <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)' }}>
          {data.predictiveScore >= 75 ? '🚀 Excellent preparation! Keep it up.' : data.predictiveScore >= 50 ? '📈 Good progress. Focus on weak areas.' : '⚠️ Needs significant improvement. Study more consistently.'}
        </div>
        <div style={{ width: '100%', maxWidth: 400, margin: '16px auto 0' }}>
          <div className="progress-bar" style={{ height: 10 }}>
            <div className="progress-fill" style={{ width: `${data.predictiveScore}%`, background: data.predictiveScore >= 75 ? 'var(--color-success)' : data.predictiveScore >= 50 ? 'var(--color-warning)' : 'var(--color-danger)', transition: 'width 1s ease' }} />
          </div>
        </div>
      </div>

      {/* Key metrics */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 'var(--spacing-md)', marginBottom: 'var(--spacing-xl)' }}>
        <InsightCard title="Study Hours (30d)" value={`${data.totalHours30.toFixed(1)}h`} icon="📚" color="var(--color-accent)" trend={parseFloat((hoursTrend).toFixed(1))} />
        <InsightCard title="Days Studied" value={data.studiedDays} subtitle="out of 30" icon="📅" color="var(--color-info)" />
        <InsightCard title="Consistency" value={`${data.consistencyScore}%`} icon="🔥" color={data.consistencyScore >= 70 ? 'var(--color-success)' : 'var(--color-warning)'} />
        <InsightCard title="Task Completion" value={`${data.taskRate}%`} subtitle={`${data.doneTasks}/${data.totalTasks} tasks`} icon="✅" color="var(--color-success)" />
        <InsightCard title="Overdue Revisions" value={data.overdueRevisions} icon="📅" color={data.overdueRevisions > 0 ? 'var(--color-danger)' : 'var(--color-success)'} subtitle={`${data.doneRevisions} completed`} />
        <InsightCard title="DPP Progress" value={`${data.dppTotal > 0 ? Math.round(data.dppDone/data.dppTotal*100) : 0}%`} subtitle={`${data.dppDone}/${data.dppTotal} done`} icon="📋" color="var(--color-warning)" />
      </div>

      {/* Charts grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 'var(--spacing-lg)' }}>

        {/* Radar — overall performance */}
        <div className="card">
          <div className="section-title mb-md">Performance Radar</div>
          <div style={{ height: 220 }}>
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={data.radarData}>
                <PolarGrid stroke="var(--color-border)" />
                <PolarAngleAxis dataKey="metric" tick={{ fontSize: 10, fill: 'rgba(255,255,255,0.5)' }} />
                <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
                <Radar name="Performance" dataKey="value" stroke="#6C63FF" fill="#6C63FF" fillOpacity={0.25} strokeWidth={2} />
                <Tooltip contentStyle={{ background: 'var(--color-surface-2)', border: '1px solid var(--color-border)', borderRadius: 8, fontSize: 11 }} formatter={v => [`${v}%`]} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Subject hours bar */}
        <div className="card">
          <div className="section-title mb-md">Subject Study Hours</div>
          <div style={{ height: 220 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.subjectHours} margin={{ top: 5, right: 5, left: -20, bottom: 0 }} barSize={40}>
                <XAxis dataKey="subject" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: 'rgba(255,255,255,0.4)' }} tickFormatter={s => s.slice(0, 4)} />
                <YAxis axisLine={false} tickLine={false} tickFormatter={v => `${v.toFixed(0)}h`} tick={{ fontSize: 10, fill: 'rgba(255,255,255,0.4)' }} />
                <Tooltip formatter={v => [`${v.toFixed(1)}h`, 'Study Time']} contentStyle={{ background: 'var(--color-surface-2)', border: '1px solid var(--color-border)', borderRadius: 8, fontSize: 11 }} />
                <Bar dataKey="hours" radius={[6,6,0,0]}>
                  {data.subjectHours.map(d => <Cell key={d.subject} fill={d.color} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Syllabus readiness radar */}
        <div className="card">
          <div className="section-title mb-md">Syllabus Readiness</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-md)' }}>
            {data.subjectReadiness.map(s => (
              <div key={s.subject}>
                <div className="flex-between mb-sm">
                  <span style={{ fontWeight: 700, fontSize: 'var(--font-size-sm)', color: s.color }}>{s.subject}</span>
                  <span style={{ fontSize: 12, fontWeight: 800, color: s.color }}>{s.mock}%</span>
                </div>
                {[['Theory', s.theory], ['Practice', s.practice], ['Mock Ready', s.mock]].map(([lbl, val]) => (
                  <div key={lbl} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                    <span style={{ fontSize: 10, color: 'var(--color-text-tertiary)', width: 64, flexShrink: 0 }}>{lbl}</span>
                    <div style={{ flex: 1, height: 4, background: 'var(--color-surface-3)', borderRadius: 2, overflow: 'hidden' }}>
                      <div style={{ width: `${val}%`, height: '100%', background: s.color, borderRadius: 2 }} />
                    </div>
                    <span style={{ fontSize: 10, fontWeight: 700, color: s.color, width: 30, textAlign: 'right' }}>{val}%</span>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>

        {/* Day-of-week pattern */}
        <div className="card">
          <div className="section-title mb-md">Study Pattern by Day</div>
          <div style={{ height: 180 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.dayPattern} margin={{ top: 5, right: 5, left: -20, bottom: 0 }} barSize={28}>
                <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: 'rgba(255,255,255,0.4)' }} />
                <YAxis axisLine={false} tickLine={false} tickFormatter={v => `${(v/60).toFixed(0)}h`} tick={{ fontSize: 10, fill: 'rgba(255,255,255,0.4)' }} />
                <Tooltip formatter={v => [`${(v/60).toFixed(1)}h avg`]} contentStyle={{ background: 'var(--color-surface-2)', border: '1px solid var(--color-border)', borderRadius: 8, fontSize: 11 }} />
                <Bar dataKey="minutes" fill="#6C63FF" radius={[4,4,0,0]} opacity={0.85} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Weak chapters */}
        <div className="card">
          <div className="section-title mb-md">⚠️ Most Mistake-Prone Chapters</div>
          {data.mistakesByChapter.length === 0 ? (
            <div style={{ color: 'var(--color-text-tertiary)', fontSize: 'var(--font-size-sm)', textAlign: 'center', padding: 'var(--spacing-lg)' }}>No mistakes logged yet</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {data.mistakesByChapter.slice(0, 6).map((item, i) => (
                <div key={`${item.subject}|${item.chapter}`} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span style={{ fontWeight: 800, fontSize: 12, color: 'var(--color-text-tertiary)', width: 16 }}>#{i+1}</span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 'var(--font-size-xs)', fontWeight: 700 }} className="truncate">{item.chapter}</div>
                    <div style={{ fontSize: 10, color: SUBJECT_COLORS[item.subject] || 'var(--color-accent)' }}>{item.subject}</div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    <div style={{ width: Math.min(item.count * 12, 80), height: 4, background: 'var(--color-danger)', borderRadius: 2 }} />
                    <span className="badge badge-danger" style={{ fontSize: 9 }}>{item.count}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Mock test trend */}
        {data.mockTrend.length > 1 && (
          <div className="card">
            <div className="section-title mb-md">Mock Test Trend</div>
            <div style={{ height: 180 }}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data.mockTrend} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                  <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: 'rgba(255,255,255,0.4)' }} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: 'rgba(255,255,255,0.4)' }} />
                  <Tooltip contentStyle={{ background: 'var(--color-surface-2)', border: '1px solid var(--color-border)', borderRadius: 8, fontSize: 11 }} />
                  <Line type="monotone" dataKey="score" stroke="#6C63FF" strokeWidth={2.5} dot={{ fill: '#6C63FF', r: 4 }} name="Score" />
                  <Line type="monotone" dataKey="accuracy" stroke="#34D399" strokeWidth={1.5} dot={false} strokeDasharray="4 2" name="Accuracy %" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* Mistake type breakdown */}
        {Object.keys(data.mistakesByType).length > 0 && (
          <div className="card">
            <div className="section-title mb-md">Mistake Type Analysis</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {Object.entries(data.mistakesByType).sort((a,b) => b[1]-a[1]).map(([type, count]) => {
                const total = Object.values(data.mistakesByType).reduce((s,v) => s+v, 0);
                const pct = Math.round((count / total) * 100);
                const typeColors = { conceptual: '#6C63FF', calculation: '#F472B6', silly: '#FBBF24', formula: '#38BDF8', time_management: '#34D399', guessing: '#F87171', reading: '#A78BFA', other: '#9CA3AF' };
                return (
                  <div key={type} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: 10, fontWeight: 600, color: 'var(--color-text-secondary)', width: 96, flexShrink: 0, textTransform: 'capitalize' }}>{type.replace(/_/g,' ')}</span>
                    <div style={{ flex: 1, height: 6, background: 'var(--color-surface-3)', borderRadius: 3, overflow: 'hidden' }}>
                      <div style={{ width: `${pct}%`, height: '100%', background: typeColors[type] || 'var(--color-accent)', borderRadius: 3 }} />
                    </div>
                    <span style={{ fontSize: 10, fontWeight: 800, color: typeColors[type] || 'var(--color-accent)', width: 28, textAlign: 'right' }}>{count}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
