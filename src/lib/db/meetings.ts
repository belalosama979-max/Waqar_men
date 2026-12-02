import { supabase } from '@/lib/supabase';
import type { AttendanceMark, SessionLog } from '@/types';

/** Weeks start on Sunday. Returns YYYY-MM-DD in local time. */
export function weekStartOf(date: Date = new Date()): string {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  d.setDate(d.getDate() - d.getDay());
  return toISODate(d);
}

export function shiftWeek(weekStart: string, weeks: number): string {
  const [y, m, d] = weekStart.split('-').map(Number);
  const dt = new Date(y, m - 1, d + weeks * 7);
  return toISODate(dt);
}

export function toISODate(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** e.g. «٣٠ نوفمبر – ٦ ديسمبر» */
export function weekLabel(weekStart: string): string {
  const [y, m, d] = weekStart.split('-').map(Number);
  const from = new Date(y, m - 1, d);
  const to = new Date(y, m - 1, d + 6);
  const f = (x: Date) => x.toLocaleDateString('ar', { day: 'numeric', month: 'long' });
  return `${f(from)} – ${f(to)}`;
}

function mapLog(row: Record<string, unknown>): SessionLog {
  return {
    id: row.id as number,
    teacherId: row.teacher_id as number,
    teacherName: (row.teacher_name as string) ?? undefined,
    weekStart: row.week_start as string,
    meeting: row.meeting as 1 | 2,
    surah: (row.surah as number) ?? null,
    surahName: (row.surah_name as string) ?? null,
    fromAyah: (row.from_ayah as number) ?? null,
    toAyah: (row.to_ayah as number) ?? null,
    source: (row.source as string) ?? null,
    usedMethods: Boolean(row.used_methods),
    methods: (row.methods as string) ?? null,
    updatedAt: row.updated_at ? new Date(row.updated_at as string) : undefined,
  };
}

export const attendanceRepository = {
  /** Marks of the given students for one week. */
  async getWeek(studentIds: number[], weekStart: string): Promise<AttendanceMark[]> {
    if (studentIds.length === 0) return [];
    const { data, error } = await supabase
      .from('attendance')
      .select('student_id, meeting, present')
      .eq('week_start', weekStart)
      .in('student_id', studentIds);
    if (error) throw new Error(error.message || 'تعذّر تحميل الحضور');
    return (data || []).map((r) => ({ studentId: r.student_id as number, meeting: r.meeting as 1 | 2, present: Boolean(r.present) }));
  },

  async set(studentId: number, teacherId: number | null, weekStart: string, meeting: 1 | 2, present: boolean): Promise<void> {
    const { error } = await supabase.from('attendance').upsert(
      { student_id: studentId, teacher_id: teacherId, week_start: weekStart, meeting, present, updated_at: new Date().toISOString() },
      { onConflict: 'student_id,week_start,meeting' }
    );
    if (error) throw new Error(error.message || 'تعذّر حفظ الحضور');
  },
};

export const sessionLogsRepository = {
  /** Logs written by any of the given teachers in one week. */
  async getWeek(teacherIds: number[], weekStart: string): Promise<SessionLog[]> {
    if (teacherIds.length === 0) return [];
    const { data, error } = await supabase
      .from('session_logs')
      .select('*')
      .eq('week_start', weekStart)
      .in('teacher_id', teacherIds);
    if (error) throw new Error(error.message || 'تعذّر تحميل سجل اللقاءات');
    return (data || []).map(mapLog);
  },

  async save(log: SessionLog): Promise<void> {
    const { error } = await supabase.from('session_logs').upsert(
      {
        teacher_id: log.teacherId,
        teacher_name: log.teacherName ?? null,
        week_start: log.weekStart,
        meeting: log.meeting,
        surah: log.surah ?? null,
        surah_name: log.surahName ?? null,
        from_ayah: log.fromAyah ?? null,
        to_ayah: log.toAyah ?? null,
        source: log.source?.trim() || null,
        used_methods: log.usedMethods,
        methods: log.usedMethods ? log.methods?.trim() || null : null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'teacher_id,week_start,meeting' }
    );
    if (error) throw new Error(error.message || 'تعذّر حفظ سجل اللقاء');
  },
};
