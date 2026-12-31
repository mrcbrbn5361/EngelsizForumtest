import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { createClient } from '@/lib/supabase/server';
import { rankRelatedTopics, type TopicTitle } from '@/lib/related-topics';

export async function RelatedTopics({ topic }: { topic: TopicTitle }) {
  if (!topic.category_id || !topic.title?.trim()) return null;

  let related: TopicTitle[];
  try {
    const client = await createClient();
    const { data, error } = await client
      .from('topics')
      .select('id, title, category_id')
      .eq('category_id', topic.category_id)
      .neq('id', topic.id)
      .order('created_at', { ascending: false })
      .order('id', { ascending: false })
      .limit(50)
      .abortSignal(AbortSignal.timeout(2500));

    if (error || !data?.length) return null;
    related = rankRelatedTopics(topic, data);
  } catch {
    return null;
  }
  if (!related.length) return null;

  const t = await getTranslations('discussions.detail');
  return (
    <section aria-labelledby="related-topics-heading" className="rounded-md border border-line bg-surface-raised [overflow-wrap:anywhere]">
      <h2 id="related-topics-heading" className="border-b border-line bg-surface-hover px-4 py-3 font-heading text-base font-bold text-fg">
        {t('relatedTopics')}
      </h2>
      <ul className="divide-y divide-line">
        {related.map(({ id, title }) => (
          <li key={id}>
            <Link
              href={`/discussions/${id}`}
              prefetch={false}
              className="flex min-h-11 items-center justify-between gap-3 px-4 py-3 text-base text-fg-1 hover:bg-surface-hover focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-current"
            >
              <span className="min-w-0 underline underline-offset-4">{title}</span>
              <ChevronRight aria-hidden="true" size={18} className="shrink-0" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
