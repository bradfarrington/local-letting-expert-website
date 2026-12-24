// Business details used across the site. Change them here, once.

export const site = {
  name: 'Local Letting Expert',
  legalName: 'Local Letting Expert Ltd',
  companyNo: '16263095',
  owner: 'Laura Lockington',
  url: 'https://locallettingexpert.com',
  phone: '07900 981 661',
  phoneHref: 'tel:+447900981661',
  email: 'info@locallettingexpert.com',
  area: 'Tamworth',
  strapline: 'Fully managed lettings across Tamworth and the surrounding area.',
  /**
   * Hidden while Laura moves office (21 Dec 2026): no address, map or postal
   * details anywhere on the site. Put the new address below, then set true.
   */
  showAddress: false,
  address: {
    lines: ['19 Kepler', 'Lichfield Road Industrial Estate', 'Tamworth'],
    postcode: 'B79 7XE',
    lat: 52.644686,
    lng: -1.717074,
  },
  /** Alto's PropertyFile: tenants report repairs and landlords follow them (confirmed by Laura, 21 Dec 2026) */
  maintenancePortal: 'https://completed.propertyfile.co.uk/',
  /** from her Google Business Profile */
  hours: [
    { days: 'Monday to Friday', time: '9am to 5:30pm' },
    { days: 'Saturday', time: '9am to 1pm' },
    { days: 'Sunday', time: 'Closed' },
  ],
};

export const osmEmbed = (lat: number, lng: number, dLng = 0.012, dLat = 0.006) => ({
  src: `https://www.openstreetmap.org/export/embed.html?bbox=${lng - dLng},${lat - dLat},${lng + dLng},${lat + dLat}&layer=mapnik&marker=${lat},${lng}`,
  link: `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=16/${lat}/${lng}`,
});

// Paths match the live WordPress site so existing links and rankings carry over.
export const mainNav = [
  { label: 'Properties', href: '/properties/' },
  { label: 'Landlords', href: '/landlords/' },
  { label: 'Tenants', href: '/tenants/' },
  { label: 'About', href: '/about/' },
];

export const contactHref = '/contact-us/';

// Letting agents must publish their fees, redress scheme and client money protection.
export const companyLinks = [
  { label: 'Landlord fees', href: '/landlord-fees/' },
  { label: 'Tenant fees', href: '/tenant-fees/' },
  { label: 'Complaints procedure', href: '/complaints-procedure/' },
];

// TODO (Laura): fill these in. Pages show a visible "to confirm" marker until they are set.
export const compliance = {
  /** e.g. 'The Property Ombudsman' or 'Property Redress Scheme' */
  redressScheme: 'The Property Ombudsman',
  redressMembershipNo: '',
  redressUrl: 'https://www.tpos.co.uk/',
  /** e.g. 'Propertymark Client Money Protection', 'Safeagent', 'ARLA' */
  /** National Trading Standards property agent checker lists "CM Protect" (24 Dec 2026) */
  cmpScheme: 'Client Money Protect',
  /** Client Money Protect agent search (24 Dec 2026) */
  cmpMembershipNo: 'CMP015115',
  /** e.g. 'Deposit Protection Service (DPS)', 'mydeposits', 'TDS' */
  /** from her Letting Agency Agreement v1.0 ("Deposit Protection Scheme (DPS) custodial scheme"), 24 Dec 2026 */
  depositScheme: 'Deposit Protection Service (DPS)',
};
