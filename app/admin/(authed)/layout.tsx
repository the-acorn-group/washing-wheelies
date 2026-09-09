import { AdminSidebar, AdminTabBar } from "./_components/admin-nav";
import { BadgeSync } from "./_components/badge-sync";

// No session await here, the proxy already does the optimistic cookie check
// and every page/action verifies for real via requireAdminSession(). Keeping
// the layout data-free lets the app shell and loading skeletons stream
// instantly at PWA launch instead of blanking until the database answers.
//
// That constraint is also why the sidebar's collapsed state is replayed by the
// script below rather than read from a cookie here: a cookies() call would
// make the whole shell dynamic for the sake of one boolean.
const SIDEBAR_STATE_SCRIPT = `try{var s=localStorage.getItem("ww-admin-sidebar");if(s)document.documentElement.dataset.sidebar=s}catch(e){}`;

export default function AuthedAdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: SIDEBAR_STATE_SCRIPT }} />
      <AdminSidebar />
      <main className="flex-1 md:pl-(--admin-sidebar-w)">
        {/* Phones: top inset clears the status bar (no header there), bottom
            padding clears the floating tab bar. */}
        <div className="mx-auto max-w-6xl px-5 pt-[calc(env(safe-area-inset-top)+1.5rem)] pb-28 md:px-8 md:py-9">
          {children}
        </div>
      </main>
      <AdminTabBar />
      <BadgeSync />
    </>
  );
}
