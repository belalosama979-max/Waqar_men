'use client';

import { useEffect, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { teachersRepository } from '@/lib/db';
import { MeetingsBoard } from '@/components/shared/MeetingsBoard';
import type { Teacher } from '@/types';

/** Admin: attendance and meeting logs of every section. */
export default function AdminMeetingsPage() {
  const [all, setAll] = useState<Teacher[]>([]);
  const [sectionId, setSectionId] = useState<number | null>(null);

  useEffect(() => {
    teachersRepository.getAll().then((list) => {
      setAll(list);
      const first = list.find((t) => !t.sectionOwnerId);
      if (first) setSectionId(first.id!);
    });
  }, []);

  // one entry per section, labelled with all of its teachers
  const sections = all
    .filter((t) => !t.sectionOwnerId)
    .map((owner) => ({
      id: owner.id!,
      label: [owner, ...all.filter((t) => t.sectionOwnerId === owner.id)].map((t) => t.name).join(' و'),
    }));

  return (
    <div className="space-y-4">
      <div className="relative max-w-3xl mx-auto">
        <label className="text-xs text-emerald-300/60 mb-1.5 block">الشعبة</label>
        <select value={sectionId ?? ''} onChange={(e) => setSectionId(Number(e.target.value))} className="select-glass pl-10">
          {sections.map((s) => (
            <option key={s.id} value={s.id}>
              {s.label}
            </option>
          ))}
        </select>
        <ChevronDown className="absolute left-3.5 bottom-3.5 w-4 h-4 text-emerald-400/55 pointer-events-none" />
      </div>
      {sectionId && <MeetingsBoard key={sectionId} sectionId={sectionId} />}
    </div>
  );
}
