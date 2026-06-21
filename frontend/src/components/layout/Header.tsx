import { Link } from 'react-router-dom';
import { Film, LayoutDashboard } from 'lucide-react';
import { Button } from '../ui/button';

export function Header() {
  return (
    <header className="fixed top-0 left-0 right-0 z-50 border-b border-white/10 bg-gray-950/80 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2">
          <Film className="w-6 h-6 text-cyan-400" />
          <span className="text-xl font-bold gradient-text">ViralClip AI</span>
        </Link>
        <nav className="flex items-center gap-4">
          <Link to="/dashboard">
            <Button variant="ghost" size="sm">
              <LayoutDashboard className="w-4 h-4 mr-2" />
              Dashboard
            </Button>
          </Link>
        </nav>
      </div>
    </header>
  );
}
