import React, { useState } from 'react';
import { ISRO_PAPERS } from '../lib/isroPapers.mjs';
import { IsroQuiz } from './IsroQuiz';

const FAQ = 'https://cdn.jsdelivr.net/gh/punitr2007/Study-Material@main/ISRO_Previous_Year_Papers/ICRB_2026_FAQ_Eligibility.pdf';

export const IsroPapers: React.FC<{ onOpen: (url: string, title: string) => void }> = ({ onOpen }) => {
  const [solving, setSolving] = useState<string | null>(null);
  if (solving) return <IsroQuiz paperId={solving} onBack={() => setSolving(null)} />;
  return (
  <>
    <section className="panel">
      <h2>ISRO exams after ECAM</h2>
      <p className="panel-note">
        The Scientist/Engineer SC (Electronics) test had 80 subject questions in 90 minutes in 2026, with minus 1/3 for a wrong answer, then an aptitude part without negative marks.
        You need 65% or a CGPA of 6.84. ISRO&apos;s list for this post has &quot;Electronics &amp; Communication&quot; but does not name ECAM, so ask ISRO before you apply.
        For the Computer Science post it lists &quot;Computer Science and Engineering&quot; with AI &amp; ML, not Electronics with AI &amp; ML.
      </p>
      <button type="button" className="btn-link" onClick={() => onOpen(FAQ, 'ISRO recruitment 2026: official questions and answers')}>Read ISRO&apos;s eligibility answers</button>
    </section>
    {ISRO_PAPERS.map((group) => (
      <section key={group.title} className="panel">
        <h2>{group.title}</h2>
        <ul className="rows">
          {group.papers.map((p) => (
            <li key={p.paperUrl}>
              <div>
                <strong>{p.title}</strong>
                <span>{p.answers}</span>
              </div>
              <div className="row-actions">
                {p.printUrl && <button type="button" className="btn-link" aria-label={`Print version of ${p.title}`} onClick={() => onOpen(p.printUrl!, `${p.title}, print version`)}>Print</button>}
                {p.keyUrl && <button type="button" className="btn-link" aria-label={`Key for ${p.title}`} onClick={() => onOpen(p.keyUrl!, `${p.title}, final answer key`)}>Key</button>}
                <button type="button" className="btn-quiet" aria-label={`Open ${p.title}`} onClick={() => onOpen(p.paperUrl, p.title)}>Open</button>
                {p.quizId && <button type="button" className="btn-quiet" aria-label={`Solve ${p.title}`} onClick={() => { setSolving(p.quizId!); window.scrollTo(0, 0); }}>Solve</button>}
              </div>
            </li>
          ))}
        </ul>
      </section>
    ))}
  </>
  );
};
