'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { Save, Star, Palette, BookOpen, RotateCcw } from 'lucide-react';
import { settingsRepository } from '@/lib/db';
import { SETTINGS_KEYS, DEFAULT_APP_NAME } from '@/lib/constants';

export default function AdminSettingsPage() {
  const [appName, setAppName] = useState(DEFAULT_APP_NAME);
  const [rates, setRates] = useState({ newPage: 5, reviewPage: 1.5 });
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const [name, r] = await Promise.all([settingsRepository.get(SETTINGS_KEYS.APP_NAME), settingsRepository.getPointRates()]);
    if (name) setAppName(name);
    setRates(r);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleSave = async () => {
    if (saving) return;
    if (!(rates.newPage >= 0) || !(rates.reviewPage >= 0)) {
      toast.error('أدخل نقاطاً صحيحة لكل صفحة');
      return;
    }
    setSaving(true);
    try {
      await settingsRepository.set(SETTINGS_KEYS.APP_NAME, appName);
      await settingsRepository.set('points_new_page', String(rates.newPage));
      await settingsRepository.set('points_review_page', String(rates.reviewPage));
      toast.success('تم حفظ الإعدادات بنجاح ✅');
    } catch {
      toast.error('حدث خطأ أثناء الحفظ');
    } finally {
      setSaving(false);
    }
  };

  const rateRows = [
    { key: 'newPage' as const, label: 'صفحة حفظ جديد', hint: 'الافتراضي: 5 نقاط', Icon: BookOpen, color: 'text-emerald-300' },
    { key: 'reviewPage' as const, label: 'صفحة مراجعة', hint: 'الافتراضي: 1.5 نقطة', Icon: RotateCcw, color: 'text-gold-300' },
  ];

  return (
    <div className="space-y-5 max-w-2xl">
      <div className="flex items-center justify-end">
        <button className="btn-emerald" onClick={handleSave} disabled={saving || loading}>
          {saving ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <><Save className="w-4 h-4" /> حفظ الإعدادات</>}
        </button>
      </div>

      {/* Points per page */}
      <motion.div className="glass-card p-5" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex items-center gap-2 mb-1">
          <Star className="w-5 h-5 text-gold-400" />
          <h3 className="font-bold text-emerald-100">احتساب النقاط</h3>
        </div>
        <p className="text-xs text-emerald-400/50 mb-4">
          نقاط التسميع = عدد الصفحات × نقاط الصفحة (+ النقاط الإضافية إن وُجدت). التقييم يُسجَّل ولا يضيف نقاطاً.
        </p>
        <div className="space-y-2.5">
          {rateRows.map(({ key, label, hint, Icon, color }) => (
            <div key={key} className="flex items-center justify-between gap-3 p-3.5 rounded-2xl" style={{ background: 'rgba(16,185,129,0.06)', border: '1px solid var(--line)' }}>
              <div className="flex items-center gap-3 min-w-0">
                <Icon className={`w-5 h-5 flex-shrink-0 ${color}`} />
                <div className="min-w-0">
                  <p className="font-bold text-emerald-50">{label}</p>
                  <p className="text-xs text-emerald-400/50">{hint}</p>
                </div>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                <input
                  type="number"
                  inputMode="decimal"
                  min={0}
                  step={0.5}
                  value={rates[key]}
                  disabled={loading}
                  onChange={(e) => setRates({ ...rates, [key]: Math.max(0, Number(e.target.value) || 0) })}
                  className="input-glass !w-24 text-center"
                  aria-label={`نقاط ${label}`}
                />
                <span className="text-xs text-emerald-400/60">نقطة</span>
              </div>
            </div>
          ))}
        </div>
      </motion.div>

      {/* App Name */}
      <motion.div className="glass-card p-5" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
        <div className="flex items-center gap-2 mb-4">
          <Palette className="w-5 h-5 text-emerald-400" />
          <h3 className="font-bold text-emerald-100">إعدادات عامة</h3>
        </div>
        <label className="text-sm text-emerald-300/70 mb-1.5 block">اسم التطبيق</label>
        <input type="text" value={appName} onChange={(e) => setAppName(e.target.value)} className="input-glass" placeholder={DEFAULT_APP_NAME} />
      </motion.div>

      {/* Admin Info (kept from the original) */}
      <div className="glass-card-gold p-5">
        <h4 className="font-bold text-gold-300 mb-2">معلومات حساب المشرف</h4>
        <div className="text-sm space-y-1 text-emerald-300/60">
          <p>اسم المستخدم: <span className="text-emerald-100 font-mono">admin</span></p>
          <p>كلمة المرور: <span className="text-emerald-100 font-mono">admin123</span></p>
        </div>
      </div>
    </div>
  );
}
