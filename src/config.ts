export interface NavItem {
  label: string;
  href: string;
  external?: boolean;
  icon?: string;
}

export interface SiteConfig {
  site: {
    title: string;
    description: string;
    url: string;
    lang: string;
    author: string;
  };
  nav: { items: NavItem[] };
  theme: {
    accentColor: string;
    darkAccentColor: string;
    fontFamily: string;
    fontCdn: {
      regular: string;
      bold: string;
    } | null;
  };
  home: {
    hero: {
      enabled: boolean;
      title: string;
      subtitle: string;
      image: string | null;
      html: string | null;
    };
    featuredTitle: string;
    featuredCount: number;
    moreTitle: string;
    moreCount: number;
  };
  footer: {
    copyright: string;
    links: { label: string; href: string }[];
  };
}

export const config: SiteConfig = {
  site: {
    title: "MSQY",
    description: "记录想法、笔记与日常折腾的地方。",
    url: "https://example.com",
    lang: "zh-CN",
    author: "MSQY",
  },
  nav: {
    items: [
      { label: "主页", href: "/" },
      { label: "归档", href: "/archives/" },
      { label: "友链", href: "/links/" },
      { label: "关于", href: "/about/" },
    ],
  },
  theme: {
    accentColor: "#0A59F7",
    darkAccentColor: "#317AF7",
    fontFamily:
      "'HarmonyOS Sans SC', -apple-system, BlinkMacSystemFont, 'PingFang SC', 'Microsoft YaHei', sans-serif",
    fontCdn: {
      regular:
        "https://cdn.jsdelivr.net/npm/harmonyos-sans-sc-webfont-splitted@1.1.0/dist/Regular.css",
      bold: "https://cdn.jsdelivr.net/npm/harmonyos-sans-sc-webfont-splitted@1.1.0/dist/Bold.css",
    },
  },
  home: {
    hero: {
      enabled: true,
      title: "MSQY",
      subtitle: "把复杂的想法，做成简单好用的东西。",
      image: null,
      html: null,
    },
    featuredTitle: "最新文章",
    featuredCount: 4,
    moreTitle: "更多文章",
    moreCount: 6,
  },
  footer: {
    copyright: "© 2026 MSQY. 保留所有权利。",
    links: [
      { label: "归档", href: "/archives/" },
      { label: "RSS", href: "/rss.xml" },
    ],
  },
};
