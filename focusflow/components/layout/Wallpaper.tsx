/**
 * The dusk wallpaper behind the glass: four slow-drifting blurred light fields
 * plus film grain. Colours come from CSS variables, so it re-tints for light
 * mode and for the Vault without re-rendering. `local` scopes it to a
 * positioned parent (the Vault takeover) instead of the viewport.
 */
export function Wallpaper({ local = false }: { local?: boolean }) {
  return (
    <div aria-hidden className={local ? "wallpaper is-local" : "wallpaper"}>
      <div className="wp-blob wp-1" />
      <div className="wp-blob wp-2" />
      <div className="wp-blob wp-3" />
      <div className="wp-blob wp-4" />
    </div>
  );
}
