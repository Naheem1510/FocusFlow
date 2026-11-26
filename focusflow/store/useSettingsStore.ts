import { create } from "zustand";
import { persist } from "zustand/middleware";

export type AccentKey = "terracotta" | "sage" | "ochre" | "rose" | "iris";
export type Appearance = "dark" | "light" | "system";

/** RGB channel triples, tuned per theme so text on the accent passes WCAG AA
 *  (dark ink on the bright dark-mode tones, white on the deeper light-mode ones).
 *  Keys are kept from the old palette so saved preferences still resolve. */
export const ACCENTS: Record<
  AccentKey,
  { label: string; dark: string; darkHover: string; light: string; lightHover: string }
> = {
  terracotta: { label: "Persimmon", dark: "255 107 61", darkHover: "255 134 96", light: "217 72 28", lightHover: "192 58 18" },
  sage: { label: "Lagoon", dark: "44 212 192", darkHover: "92 224 208", light: "11 127 115", lightHover: "8 106 96" },
  ochre: { label: "Amber", dark: "255 184 61", darkHover: "255 200 102", light: "154 98 0", lightHover: "128 80 0" },
  rose: { label: "Rose", dark: "255 111 145", darkHover: "255 141 168", light: "199 54 91", lightHover: "172 40 74" },
  iris: { label: "Iris", dark: "143 140 255", darkHover: "167 164 255", light: "90 85 224", lightHover: "72 66 200" },
};

interface SettingsState {
  profileName: string;
  plan: string;
  accent: AccentKey;
  appearance: Appearance;
  /** Wallpaper drifts with the pointer / device tilt (iOS-style parallax). */
  wallpaperMotion: boolean;
  requireVaultPin: boolean;
  /**
   * When ON, the Vault persists a long-term identity key on this device so you
   * can receive messages sent while you were offline. Trade-off: it relaxes the
   * Vault's memory-only "Zero Trace" stance. Default ON; toggle any time.
   */
  receiveOfflineMessages: boolean;
  /** Whether the one-time "offline delivery is on" notice has been dismissed. */
  offlineNoticeAck: boolean;
  setProfileName: (name: string) => void;
  setAccent: (accent: AccentKey) => void;
  setAppearance: (appearance: Appearance) => void;
  setWallpaperMotion: (on: boolean) => void;
  setRequireVaultPin: (on: boolean) => void;
  setReceiveOfflineMessages: (on: boolean) => void;
  ackOfflineNotice: () => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      profileName: "",
      plan: "Pro Plan",
      accent: "terracotta",
      appearance: "dark",
      wallpaperMotion: true,
      requireVaultPin: false,
      receiveOfflineMessages: true,
      offlineNoticeAck: false,
      setProfileName: (profileName) => set({ profileName: profileName || "there" }),
      setAccent: (accent) => set({ accent }),
      setAppearance: (appearance) => set({ appearance }),
      setWallpaperMotion: (wallpaperMotion) => set({ wallpaperMotion }),
      setRequireVaultPin: (requireVaultPin) => set({ requireVaultPin }),
      setReceiveOfflineMessages: (receiveOfflineMessages) => set({ receiveOfflineMessages }),
      ackOfflineNotice: () => set({ offlineNoticeAck: true }),
    }),
    { name: "focusflow-settings" },
  ),
);
