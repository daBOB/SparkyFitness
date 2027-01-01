import { Activity, Moon, Sun, Monitor, Palette } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { useTheme } from '@/contexts/ThemeContext';

const ThemeToggle = () => {
  const { t } = useTranslation();
  const { theme, toggleTheme } = useTheme();

  const getIcon = () => {
    switch (theme) {
      case 'light':
        return <Sun className="h-4 w-4" />;
      case 'dark':
        return <Moon className="h-4 w-4" />;
      case 'system':
        return <Monitor className="h-4 w-4" />;
      case 'whoop':
        return <Activity className="h-4 w-4" />;
      case 'apple':
        return <Palette className="h-4 w-4" />;
    }
  };

  const getLabel = () => {
    switch (theme) {
      case 'light':
        return t('appleLook.theme.light', 'Light mode');
      case 'dark':
        return t('appleLook.theme.dark', 'Dark mode');
      case 'system':
        return t('appleLook.theme.system', 'System theme');
      case 'whoop':
        return t('appleLook.theme.whoop', 'WHOOP theme');
      case 'apple':
        return t('appleLook.theme.apple', 'Apple look');
    }
  };

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={toggleTheme}
      className="w-9 h-9 p-0"
      title={getLabel()}
    >
      {getIcon()}
      <span className="sr-only">{getLabel()}</span>
    </Button>
  );
};

export default ThemeToggle;
