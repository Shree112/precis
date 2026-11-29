import { PageLoading } from '@/components/loading';

export default function Loading() {
  return <PageLoading title="Précis AI is preparing your trial brief" steps={['Reading today’s checked stories', 'Scoring them for your company, market and watchlist', 'Picking your stories and writing why each matters', 'Checking what’s new since yesterday']} note="The first time you open a day, Précis AI reads every checked story to build your brief. That takes about 5–10 seconds; after that it opens instantly." />;
}
