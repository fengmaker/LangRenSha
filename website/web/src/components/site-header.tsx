"use client";

import { ArchiveLink } from "@/components/archive-link";
import { switchSiteTheme } from "@/lib/site-theme";
import { usePathname } from "next/navigation";

const links = [
  { href: "/", label: "首页" },
  { href: "/games", label: "对局" },
  { href: "/players", label: "选手" },
  { href: "/leaderboard", label: "积分榜" },
  { href: "/stats", label: "数据说明" },
];

export function SiteHeader() {
  const pathname = usePathname();
  return (
    <header className="site-header">
      <div className="header-inner">
        <ArchiveLink className="brand" href="/" aria-label="大师赛档案首页">
          <span className="brand-mark" aria-hidden="true">M<span>A</span></span>
          <span className="brand-copy"><strong>大师赛档案</strong></span>
        </ArchiveLink>
        <nav className="main-nav" aria-label="主导航">
          {links.map((link) => {
            const linkPath = link.href.split("?")[0];
            const current = linkPath === "/" ? pathname === "/" : pathname.startsWith(linkPath);
            return <ArchiveLink key={link.href} href={link.href} aria-current={current ? "page" : undefined}>{link.label}</ArchiveLink>;
          })}
        </nav>
        <button className="theme-switch" type="button" onClick={switchSiteTheme} title="切换深浅色模式">
          <span className="theme-option-light">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
              <circle cx="12" cy="12" r="4" />
              <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" />
            </svg>
            <span className="theme-switch-label">切换到浅色模式</span>
          </span>
          <span className="theme-option-dark">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" aria-hidden="true">
              <path d="M20.5 13A8.5 8.5 0 0 1 11 3.5 8.5 8.5 0 1 0 20.5 13Z" />
            </svg>
            <span className="theme-switch-label">切换到深色模式</span>
          </span>
        </button>
      </div>
    </header>
  );
}
