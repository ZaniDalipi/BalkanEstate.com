/** The inbox's badge colours for an inquiry's status and type. */

export const inquiryStatusBadge = (status: string) => {
  switch (status) {
    case 'new': return 'bg-blue-100 text-blue-800';
    case 'read': return 'bg-yellow-100 text-yellow-800';
    case 'replied': return 'bg-green-100 text-green-800';
    case 'archived': return 'bg-gray-100 text-gray-800';
    default: return 'bg-gray-100 text-gray-800';
  }
};

export const inquiryTypeBadge = (type: string) => {
  switch (type) {
    case 'property': return 'bg-purple-100 text-purple-800';
    case 'agent': return 'bg-indigo-100 text-indigo-800';
    case 'area_search': return 'bg-teal-100 text-teal-800';
    default: return 'bg-gray-100 text-gray-800';
  }
};

/** The page request: 20 a page, with the filters that are set. */
export const inquiryPageParams = (page: number, f: { type: string; status: string; search: string }) =>
  new URLSearchParams({
    page: page.toString(),
    limit: '20',
    ...(f.type !== 'all' && { type: f.type }),
    ...(f.status !== 'all' && { status: f.status }),
    ...(f.search && { search: f.search }),
  });
