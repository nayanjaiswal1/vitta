import { Helmet } from 'react-helmet-async';
import { META, SCENES } from './content';
import { Bento } from './components/Bento';
import { ChatMock } from './components/ChatMock';
import { ConnectDemo } from './components/ConnectDemo';
import { WithArt } from './components/Decor';
import { Faq } from './components/Faq';
import { FinalCta } from './components/FinalCta';
import { FlowMock } from './components/FlowMock';
import { Hero } from './components/Hero';
import { HowItWorks } from './components/HowItWorks';
import { LandingFooter } from './components/LandingFooter';
import { LandingNav } from './components/LandingNav';
import { LedgerMock } from './components/LedgerMock';
import { Proof } from './components/Proof';
import { ReviewMock } from './components/ReviewMock';
import { Scene } from './components/Scene';

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <Helmet>
        <title>{META.title}</title>
        <meta name="description" content={META.description} />
      </Helmet>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded-button focus:bg-primary focus:px-4 focus:py-3 focus:text-primary-foreground"
      >
        Skip to content
      </a>
      <LandingNav />
      <main id="main">
        <Hero />
        <Proof />
        <HowItWorks />
        <Scene
          {...SCENES.import}
          tone="light"
          side="right"
          visual={
            <WithArt art="import">
              <ReviewMock />
            </WithArt>
          }
        />
        <Scene
          {...SCENES.aiEdit}
          tone="dark"
          side="left"
          visual={
            <WithArt art="aiEdit">
              <ChatMock />
            </WithArt>
          }
        />
        <Scene
          {...SCENES.people}
          tone="accent"
          side="right"
          visual={
            <WithArt art="people">
              <LedgerMock />
            </WithArt>
          }
        />
        <Scene
          {...SCENES.month}
          tone="light"
          side="left"
          visual={
            <WithArt art="month">
              <FlowMock />
            </WithArt>
          }
        />
        <ConnectDemo />
        <Bento />
        <Faq />
        <FinalCta />
      </main>
      <LandingFooter />
    </div>
  );
}
