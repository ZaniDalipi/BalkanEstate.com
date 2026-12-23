/** A city panel, validated and ready to render. */
export interface ShowcaseCity {
    id: string;
    city: string;
    country: string;
    /** Sent to the search page as the location query. */
    searchQuery: string;
    imageUrl: string;
    /** Attribution line, e.g. "Photo by Jane Doe on Unsplash". Absent means none was given. */
    imageCredit?: string;
}
