import Header from '@/components/Header';
import HomeGame from '@/components/HomeGame';
import About from '@/components/About';
import { FAQ_EN } from '@/lib/faq';

const faqLd = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: FAQ_EN.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
};

export default function Home() {
  return (
    <main className="wrap">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }} />
      <Header />
      <HomeGame />
      <About />
    </main>
  );
}
