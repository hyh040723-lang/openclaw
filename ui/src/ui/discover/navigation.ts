export const DISCOVER_PRIMARY_TABS = ["chat", "skills", "config"] as const;

export type DiscoverPrimaryTab = (typeof DISCOVER_PRIMARY_TABS)[number];
