import React from 'react';
import { Moon, Sun, TrendingUp } from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';
import { Button } from './ui/button';

export const Header = ({ onSearch }) => {
  const { theme, toggleTheme } = useTheme();

  return (
    <header className="border-b border-border sticky top-0 z-50 backdrop-blur-sm" style={{background: 'rgba(15, 32, 39, 0.8)'}}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-primary to-secondary rounded-lg flex items-center justify-center shadow-lg shadow-primary/50">
              <TrendingUp className="w-6 h-6 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-xl font-black tracking-tight neon-text">MarketPulse</h1>
              <p className="text-xs text-muted-foreground">Real-time Market Data</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <input
              data-testid="search-input"
              type="text"
              placeholder="Search assets..."
              onChange={(e) => onSearch(e.target.value)}
              className="w-64 px-4 py-2 bg-card/60 backdrop-blur-sm border border-border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 search-input"
            />
            <Button
              data-testid="theme-toggle-btn"
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              className="rounded-md hover:bg-primary/10"
            >
              {theme === 'light' ? (
                <Moon className="w-5 h-5" />
              ) : (
                <Sun className="w-5 h-5 text-primary" />
              )}
            </Button>
          </div>
        </div>
      </div>
    </header>
  );
};