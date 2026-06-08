"use client";

import { useHydration } from "@/lib/hooks";
import { ListView } from "./_components/ListView";
import { ReadingView } from "./_components/ReadingView";
import { QuestionView } from "./_components/QuestionView";
import { ResultView } from "./_components/ResultView";
import { useReadingSession } from "./_components/use-reading-session";

export default function ReadingPage() {
  useHydration();
  const s = useReadingSession();

  return (
    <div className="px-6 py-12 md:px-16 md:py-20 lg:px-24">
      {s.view === "list" ? (
        <>
          <header className="mb-12 reveal">
            <div className="smallcaps mb-4">阅读训练</div>
            <h1 className="font-serif text-3xl font-light">AI 阅读理解</h1>
            <p className="mt-3 max-w-md text-sm text-ink-soft">
              AI 根据你学过的单词生成文章，然后生成阅读理解题目，即时判分。
            </p>
          </header>
          <ListView
            readings={s.readings}
            difficulty={s.difficulty}
            onDifficultyChange={s.setDifficulty}
            onGenerate={s.generate}
            onSelect={s.selectReading}
            generating={s.generating}
            learnedCount={s.learnedCount}
          />
        </>
      ) : null}

      {s.view === "reading" ? (
        <ReadingView streamText={s.streamText} generating={s.generating} />
      ) : null}

      {s.view === "questions" && s.passage ? (
        <QuestionView
          passage={s.passage}
          questions={s.questions}
          answers={s.answers}
          onAnswer={s.setAnswer}
          onSubmit={s.submit}
          onBack={s.backToList}
        />
      ) : null}

      {s.view === "result" && s.passage ? (
        <ResultView
          passage={s.passage}
          questions={s.questions}
          answers={s.answers}
          wrongWordIds={s.wrongWordIds}
          onRetry={s.backToList}
        />
      ) : null}
    </div>
  );
}
