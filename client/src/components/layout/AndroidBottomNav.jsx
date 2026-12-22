import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { House, Code2, BookOpen, Mic, LayoutGrid } from 'lucide-react';
import { AllTools } from '../dashboard/DashboardTools';

const tabs = [
  ['Home', House, '/app/dashboard'],
  ['Practice', Code2, '/app/learning/dsa-platform'],
  ['Study', BookOpen, '/app/learning/study-assistant'],
  ['Interviews', Mic, '/app/career/mock-interviews'],
];

const tabClass = 'group flex min-w-0 flex-col items-center justify-center gap-1 rounded-xl text-[11px] font-medium leading-4 text-app-muted focus-visible:outline-offset-[-3px] aria-[current=page]:font-semibold aria-[current=page]:text-purple-primary aria-expanded:text-purple-primary';
const iconClass = 'grid h-8 w-14 place-items-center rounded-full motion-safe:transition-colors group-active:bg-app-hover group-aria-[current=page]:bg-indigo-100 dark:group-aria-[current=page]:bg-indigo-400/20 group-aria-expanded:bg-app-hover';

export const AndroidBottomNav = ({ hidden = false }) => {
  const { pathname } = useLocation();
  if (hidden) return null;
  const moreActive = !tabs.some(([, , path]) => pathname === path || pathname.startsWith(path + '/'));

  return (
    <nav aria-label="Android Bottom Navigation"
      className="lg:hidden fixed bottom-0 inset-x-0 z-40 print:hidden bg-app-navbar backdrop-blur-xl border-t border-app-border pb-[env(safe-area-inset-bottom,0px)]">
      <div className="grid grid-cols-5 h-[68px] px-1 max-w-xl mx-auto">
        {tabs.map(([label, Icon, path]) => (
          <NavLink key={path} to={path} className={tabClass}>
            <span className={iconClass}><Icon size={20} /></span>
            {label}
          </NavLink>
        ))}
        <AllTools className={tabClass} current={moreActive}>
          <span className={iconClass}><LayoutGrid size={20} /></span>
          More
        </AllTools>
      </div>
    </nav>
  );
};

export default AndroidBottomNav;
