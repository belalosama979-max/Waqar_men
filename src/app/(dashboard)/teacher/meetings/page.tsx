'use client';

import { useAuthStore } from '@/store/authStore';
import { useSectionId } from '@/lib/useSection';
import { MeetingsBoard } from '@/components/shared/MeetingsBoard';

export default function TeacherMeetingsPage() {
  const { user } = useAuthStore();
  const sectionId = useSectionId();
  if (!user || !sectionId) {
    return (
      <div className="flex justify-center py-16">
        <div className="w-8 h-8 border-2 border-emerald-500/30 border-t-emerald-400 rounded-full animate-spin" />
      </div>
    );
  }
  return <MeetingsBoard sectionId={sectionId} me={{ id: user.id, name: user.name }} />;
}
