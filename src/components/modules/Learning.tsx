import { Card } from '../ui/Card';
import { Chip } from '../ui/Chip';
import { GLOSSARY, LEARNING, LEARNING_LENSES, isLearningTopic } from '../../utils/constants';

/** Learning Center articles, in curriculum order. */
const TOPIC_KEYS = [
  'lcFlow',
  'lcDiscovery',
  'lcAssess',
  'lcSolution',
  'lcCost',
  'lcROI',
  'lcToho',
  'lcSens',
  'lcPresent',
  'lcMistakes'
];

export function Learning() {
  const topics = TOPIC_KEYS.map((key) => {
    const content = LEARNING[key];
    return content && isLearningTopic(content) ? content : null;
  }).filter((t) => t !== null);

  return (
    <div>
      <p className="mb-4 max-w-[900px] text-[13px] text-ink-soft">
        Pustaka materi: alur berpikir bisnis &amp; teknis di balik setiap modul. Setiap panel di modul lain (Learning
        Mode) terhubung dengan konten di sini.
      </p>

      {topics.map((topic) => (
        <details key={topic.t} className="learn" open>
          <summary>{topic.t}</summary>
          <div className="learn-b">
            {topic.s.map((section) => (
              <div key={section.h} className="learn-sec">
                <div className="learn-h">{section.h}</div>
                <p dangerouslySetInnerHTML={{ __html: section.p }} />
              </div>
            ))}
          </div>
        </details>
      ))}

      <Card
        title="Lensa Pembelajaran"
        hint="struktur standar setiap Learning Panel di seluruh modul"
        className="mt-4"
      >
        <div className="flex flex-wrap gap-1.5">
          {LEARNING_LENSES.map((lens) => (
            <Chip key={lens} tone="blue">
              {lens}
            </Chip>
          ))}
        </div>
        <p className="mt-2 text-2xs text-ink-muted">
          Setiap panel belajar menjawab: mengapa penting → insight bisnis → penjelasan teknis → logika hitung → contoh
          nyata → cara menjelaskan ke klien → pertanyaan yang harus diajukan → kesalahan umum.
        </p>
      </Card>

      <Card title="Glosarium" hint={`${GLOSSARY.length} istilah finansial & teknis yang dipakai lintas modul`}>
        <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
          {GLOSSARY.map(([term, definition]) => (
            <div key={term} className="border-l-2 border-line pl-2.5">
              <dt className="text-[12.5px] font-bold text-navy-900">{term}</dt>
              <dd className="text-2xs text-ink-soft">{definition}</dd>
            </div>
          ))}
        </dl>
      </Card>
    </div>
  );
}
