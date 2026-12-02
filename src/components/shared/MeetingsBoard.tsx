'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { Check, ChevronLeft, ChevronRight, ClipboardList, Users, BookMarked, Save, Lightbulb } from 'lucide-react';
import {
  attendanceRepository,
  sessionLogsRepository,
  studentsRepository,
  teachersRepository,
  weekStartOf,
  shiftWeek,
  weekLabel,
} from '@/lib/db';
import { QURAN_SURAHS } from '@/lib/constants';
import type { AttendanceMark, SessionLog, Student, Teacher } from '@/types';

interface Props {
  /** The section (owner teacher id) whose students are shown. */
  sectionId: number;
  /** The signed-in teacher writing the log; omit for the admin view. */
  me?: { id: number; name: string };
}

type Meeting = 1 | 2;

const emptyLog = (teacherId: number, teacherName: string, weekStart: string, meeting: Meeting): SessionLog => ({
  teacherId,
  teacherName,
  weekStart,
  meeting,
  surah: null,
  surahName: null,
  fromAyah: null,
  toAyah: null,
  source: '',
  usedMethods: false,
  methods: '',
});

export function MeetingsBoard({ sectionId, me }: Props) {
  const [week, setWeek] = useState(weekStartOf());
  const [meeting, setMeeting] = useState<Meeting>(1);
  const [students, setStudents] = useState<Student[]>([]);
  const [sectionTeachers, setSectionTeachers] = useState<Teacher[]>([]);
  const [marks, setMarks] = useState<AttendanceMark[]>([]);
  const [logs, setLogs] = useState<SessionLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState<SessionLog | null>(null);
  const [saving, setSaving] = useState(false);

  const thisWeek = weekStartOf();

  // students + every teacher of this section (owner and co-teachers)
  useEffect(() => {
    let alive = true;
    Promise.all([studentsRepository.getByTeacherId(sectionId), teachersRepository.getAll()]).then(([s, all]) => {
      if (!alive) return;
      setStudents([...s].sort((a, b) => a.name.localeCompare(b.name, 'ar')));
      setSectionTeachers(all.filter((t) => t.id === sectionId || t.sectionOwnerId === sectionId));
    });
    return () => {
      alive = false;
    };
  }, [sectionId]);

  const loadWeek = useCallback(async () => {
    setLoading(true);
    try {
      const ids = students.map((s) => s.id!);
      const tIds = sectionTeachers.map((t) => t.id!);
      const [m, l] = await Promise.all([attendanceRepository.getWeek(ids, week), sessionLogsRepository.getWeek(tIds, week)]);
      setMarks(m);
      setLogs(l);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'تعذّر التحميل');
    } finally {
      setLoading(false);
    }
  }, [students, sectionTeachers, week]);

  useEffect(() => {
    if (sectionTeachers.length) loadWeek();
  }, [loadWeek, sectionTeachers.length]);

  // the signed-in teacher's own log for this week/meeting goes into the form
  useEffect(() => {
    if (!me) return;
    const mine = logs.find((l) => l.teacherId === me.id && l.meeting === meeting);
    setForm(mine ? { ...mine, source: mine.source ?? '', methods: mine.methods ?? '' } : emptyLog(me.id, me.name, week, meeting));
  }, [logs, me, meeting, week]);

  const present = (studentId: number) => marks.find((m) => m.studentId === studentId && m.meeting === meeting)?.present ?? false;
  const presentCount = students.filter((s) => present(s.id!)).length;

  const toggle = async (s: Student) => {
    const next = !present(s.id!);
    const prev = marks;
    setMarks([...marks.filter((m) => !(m.studentId === s.id && m.meeting === meeting)), { studentId: s.id!, meeting, present: next }]);
    try {
      await attendanceRepository.set(s.id!, me?.id ?? sectionId, week, meeting, next);
    } catch (e) {
      setMarks(prev);
      toast.error(e instanceof Error ? e.message : 'تعذّر حفظ الحضور');
    }
  };

  const markAll = async (value: boolean) => {
    const prev = marks;
    setMarks([...marks.filter((m) => m.meeting !== meeting), ...students.map((s) => ({ studentId: s.id!, meeting, present: value }))]);
    try {
      await Promise.all(students.map((s) => attendanceRepository.set(s.id!, me?.id ?? sectionId, week, meeting, value)));
    } catch (e) {
      setMarks(prev);
      toast.error(e instanceof Error ? e.message : 'تعذّر حفظ الحضور');
    }
  };

  const saveLog = async () => {
    if (!form || saving) return;
    if (!form.surah) return toast.error('اختر السورة');
    if (!form.fromAyah || !form.toAyah || form.toAyah < form.fromAyah) return toast.error('حدد الآيات: من آية … إلى آية');
    if (form.usedMethods && !form.methods?.trim()) return toast.error('اكتب الأساليب التي استخدمتها');
    setSaving(true);
    try {
      await sessionLogsRepository.save({ ...form, weekStart: week, meeting });
      toast.success('تم حفظ سجل اللقاء ✅');
      await loadWeek();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'تعذّر الحفظ');
    } finally {
      setSaving(false);
    }
  };

  const otherLogs = useMemo(() => logs.filter((l) => l.meeting === meeting && l.teacherId !== me?.id), [logs, meeting, me]);

  return (
    <div className="space-y-4 max-w-3xl mx-auto">
      {/* Week switcher */}
      <div className="glass-card p-2 flex items-center gap-2">
        <button
          onClick={() => setWeek(shiftWeek(week, -1))}
          className="w-11 h-11 rounded-xl flex items-center justify-center text-emerald-300 active:scale-95 transition-transform"
          style={{ background: 'rgba(16,185,129,0.08)' }}
          aria-label="الأسبوع السابق"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
        <div className="flex-1 text-center">
          <p className="text-[11px] text-emerald-400/55">{week === thisWeek ? 'هذا الأسبوع' : 'الأسبوع'}</p>
          <p className="font-extrabold text-emerald-50">{weekLabel(week)}</p>
        </div>
        <button
          onClick={() => setWeek(shiftWeek(week, 1))}
          disabled={week >= thisWeek}
          className="w-11 h-11 rounded-xl flex items-center justify-center text-emerald-300 active:scale-95 transition-transform disabled:opacity-30"
          style={{ background: 'rgba(16,185,129,0.08)' }}
          aria-label="الأسبوع التالي"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
      </div>

      {/* Meeting tabs */}
      <div className="grid grid-cols-2 p-1 rounded-2xl" style={{ background: 'rgba(16,185,129,0.06)', border: '1px solid var(--line)' }}>
        {([1, 2] as Meeting[]).map((m) => (
          <button
            key={m}
            onClick={() => setMeeting(m)}
            className="relative py-2.5 rounded-xl text-sm font-bold transition-colors"
            style={{ color: meeting === m ? '#ecfdf5' : 'rgba(167,243,208,0.5)' }}
            aria-pressed={meeting === m}
          >
            {meeting === m && (
              <motion.span
                layoutId="meeting-tab"
                className="absolute inset-0 rounded-xl -z-0"
                style={{ background: 'linear-gradient(160deg,#10a877,#046c4e)' }}
                transition={{ type: 'spring', stiffness: 500, damping: 36 }}
              />
            )}
            <span className="relative">{m === 1 ? 'اللقاء الأول' : 'اللقاء الثاني'}</span>
          </button>
        ))}
      </div>

      {/* Attendance */}
      <div className="glass-card overflow-hidden">
        <div className="p-4 flex items-center gap-3 border-b border-emerald-500/10">
          <Users className="w-5 h-5 text-emerald-400" />
          <div className="flex-1">
            <h3 className="font-bold text-emerald-100">الحضور</h3>
            <p className="text-xs text-emerald-400/55">
              {loading ? '…' : `${presentCount} من ${students.length} حاضر`}
            </p>
          </div>
          <button onClick={() => markAll(presentCount !== students.length)} disabled={loading || !students.length} className="text-xs font-bold px-3 py-2 rounded-xl text-emerald-200 disabled:opacity-40" style={{ background: 'rgba(16,185,129,0.1)', border: '1px solid var(--line)' }}>
            {presentCount === students.length && students.length ? 'إلغاء الكل' : 'تحديد الكل'}
          </button>
        </div>
        {students.length === 0 ? (
          <p className="p-8 text-center text-emerald-400/50 text-sm">لا يوجد طلاب في هذه الشعبة</p>
        ) : (
          <ul className="divide-y divide-emerald-500/5">
            {students.map((s) => {
              const on = present(s.id!);
              return (
                <li key={s.id}>
                  <button
                    onClick={() => toggle(s)}
                    disabled={loading}
                    role="checkbox"
                    aria-checked={on}
                    className="w-full flex items-center gap-3 px-4 py-3.5 text-right active:bg-emerald-500/5 transition-colors disabled:opacity-60"
                  >
                    <span
                      className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 transition-colors"
                      style={on ? { background: 'linear-gradient(160deg,#19c08a,#047857)', border: '1px solid rgba(110,231,183,0.5)' } : { border: '1.5px solid rgba(110,231,183,0.3)' }}
                    >
                      {on && <Check className="w-4 h-4 text-white" strokeWidth={3} />}
                    </span>
                    <span className={`flex-1 font-semibold ${on ? 'text-emerald-50' : 'text-emerald-200/70'}`}>{s.name}</span>
                    <span className={`text-xs font-bold ${on ? 'text-emerald-300' : 'text-red-300/60'}`}>{on ? 'حاضر' : 'غائب'}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Session log: what was given in this meeting */}
      {me && form && (
        <div className="glass-card p-4 space-y-3.5">
          <div className="flex items-center gap-2">
            <BookMarked className="w-5 h-5 text-gold-400" />
            <h3 className="font-bold text-emerald-100">ماذا أعطيت في هذا اللقاء</h3>
          </div>

          <div>
            <label className="text-xs text-emerald-300/60 mb-1.5 block">التفسير: السورة</label>
            <select
              value={form.surah ?? ''}
              onChange={(e) => {
                const idx = Number(e.target.value) || null;
                setForm({ ...form, surah: idx, surahName: QURAN_SURAHS.find((x) => x.index === idx)?.arabicName ?? null });
              }}
              className="select-glass"
            >
              <option value="">— اختر السورة —</option>
              {QURAN_SURAHS.map((x) => (
                <option key={x.index} value={x.index}>
                  {x.index}. {x.arabicName}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-emerald-300/60 mb-1.5 block">من آية</label>
              <input type="number" inputMode="numeric" min={1} value={form.fromAyah ?? ''} onChange={(e) => setForm({ ...form, fromAyah: e.target.value ? Math.max(1, Number(e.target.value)) : null })} className="input-glass text-center" placeholder="1" />
            </div>
            <div>
              <label className="text-xs text-emerald-300/60 mb-1.5 block">إلى آية</label>
              <input type="number" inputMode="numeric" min={1} value={form.toAyah ?? ''} onChange={(e) => setForm({ ...form, toAyah: e.target.value ? Math.max(1, Number(e.target.value)) : null })} className="input-glass text-center" placeholder="10" />
            </div>
          </div>
          <div>
            <label className="text-xs text-emerald-300/60 mb-1.5 block">المصدر</label>
            <textarea value={form.source ?? ''} onChange={(e) => setForm({ ...form, source: e.target.value })} rows={2} className="input-glass resize-none" placeholder="مثال: تفسير السعدي" />
          </div>

          <button
            type="button"
            onClick={() => setForm({ ...form, usedMethods: !form.usedMethods })}
            role="switch"
            aria-checked={form.usedMethods}
            className="w-full flex items-center justify-between p-3 rounded-2xl"
            style={{ background: 'rgba(16,185,129,0.06)', border: '1px solid var(--line)' }}
          >
            <span className="flex items-center gap-2 text-sm font-semibold text-emerald-100">
              <Lightbulb className="w-4 h-4 text-gold-400" />
              استخدمت أساليب في الشرح؟
            </span>
            <span className={`w-12 h-7 rounded-full p-0.5 transition-colors ${form.usedMethods ? 'bg-emerald-500' : 'bg-emerald-900/60'}`}>
              <span className={`block w-6 h-6 rounded-full bg-white transition-transform ${form.usedMethods ? '-translate-x-5' : 'translate-x-0'}`} />
            </span>
          </button>
          {form.usedMethods && (
            <div>
              <label className="text-xs text-emerald-300/60 mb-1.5 block">ما هي الأساليب؟</label>
              <textarea value={form.methods ?? ''} onChange={(e) => setForm({ ...form, methods: e.target.value })} rows={2} className="input-glass resize-none" placeholder="مثال: قصة، سؤال وجواب، مسابقة…" />
            </div>
          )}

          <button onClick={saveLog} disabled={saving || loading} className="btn-emerald w-full justify-center">
            {saving ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <><Save className="w-4 h-4" /> حفظ سجل اللقاء</>}
          </button>
          {form.updatedAt && <p className="text-[11px] text-emerald-400/45 text-center">آخر حفظ: {form.updatedAt.toLocaleString('ar')}</p>}
        </div>
      )}

      {/* Logs by other teachers of the section (co-teacher), or all of them for the admin */}
      {(me ? otherLogs : logs.filter((l) => l.meeting === meeting)).map((l) => (
        <div key={l.id} className="glass-card-gold p-4 space-y-1.5">
          <div className="flex items-center gap-2 mb-1">
            <ClipboardList className="w-4 h-4 text-gold-400" />
            <p className="font-bold text-gold-200">{l.teacherName}</p>
          </div>
          <p className="text-sm text-emerald-100">
            التفسير: {l.surahName} — من آية {l.fromAyah} إلى آية {l.toAyah}
          </p>
          {l.source && <p className="text-sm text-emerald-200/70">المصدر: {l.source}</p>}
          <p className="text-sm text-emerald-200/70">الأساليب: {l.usedMethods ? l.methods : 'لم تُستخدم'}</p>
        </div>
      ))}
      {!me && !loading && logs.filter((l) => l.meeting === meeting).length === 0 && (
        <p className="text-center text-sm text-emerald-400/45 py-2">لم يُسجَّل ما أُعطي في هذا اللقاء بعد</p>
      )}
    </div>
  );
}
