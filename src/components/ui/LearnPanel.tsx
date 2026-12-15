import { useStore } from '../../store/useStore';
import { LEARNING, isLearningTopic } from '../../utils/constants';
import type { LearningContent, LearningSection } from '../../utils/constants';

interface LearnPanelProps {
  /** Key into the LEARNING library, e.g. "roi", "assess-hardware" or "lcSens". */
  contentKey: string;
  title?: string;
}

/** A library entry is either a per-module panel or a full Learning Center article. */
function resolve(content: LearningContent, fallbackTitle: string): { heading: string; sections: LearningSection[] } {
  if (isLearningTopic(content)) return { heading: content.t, sections: content.s };
  return { heading: fallbackTitle, sections: content };
}

export function LearnPanel({ contentKey, title }: LearnPanelProps) {
  const presentation = useStore((s) => s.meta.mode === 'presentation');
  const content = LEARNING[contentKey];

  /* Learning material is internal: hidden from external audiences. */
  if (presentation || !content) return null;

  const { heading, sections } = resolve(content, title ?? contentKey);

  return (
    <details className="learn" data-print="hide">
      <summary>Learning — {title ?? heading}</summary>
      <div className="learn-b">
        {sections.map((s) => (
          <div key={s.h} className="learn-sec">
            <div className="learn-h">{s.h}</div>
            <p dangerouslySetInnerHTML={{ __html: s.p }} />
          </div>
        ))}
      </div>
    </details>
  );
}
