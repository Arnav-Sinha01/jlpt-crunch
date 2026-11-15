import { Card, LinkButton, PageTitle } from '../../components/ui';

export function ComingSoon({ title, jp, items }: { title: string; jp: string; items: string[] }) {
  return (
    <div className="space-y-4">
      <PageTitle sub="Being built in the next phase. Your vocab, kanji and kana progress is unaffected.">{title} <span className="jp text-muted">{jp}</span></PageTitle>
      <Card>
        <ul className="list-disc space-y-1 pl-5 text-sm">{items.map((i) => <li key={i}>{i}</li>)}</ul>
        <div className="mt-4 flex gap-2"><LinkButton to="/review" variant="primary">Do reviews meanwhile</LinkButton><LinkButton to="/learn">Learn vocab</LinkButton></div>
      </Card>
    </div>
  );
}
