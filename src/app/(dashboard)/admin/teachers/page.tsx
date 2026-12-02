'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import { Plus, Pencil, Trash2, Key, Users, X, Check, Eye, EyeOff } from 'lucide-react';
import { teachersRepository, studentsRepository } from '@/lib/db';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { generateTeacherPassword } from '@/lib/utils';
import { TableSkeleton } from '@/components/shared/Skeleton';
import type { Teacher, CourseType } from '@/types';

interface TeacherFormState {
  name: string;
  username: string;
  course: CourseType;
  /** '' = own section; otherwise the id of the teacher whose section they share */
  sectionOwnerId: string;
}

function courseBadge(course?: string) {
  if (course === 'سورة إبراهيم') return 'bg-amber-500/15 text-amber-300 border-amber-500/25';
  if (course === 'سورة الفرقان') return 'bg-violet-500/15 text-violet-300 border-violet-500/25';
  return 'bg-sky-500/15 text-sky-300 border-sky-500/25';
}

export default function AdminTeachersPage() {
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [studentCounts, setStudentCounts] = useState<Record<number, number>>({});
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editingTeacher, setEditingTeacher] = useState<Teacher | null>(null);
  const [form, setForm] = useState<TeacherFormState>({ name: '', username: '', course: 'المساق الحر', sectionOwnerId: '' });
  const [deleteTarget, setDeleteTarget] = useState<Teacher | null>(null);
  const [saving, setSaving] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const partnerOf = (t: Teacher) => teachers.find((x) => x.id === t.sectionOwnerId)?.name;

  const load = useCallback(async () => {
    const list = await teachersRepository.getAll();
    // all counts in parallel (was one request after another)
    const countList = await Promise.all(list.map((t) => studentsRepository.count(t.sectionOwnerId ?? t.id!)));
    const counts: Record<number, number> = {};
    list.forEach((t, i) => { counts[t.id!] = countList[i]; });
    setTeachers(list);
    setStudentCounts(counts);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const openAdd = () => {
    setEditingTeacher(null);
    setForm({ name: '', username: '', course: 'المساق الحر', sectionOwnerId: '' });
    setFormOpen(true);
  };

  const openEdit = (teacher: Teacher) => {
    setEditingTeacher(teacher);
    setForm({ name: teacher.name, username: teacher.username, course: teacher.course || 'المساق الحر', sectionOwnerId: teacher.sectionOwnerId ? String(teacher.sectionOwnerId) : '' });
    setFormOpen(true);
  };

  const handleSave = async () => {
    if (saving) return;
    if (!form.name.trim()) {
      toast.error('يرجى إدخال اسم المعلم');
      return;
    }
    setSaving(true);
    try {
      if (editingTeacher) {
        await teachersRepository.update(editingTeacher.id!, {
          name: form.name,
          username: form.username || form.name.split(' ')[0],
          course: form.course,
          sectionOwnerId: form.sectionOwnerId ? Number(form.sectionOwnerId) : null,
        });
        toast.success('تم تعديل المعلم بنجاح');
      } else {
        const username = form.username || form.name.split(' ')[0];
        const password = generateTeacherPassword(form.name);
        await teachersRepository.add({
          name: form.name,
          username,
          password,
          course: form.course,
          sectionOwnerId: form.sectionOwnerId ? Number(form.sectionOwnerId) : null,
          createdAt: new Date(),
          updatedAt: new Date(),
        });
        toast.success(`تم إضافة المعلم بنجاح! كلمة المرور: ${password}`);
      }
      setFormOpen(false);
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'حدث خطأ غير متوقع');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await teachersRepository.delete(deleteTarget.id!);
      toast.success('تم حذف المعلم');
      setDeleteTarget(null);
      load();
    } catch {
      toast.error('حدث خطأ أثناء الحذف');
    }
  };

  const [resetTarget, setResetTarget] = useState<Teacher | null>(null);

  const handleResetPassword = async (teacher: Teacher) => {
    setResetTarget(null);
    const newPassword = generateTeacherPassword(teacher.name);
    try {
      await teachersRepository.update(teacher.id!, { password: newPassword });
      toast.success(`تم إعادة تعيين كلمة المرور: ${newPassword}`, { duration: 10000 });
    } catch {
      toast.error('تعذّر إعادة تعيين كلمة المرور');
    }
  };


  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl" style={{ background: 'rgba(16,185,129,0.15)', border: '1px solid rgba(16,185,129,0.2)' }}>
            <Users className="w-5 h-5 text-emerald-400" />
          </div>
          <div>
            <h2 className="hidden md:block text-lg font-bold text-emerald-100">إدارة المعلمين</h2>
            <p className="text-xs text-emerald-500/50">{teachers.length} معلم</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowPw(!showPw)}
            className="h-11 px-3 rounded-xl flex items-center gap-1.5 text-sm font-semibold text-emerald-200"
            style={{ background: 'rgba(16,185,129,0.08)', border: '1px solid var(--line-strong)' }}
            aria-pressed={showPw}
            aria-label={showPw ? 'إخفاء كلمات المرور' : 'إظهار كلمات المرور'}
          >
            {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            <span className="hidden sm:inline">{showPw ? 'إخفاء' : 'كلمات المرور'}</span>
          </button>
          <button className="btn-emerald" onClick={openAdd}>
            <Plus className="w-4 h-4" />
            إضافة معلم
          </button>
        </div>
      </div>

      {/* Teacher Table */}
      <div className="glass-card overflow-hidden">
        {loading ? (
          <div className="p-4"><TableSkeleton rows={5} /></div>
        ) : teachers.length === 0 ? (
          <div className="p-16 text-center">
            <p className="text-5xl mb-4">👨‍🏫</p>
            <p className="text-emerald-400/50">لا يوجد معلمون بعد</p>
          </div>
        ) : (
          <>
            {/* Mobile view: cards */}
            <div className="md:hidden divide-y divide-emerald-500/5">
              {teachers.map((teacher, idx) => (
                <motion.div
                  key={teacher.id}
                  className="p-3"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: idx * 0.03 }}
                >
                  <div className="flex items-center gap-3 mb-2">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm flex-shrink-0"
                      style={{ background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.15)' }}>
                      {teacher.name.charAt(0)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-emerald-100 truncate text-sm">{teacher.name}</p>
                      <p className="text-xs text-emerald-400/50">{teacher.username}</p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => openEdit(teacher)}
                        aria-label={`تعديل ${teacher.name}`}
                        className="w-9 h-9 rounded-xl flex items-center justify-center text-emerald-300/70 active:scale-90 transition-transform"
                        style={{ background: 'rgba(16,185,129,0.08)', border: '1px solid var(--line)' }}
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setResetTarget(teacher)}
                        aria-label={`إعادة تعيين كلمة مرور ${teacher.name}`}
                        className="w-9 h-9 rounded-xl flex items-center justify-center text-gold-300/80 active:scale-90 transition-transform"
                        style={{ background: 'rgba(217,180,90,0.08)', border: '1px solid rgba(217,180,90,0.16)' }}
                      >
                        <Key className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setDeleteTarget(teacher)}
                        aria-label={`حذف ${teacher.name}`}
                        className="w-9 h-9 rounded-xl flex items-center justify-center text-red-300/70 active:scale-90 transition-transform"
                        style={{ background: 'rgba(239,68,68,0.07)', border: '1px solid rgba(239,68,68,0.14)' }}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 pr-13">
                    <span className={`badge ${courseBadge(teacher.course)}`}>
                      {teacher.course || 'المساق الحر'}
                    </span>
                    <span className="badge bg-emerald-500/15 text-emerald-400 border-emerald-500/25">
                      {studentCounts[teacher.id!] || 0} طالب
                    </span>
                    {partnerOf(teacher) && (
                      <span className="badge bg-violet-500/15 text-violet-300 border-violet-500/25">مشارك مع {partnerOf(teacher)}</span>
                    )}
                  </div>
                  <p className="text-xs text-emerald-300/60 mt-2 pr-13">
                    كلمة المرور: <span className="font-mono text-emerald-100" dir="ltr">{showPw ? teacher.password : '••••••'}</span>
                  </p>
                </motion.div>
              ))}
            </div>

            {/* Desktop view: full table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr style={{ borderBottom: '1px solid rgba(16,185,129,0.1)' }}>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-emerald-400/60">#</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-emerald-400/60">الاسم</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-emerald-400/60">المساق</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-emerald-400/60">اسم المستخدم</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-emerald-400/60">كلمة المرور</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-emerald-400/60">الطلاب</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-emerald-400/60">الإجراءات</th>
                  </tr>
                </thead>
                <tbody>
                  {teachers.map((teacher, idx) => (
                    <motion.tr
                      key={teacher.id}
                      className="table-row-hover"
                      style={{ borderBottom: '1px solid rgba(16,185,129,0.05)' }}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: idx * 0.03 }}
                    >
                      <td className="px-4 py-3 text-sm text-emerald-500/50">{idx + 1}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-lg flex items-center justify-center font-bold text-sm flex-shrink-0"
                            style={{ background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.15)' }}>
                            {teacher.name.charAt(0)}
                          </div>
                          <span className="font-medium text-emerald-100">{teacher.name}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`badge ${courseBadge(teacher.course)}`}>
                          {teacher.course || 'المساق الحر'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-emerald-300/60">
                        {teacher.username}
                        {partnerOf(teacher) && <span className="block text-[11px] text-violet-300/80">مشارك مع {partnerOf(teacher)}</span>}
                      </td>
                      <td className="px-4 py-3 text-sm font-mono text-emerald-100" dir="ltr">{showPw ? teacher.password : '••••••'}</td>
                      <td className="px-4 py-3">
                        <span className="badge bg-emerald-500/15 text-emerald-400 border-emerald-500/25">
                          {studentCounts[teacher.id!] || 0} طالب
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => openEdit(teacher)}
                            className="p-1.5 rounded-lg text-emerald-400/50 hover:text-emerald-400 hover:bg-emerald-500/10 transition-all"
                            title="تعديل"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setResetTarget(teacher)}
                            className="p-1.5 rounded-lg text-gold-400/50 hover:text-gold-400 hover:bg-gold-500/10 transition-all"
                            title="إعادة تعيين كلمة المرور"
                          >
                            <Key className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setDeleteTarget(teacher)}
                            className="p-1.5 rounded-lg text-red-400/50 hover:text-red-400 hover:bg-red-500/10 transition-all"
                            title="حذف"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* Add/Edit Form Dialog */}
      <AnimatePresence>
        {formOpen && (
          <>
            <motion.div className="fixed inset-0 bg-black/60 z-50" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setFormOpen(false)} />
            <motion.div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 pointer-events-none" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <motion.div
                className="sheet sheet-handle pointer-events-auto w-full sm:max-w-md glass-card p-6"
                initial={{ y: 60, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: 60, opacity: 0 }}
                transition={{ type: 'spring', damping: 25, stiffness: 300 }}
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between mb-5">
                  <h3 className="text-lg font-bold text-emerald-100">
                    {editingTeacher ? 'تعديل المعلم' : 'إضافة معلم جديد'}
                  </h3>
                  <button onClick={() => setFormOpen(false)} className="text-emerald-400/40 hover:text-emerald-400 transition-colors">
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <div className="space-y-4">
                  <div>
                    <label className="text-sm text-emerald-300/70 mb-1.5 block">الاسم الكامل</label>
                    <input
                      type="text"
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      className="input-glass"
                      placeholder="مثال: محمد أحمد"
                    />
                  </div>
                  <div>
                    <label className="text-sm text-emerald-300/70 mb-1.5 block">اسم المستخدم (اختياري)</label>
                    <input
                      type="text"
                      value={form.username}
                      onChange={(e) => setForm({ ...form, username: e.target.value })}
                      className="input-glass"
                      placeholder="إذا تركته فارغاً سيتم استخدام الاسم الأول"
                    />
                  </div>
                  <div>
                    <label className="text-sm text-emerald-300/70 mb-1.5 block">مساق المعلم</label>
                    <select
                      value={form.course}
                      onChange={(e) => setForm({ ...form, course: e.target.value as CourseType })}
                      className="select-glass w-full"
                    >
                      {['المساق الحر', 'سورة إبراهيم', 'سورة الفرقان'].map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-sm text-emerald-300/70 mb-1.5 block">مشارك في شعبة معلم آخر؟</label>
                    <select
                      value={form.sectionOwnerId}
                      onChange={(e) => setForm({ ...form, sectionOwnerId: e.target.value })}
                      className="select-glass w-full"
                    >
                      <option value="">لا، له شعبته الخاصة</option>
                      {teachers
                        .filter((t) => !t.sectionOwnerId && t.id !== editingTeacher?.id)
                        .map((t) => <option key={t.id} value={String(t.id)}>نعم، مع {t.name}</option>)}
                    </select>
                    <p className="text-[11px] text-emerald-400/45 mt-1">المعلمان المشاركان يريان نفس الطلاب وتسميعاتهم وحضورهم.</p>
                  </div>
                  {!editingTeacher && (
                    <div className="p-3 rounded-xl" style={{ background: 'rgba(251,191,36,0.08)', border: '1px solid rgba(251,191,36,0.15)' }}>
                      <p className="text-xs text-gold-400/70">
                        💡 كلمة المرور التلقائية: الاسم الأول + 123
                        {form.name && <span className="font-bold"> ({form.name.split(' ')[0]}123)</span>}
                      </p>
                    </div>
                  )}
                  <div className="flex gap-3 pt-2">
                    <button onClick={() => setFormOpen(false)} className="flex-1 py-2.5 rounded-xl text-sm text-emerald-300/70 hover:text-emerald-300 transition-colors" style={{ background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.15)' }}>
                      إلغاء
                    </button>
                    <motion.button
                      className="flex-1 btn-emerald justify-center py-2.5"
                      onClick={handleSave}
                      disabled={saving}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                    >
                      {saving ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <><Check className="w-4 h-4" /> حفظ</>}
                    </motion.button>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <ConfirmDialog
        open={!!resetTarget}
        variant="warning"
        title="إعادة تعيين كلمة المرور"
        message={`ستتغير كلمة مرور "${resetTarget?.name}" إلى الاسم الأول + 123. متابعة؟`}
        confirmText="إعادة التعيين"
        onConfirm={() => resetTarget && handleResetPassword(resetTarget)}
        onCancel={() => setResetTarget(null)}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        title="حذف المعلم"
        message={`هل أنت متأكد من حذف المعلم "${deleteTarget?.name}"؟ سيتم فصل جميع طلابه.`}
        confirmText="حذف"
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
