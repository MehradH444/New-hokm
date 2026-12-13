import { useAppStore } from './store/useAppStore';
import { MobileShell } from './modules/navigation/components/MobileShell';
import { HomePage } from './modules/home/components/HomePage';
import { MissionsView } from './modules/home/components/MissionsView';
import { QuickMatchFlow } from './modules/game/components/QuickMatchFlow';
import { GameTablePage } from './modules/game/components/GameTablePage';
import { ReplayViewer } from './modules/game/components/ReplayViewer';
import { SpectatePage } from './modules/spectate/components/SpectatePage';
import { PrivateRoomPage } from './modules/privateRoom/components/PrivateRoomPage';
import { TournamentsPage } from './modules/tournament/components/TournamentsPage';
import { ComingSoonModule } from './modules/common/components/ComingSoonModule';

export function App() {
  const { activeRoute } = useAppStore();

  const renderRoute = () => {
    switch (activeRoute) {
      case 'home':
        return <HomePage />;
      case 'missions':
        return <MissionsView />;
      case 'quick_match':
        return <QuickMatchFlow />;
      case 'game_table':
        return <GameTablePage />;
      case 'replay':
        return <ReplayViewer />;
      case 'spectate':
        return <SpectatePage />;
      case 'private_room':
        return <PrivateRoomPage />;
      case 'tournaments':
        return <TournamentsPage />;
      case 'market':
        return <ComingSoonModule title="بازار ۱۱ تبه حکم مستر" phaseNote="فاز ۷" />;
      case 'daily_rewards':
      case 'free_coins':
        return <ComingSoonModule title="جوایز روزانه، گردونه شانس و دعوت دوستان" phaseNote="فاز ۷" />;
      case 'leaderboard':
        return <ComingSoonModule title="جدول رده‌بندی" phaseNote="فاز ۸" showBack={false} />;
      case 'profile':
        return <ComingSoonModule title="پروفایل، آمار و بازپخش بازی" phaseNote="فاز ۸" showBack={false} />;
      case 'more':
        return <ComingSoonModule title="بیشتر و تنظیمات" phaseNote="فاز ۸" showBack={false} />;
      case 'wallet':
        return <ComingSoonModule title="کیف پول و تاریخچه تراکنش‌ها" phaseNote="فاز ۸" />;
      case 'messages':
        return <ComingSoonModule title="پیام‌ها، چت عمومی و دربار" phaseNote="فاز ۸" />;
      case 'friends':
        return <ComingSoonModule title="دوستان و درخواست‌ها" phaseNote="فاز ۸" />;
      case 'alliances':
        return <ComingSoonModule title="اتحادها" phaseNote="فاز ۸" />;
      case 'settings':
        return <ComingSoonModule title="تنظیمات برنامه" phaseNote="فاز ۸" />;
      default:
        return <HomePage />;
    }
  };

  return <MobileShell>{renderRoute()}</MobileShell>;
}

export default App;
