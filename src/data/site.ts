// Business details used across the site. Change them here, once.

export const site = {
  name: 'Local Letting Expert',
  legalName: 'Local Letting Expert Ltd',
  companyNo: '16263095',
  owner: 'Laura Lockington',
  url: 'https://locallettingexpert.com',
  phone: '07383 867 588',
  phoneHref: 'tel:+447383867588',
  email: 'info@locallettingexpert.com',
  area: 'Tamworth',
  strapline: 'Fully managed lettings across Tamworth and the surrounding area.',
  address: {
    lines: ['19 Kepler', 'Lichfield Road Industrial Estate', 'Tamworth'],
    postcode: 'B79 7XE',
    lat: 52.644686,
    lng: -1.717074,
  },
  // TODO (Laura): link to the tenant maintenance portal (Fixflo or similar)
  maintenancePortal: '',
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

// TODO (Laura): fees, redress scheme and CMP details are a legal requirement for letting agents.
export const companyLinks = [
  { label: 'Landlord fees', href: '/landlord-fees/' },
  { label: 'Agency agreement', href: '/agency-agreement/' },
  { label: 'Complaints procedure', href: '/complaints-procedure/' },
];
