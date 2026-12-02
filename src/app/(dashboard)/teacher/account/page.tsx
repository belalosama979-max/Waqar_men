'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { KeyRound, LogOut, Eye, EyeOff, Users } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { teachersRepository } from '@/lib/db';
import { useLogout } from '@/components/shared/useLogout';
import type { Teacher } from '@/types';

export default function TeacherAccountPage() {
  const { user } = useAuthStore();
  const logout = useLogout();
  const [me, setMe] = useState<Teacher | null>(null);
  const [partners, setPartners] = useState<string[]>([]);
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [show, setShow] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    Promise.all([teachersRepository.getById(user.id), teachersRepository.getAll()]).then(([t, all]) => {
      setMe(t ?? null);
      if (!t) return;
      const section = t.sectionOwnerId ?? t.id;
      setPartners(all.filter((x) => x.id !== t.id && (x.id === section || x.sectionOwnerId === section)).map((x) => x.name));
    });
  }, [user]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || saving) return;
    const fresh = await teachersRepository.getById(user.id);
    if (!fresh || fresh.password !== current) return toast.error('كلمة المرور الحالية غير صحيحة');
    if (next.trim().length < 4) return toast.error('كلمة المرور الجديدة يجب أن تكون 4 أحرف على الأقل');
    if (next !== confirm) return toast.error('كلمتا المرور الجديدتان غير متطابقتين');
    if (next === current) return toast.error('اختر كلمة مرور مختلفة عن الحالية');
    setSaving(true);
    try {
      await teachersRepository.update(user.id, { password: next });
      toast.success('تم تغيير كلمة المرور ✅');
      setCurrent('');
      setNext('');
      setConfirm('');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'تعذّر تغيير كلمة المرور');
    } finally {
      setSaving(false);
    }
  };

  const field = (label: string, value: string, set: (v: string) => void, auto: string) => (
    <div>
      <label className="text-sm text-emerald-300/70 mb-1.5 block">{label}</label>
      <input
        type={show ? 'text' : 'password'}
        value={value}
        onChange={(e) => set(e.target.value)}
        className="input-glass"
        autoComplete={auto}
        required
      />
    </div>
  );

  return (
    <div className="space-y-4 max-w-md mx-auto">
      {/* Profile */}
      <div className="glass-card-gold p-5 flex items-center gap-4">
        <div
          className="w-14 h-14 rounded-2xl flex items-center justify-center text-2xl font-black text-gold-200 flex-shrink-0"
          style={{ background: 'linear-gradient(145deg, rgba(217,180,90,0.32), rgba(150,100,20,0.12))', border: '1px solid rgba(217,180,90,0.4)' }}
        >
          {user?.name?.charAt(0)}
        </div>
        <div className="min-w-0">
          <p className="text-lg font-extrabold text-emerald-50 truncate">{user?.name}</p>
          <p className="text-sm text-gold-300/80">معلم • {me?.course ?? '…'}</p>
          {partners.length > 0 && (
            <p className="text-xs text-emerald-300/60 mt-1 flex items-center gap-1">
              <Users className="w-3.5 h-3.5" /> شعبة مشتركة مع {partners.join('، ')}
            </p>
          )}
        </div>
      </div>

      {/* Change password */}
      <form onSubmit={save} className="glass-card p-5 space-y-3.5">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-emerald-100 flex items-center gap-2">
            <KeyRound className="w-5 h-5 text-emerald-400" /> تغيير كلمة المرور
          </h3>
          <button type="button" onClick={() => setShow(!show)} className="w-10 h-10 flex items-center justify-center text-emerald-400/70" aria-label={show ? 'إخفاء' : 'إظهار'}>
            {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </div>
        {field('كلمة المرور الحالية', current, setCurrent, 'current-password')}
        {field('كلمة المرور الجديدة', next, setNext, 'new-password')}
        {field('تأكيد كلمة المرور الجديدة', confirm, setConfirm, 'new-password')}
        <button type="submit" disabled={saving} className="btn-emerald w-full justify-center">
          {saving ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : 'حفظ كلمة المرور'}
        </button>
      </form>

      <button onClick={logout} className="w-full min-h-[52px] rounded-2xl flex items-center justify-center gap-2 font-bold text-red-300" style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)' }}>
        <LogOut className="w-5 h-5" /> تسجيل الخروج
      </button>
    </div>
  );
}
