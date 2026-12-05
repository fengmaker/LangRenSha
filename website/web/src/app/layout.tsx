import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { restoreThemeScript, themeColors } from "@/lib/site-theme";
import "./globals.css";
import "./interface.css";

export const metadata: Metadata = {
  title: { default: "大师赛档案", template: "%s · 大师赛档案" },
  description: "面向狼人杀大师赛的独立数据档案，整理对局、选手、身份、票型与事件记录。",
};

export const viewport: Viewport = { colorScheme: "dark light" };

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="zh-CN" data-theme="dark" suppressHydrationWarning>
      <head>
        <meta id="browser-theme" name="theme-color" content={themeColors.dark} suppressHydrationWarning />
        {/* Apply the stored preference before the page paints, including on static routes. */}
        <script dangerouslySetInnerHTML={{ __html: restoreThemeScript }} />
      </head>
      <body>
        <a className="skip-link" href="#main-content">跳到主要内容</a>
        <SiteHeader />
        <main id="main-content" className="site-main" tabIndex={-1}>{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
