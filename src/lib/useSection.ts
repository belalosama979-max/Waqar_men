'use client';

import { useEffect, useState } from 'react';
import { useAuthStore } from '@/store/authStore';
import { teachersRepository } from '@/lib/db';

/**
 * The section the signed-in teacher works in. A co-teacher (e.g. two supervisors
 * of one group) works in the section owner's section, so both see the same students.
 * `null` while loading or for the admin.
 */
export function useSectionId(): number | null {
  const { user } = useAuthStore();
  const [sectionId, setSectionId] = useState<number | null>(null);

  useEffect(() => {
    if (!user || user.role !== 'teacher') {
      setSectionId(null);
      return;
    }
    let alive = true;
    teachersRepository.getSectionId(user.id).then((id) => alive && setSectionId(id)).catch(() => alive && setSectionId(user.id));
    return () => {
      alive = false;
    };
  }, [user]);

  return sectionId;
}
