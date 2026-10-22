import { Check, RotateCcw } from 'lucide-react';
import { CONNECT } from '../content';
import { FLOAT, floatStyle } from './Decor';
import {
  AssistantBubble,
  ConnectorChip,
  ResultCard,
  Row,
  StatsChart,
  ToolRow,
  UserBubble,
} from './ConnectParts';
import { Reveal, useShown } from './Reveal';
import { AT, useConnectScript } from './useConnectScript';

function Window() {
  const { ref, shown } = useShown<HTMLDivElement>();
  const { play, replay, slot } = useConnectScript(shown);

  return (
    <div ref={ref} className="relative mx-auto w-full max-w-md lg:max-w-lg">
      <div
        aria-hidden="true"
        className="absolute -inset-4 rounded-3xl bg-gradient-to-br from-series-1 via-series-2 to-series-3 opacity-30 blur-3xl"
      />
      <div aria-hidden="true" className="pointer-events-none hidden sm:block">
        <svg
          viewBox="0 0 64 64"
          className={`${FLOAT} absolute -right-6 -top-8 h-14 w-14 rotate-6`}
          style={floatStyle(1)}
        >
          <circle cx="32" cy="32" r="28" className="fill-series-2" />
          <path
            d="M20 33l8 8 16-17"
            fill="none"
            className="stroke-series-foreground"
            strokeWidth="5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
      <div className="relative overflow-hidden rounded-3xl border border-border bg-card text-left text-card-foreground shadow-2xl">
        <div className="flex items-center gap-3 border-b border-border px-4 py-3">
          <span aria-hidden="true" className="flex gap-1.5">
            <span className="h-3 w-3 rounded-full bg-series-4" />
            <span className="h-3 w-3 rounded-full bg-series-3" />
            <span className="h-3 w-3 rounded-full bg-success" />
          </span>
          <span className="flex-1 text-center text-xs font-medium text-muted-foreground">
            {CONNECT.windowTitle}
          </span>
          <span aria-hidden="true" className="w-9" />
        </div>
        <ol aria-label={CONNECT.transcriptLabel} className="space-y-2 p-3 sm:p-4">
          <Row play={play} at={AT.chip}>
            <ConnectorChip />
          </Row>
          <Row play={play} at={AT.userOne}>
            <UserBubble full={CONNECT.userOne} slot={slot(0)} />
          </Row>
          <Row play={play} at={AT.toolOne}>
            <ToolRow {...CONNECT.toolOne} play={play} doneAt={AT.toolOneDone} />
          </Row>
          <Row play={play} at={AT.answerOne}>
            <AssistantBubble>
              {CONNECT.answerOne}
              <ResultCard />
            </AssistantBubble>
          </Row>
          <Row play={play} at={AT.userTwo}>
            <UserBubble full={CONNECT.userTwo} slot={slot(1)} />
          </Row>
          <Row play={play} at={AT.toolTwo}>
            <ToolRow {...CONNECT.toolTwo} play={play} doneAt={AT.toolTwoDone} />
          </Row>
          <Row play={play} at={AT.answerTwo}>
            <AssistantBubble>
              {CONNECT.answerTwo}
              <StatsChart />
            </AssistantBubble>
          </Row>
        </ol>
      </div>
      <div className="mt-3 flex justify-center">
        <button
          type="button"
          onClick={replay}
          aria-label={CONNECT.replayLabel}
          className="inline-flex min-h-11 items-center gap-2 rounded-button px-4 text-sm font-medium text-panel-foreground hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <RotateCcw aria-hidden="true" className="h-4 w-4" />
          {CONNECT.replay}
        </button>
      </div>
    </div>
  );
}

/** Showpiece: a scripted AI chat adding an invoice and answering a question through FMS. */
export function ConnectDemo() {
  return (
    <section
      id={CONNECT.id}
      aria-labelledby={`${CONNECT.id}-title`}
      className="scroll-mt-14 overflow-x-clip py-6 sm:py-8"
    >
      <div className="my-0.5 mx-4 rounded-3xl border border-panel-border bg-panel p-4 text-panel-foreground sm:mx-6 sm:p-8 lg:mx-auto lg:max-w-4xl">
        <div className="grid items-center gap-6 text-center lg:grid-cols-[5fr_7fr] lg:gap-8 lg:text-left">
          <Reveal>
            <p className="text-sm font-semibold text-panel-muted">{CONNECT.eyebrow}</p>
            <h2
              id={`${CONNECT.id}-title`}
              className="mt-2 text-balance text-2xl font-bold tracking-tight text-panel-foreground sm:text-4xl"
            >
              {CONNECT.title}
            </h2>
            <p className="mt-3 text-base">{CONNECT.body}</p>
          </Reveal>
          <Window />
        </div>
        <ul className="mt-6 flex flex-wrap justify-center gap-2">
          {CONNECT.facts.map((f) => (
            <li
              key={f}
              className="inline-flex items-center gap-2 rounded-full border border-panel-border px-3 py-1.5 text-sm"
            >
              <Check aria-hidden="true" className="h-4 w-4 shrink-0" />
              {f}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
