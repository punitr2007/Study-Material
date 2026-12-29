import React, { useState } from 'react';

/** Space is kept while the picture loads, so the buttons below do not jump. */
export const QuestionImage: React.FC<{ src: string; width: number; height: number; text: string }> = ({ src, width, height, text }) => {
  const [failed, setFailed] = useState(false);
  if (failed) return <p>The picture of this question did not load. Check your connection, then open the question again.</p>;
  return (
    <div className="question-image">
      <img className={width > 640 ? 'is-wide' : undefined} src={src} width={width} height={height} alt={text || 'Question from the paper'} onError={() => setFailed(true)} />
    </div>
  );
};
