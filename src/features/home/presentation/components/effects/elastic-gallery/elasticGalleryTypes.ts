/**
 * One panel of the gallery. Purely what the panel needs to paint itself —
 * where the data came from (database, props, a test) is the caller's business.
 */
export interface ElasticGalleryItem {
    /** Stable identity. Drives the active panel and the React key. */
    id: string;
    /** Large label, shown horizontally when active and vertically when not. */
    title: string;
    /** Small pill above the title. */
    subtitle?: string;
    imageUrl: string;
    /** Responsive candidates; paired with `imageSizes`. */
    imageSrcSet?: string;
    /** Slot width while this panel is the expanded one. */
    imageSizes?: string;
    /**
     * Slot width while this panel is a collapsed sliver — a fraction of the
     * expanded one, so five of the six panels are fetched at a fraction of the
     * bytes.
     *
     * Declaring the expanded width for every panel is what made the gallery
     * slow to appear: a collapsed panel is roughly a quarter the width of the
     * expanded one, and the browser has no way to know that from the layout, so
     * it downloaded six full-size photos to paint one full-size panel and five
     * slivers. Expanding a panel then re-picks against the wider slot and
     * fetches the larger candidate — a moment of softness under a 700ms width
     * animation, paid once per panel, in exchange for a first paint that is
     * several times lighter.
     *
     * Omitted, the panel keeps `imageSizes` at both sizes and nothing re-fetches.
     */
    imageSizesCollapsed?: string;
    /** Low-quality placeholder painted behind the photo while it loads. */
    placeholderUrl?: string;
    alt: string;
    /** Photo attribution, e.g. "Photo by Jane Doe on Unsplash". Shown as a small caption when present. */
    credit?: string;
}

/** A button offered on the expanded panel. */
export interface ElasticGalleryAction {
    id: string;
    label: string;
    onSelect: (item: ElasticGalleryItem) => void;
    /** `primary` is solid, `secondary` is glass over the photo. */
    variant?: 'primary' | 'secondary';
}

export interface ElasticGalleryProps {
    items: ElasticGalleryItem[];
    /** Buttons rendered on whichever panel is expanded. */
    actions: ElasticGalleryAction[];
    /**
     * `id` of the action a click on an *already expanded* panel runs, so the
     * photo itself is clickable and not only the buttons on it. Omitted, a
     * click on the expanded panel does nothing — expanding stays the only
     * thing a panel click ever does.
     */
    defaultActionId?: string;
    /** Accessible name for the group, e.g. "Explore cities". */
    label: string;
    /**
     * The gallery is above the fold and its photos are the page's largest
     * paint.
     *
     * Set it and the panels load eagerly, the first one — the panel that starts
     * expanded — at high fetch priority and the slivers behind it at low, so
     * the photo a visitor is actually looking at gets the connection first.
     * Left unset, every panel is lazy, which is right for a gallery further
     * down a page and wrong for one in a hero: a lazy image waits for layout
     * and is fetched at low priority, which is exactly the delay a visitor
     * reads as "the pictures take a while to show up".
     */
    priority?: boolean;
    className?: string;
}
