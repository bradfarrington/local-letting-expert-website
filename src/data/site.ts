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
};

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
