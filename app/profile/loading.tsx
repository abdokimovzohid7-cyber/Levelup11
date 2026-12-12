import { ProfilePageSkeleton } from "@/app/components/AcademySkeletons";

export default function ProfileLoading() {
  return (
    <main className="profile-shell">
      <div className="profile-container section-wrap" style={{ paddingTop: 32 }}>
        <ProfilePageSkeleton />
      </div>
    </main>
  );
}
