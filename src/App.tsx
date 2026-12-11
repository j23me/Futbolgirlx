import { AppProvider, useApp } from './state/AppContext';
import { BottomNav } from './components/BottomNav';
import { Toaster } from './components/Toaster';
import { SplashScreen } from './screens/SplashScreen';
import { WalkthroughScreen } from './screens/WalkthroughScreen';
import { ChooseLeagueScreen } from './screens/ChooseLeagueScreen';
import { LandingScreen } from './screens/LandingScreen';
import { AllLeaguesScreen } from './screens/AllLeaguesScreen';
import { LeagueHomeScreen } from './screens/LeagueHomeScreen';
import { ClubDetailScreen } from './screens/ClubDetailScreen';
import { PlayerProfileScreen } from './screens/PlayerProfileScreen';
import { CompareScreen } from './screens/CompareScreen';
import { PortfolioScreen } from './screens/PortfolioScreen';
import { AboutScreen } from './screens/AboutScreen';
import { HowToUseScreen } from './screens/HowToUseScreen';
import { DisclaimerScreen } from './screens/DisclaimerScreen';
import { AuthScreen } from './screens/AuthScreen';
import { AuthProvider } from './state/AuthContext';
import { ProfileScreen } from './screens/ProfileScreen';
import { FeatureStoreScreen } from './screens/FeatureStoreScreen';
import { StreamScreen } from './screens/StreamScreen';
import { AdminDashboardScreen } from './screens/AdminDashboardScreen';
import { LogoMark, Wordmark } from './components/Logo';

function Router() {
  const { screen } = useApp();

  switch (screen) {
    case 'splash': return <SplashScreen />;
    case 'walkthrough': return <WalkthroughScreen />;
    case 'choose-league': return <ChooseLeagueScreen />;
    case 'landing': return <LandingScreen />;
    case 'all-leagues': return <AllLeaguesScreen />;
    case 'league-home': return <LeagueHomeScreen />;
    case 'club-detail': return <ClubDetailScreen />;
    case 'player-profile': return <PlayerProfileScreen />;
    case 'compare': return <CompareScreen />;
    case 'portfolio': return <PortfolioScreen />;
    case 'profile': return <ProfileScreen />;
    case 'admin-dashboard': return <AdminDashboardScreen />;
    case 'stream': return <StreamScreen />;
    case 'feature-store': return <FeatureStoreScreen />;
    case 'auth': return <AuthScreen />;
    case 'about': return <AboutScreen />;
    case 'how-to-use': return <HowToUseScreen />;
    case 'disclaimer': return <DisclaimerScreen />;
    default: return <LeagueHomeScreen />;
  }
}

function Chrome() {
  const { screen, navigate } = useApp();
  return (
    <>
      <header className="sticky top-0 z-30 bg-white/90 dark:bg-ink-950/90 backdrop-blur-lg border-b border-ink-200/70 dark:border-ink-800 safe-top">
        <button
          onClick={() => navigate('landing')}
          className="tap tap-scale mx-auto flex min-h-14 flex-col items-center justify-center"
          aria-label="Go to Futfex home"
        >
          <span className="flex items-center gap-2">
            <LogoMark size={22} />
            <Wordmark className="text-lg leading-none" />
          </span>
          <span className="mt-0.5 text-[10px] font-medium tracking-wide text-ink-500 dark:text-ink-400">female football exchange</span>
        </button>
      </header>
      <Router />
      {screen !== 'splash' && screen !== 'walkthrough' && screen !== 'choose-league' && <BottomNav />}
      <Toaster />
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppProvider>
        <Chrome />
      </AppProvider>
    </AuthProvider>
  );
}
