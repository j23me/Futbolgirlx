// About (Section 5 of the spec).

import { Shield, Sparkles, Users } from 'lucide-react';
import { ContentPage, Section, P, UL, LI } from './ContentPage';
import { LogoMark } from '../components/Logo';

export function AboutScreen() {
  return (
    <ContentPage title="About" subtitle="What Futfex is">
      <div className="flex items-center gap-3 p-4 rounded-2xl bg-grad-brand-soft border border-primary-200/50 dark:border-primary-800/40">
        <LogoMark size={64} className="mx-auto" />
      </div>

      <Section>
        <P>
          <strong>Futfex</strong> is a market-style game that lets you buy and sell virtual "shares" in women's football clubs \u2014 starting with the NWSL. A club's valuation, final regular-season position, and player-held shares shape its price.
        </P>
        <P>
          Trading uses virtual shares and virtual currency. Optional GBP-priced game features are listed in the Feature Store, but checkout is not active yet. Game currency and features cannot be withdrawn or exchanged for cash.
        </P>
      </Section>

      <Section title="Why we built it">
        <P>
          Women's football fans are deeply engaged, and Futfex offers a playful way to compare clubs in a virtual market without real-money trading.
        </P>
      </Section>

      <Section title="What makes it different">
        <UL>
          <LI><Sparkles size={15} className="inline mr-1.5 text-primary-500" />Final regular-season position sets a club's base price level; playoffs do not count.</LI>
          <LI><Users size={15} className="inline mr-1.5 text-secondary-500" />The number of shares players hold raises or lowers the club's long-run price level.</LI>
          <LI><Shield size={15} className="inline mr-1.5 text-success-500" />Trades move prices straight away, while small random moves happen each minute.</LI>
        </UL>
      </Section>

      <Section title="What's next">
        <P>
          We're starting with the NWSL and expanding to more leagues soon \u2014 the WSL, UWCL, Liga MX Femenil, and cross-league tournaments. Same model, more clubs to trade.
        </P>
      </Section>
    </ContentPage>
  );
}
