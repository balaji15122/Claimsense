// [ClaimSense] Deps: react-router-dom, zustand | Purpose: Redirects unauthenticated users to /auth while showing a loading skeleton.
import { Navigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import { SkeletonCard } from '../common/Skeleton';

export default function ProtectedRoute({ children }) {
  const { user, loading } = useAuthStore();
  const location = useLocation();

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl space-y-4 p-6">
        <SkeletonCard />
        <SkeletonCard />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth?mode=login" state={{ from: location }} replace />;
  }

  return children;
}
