import { PageLoading } from '@/components/loading';

export default function Loading() {
  return <PageLoading title="Précis AI is preparing your brief" steps={['Reading today’s checked stories', 'Scoring them for your company and watchlist', 'Picking your stories and writing why each matters', 'Checking what’s new since your last brief']} />;
}
