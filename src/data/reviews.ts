// Laura's reviews, shown in the reviews slider (src/components/Reviews.astro)
// and the homepage strip. Updated by hand: copy new reviews from her Google
// Business Profile, newest first. Use real reviews only, word for word
// (line breaks kept as \n). Names are first name and surname initial.
// Left out: the 7 star-only reviews, which have no text (24 Dec 2026).

export const googleRating = {
  /** as shown on her Google Business Profile; update with the reviews */
  rating: 5.0,
  checked: '2026-12-24',
  /** her Google Business Profile (opens Google with her reviews) */
  url: 'https://share.google/utEYeuIUapKuWygxE',
};

export interface Review {
  name: string;
  /** word for word */
  text: string;
  /** 1–5 */
  rating: number;
  /** month and year, e.g. "November 2026" (Google shows "3 weeks ago": convert it) */
  date?: string;
  /** optional, e.g. "First-time landlord" */
  detail?: string;
  source: 'Google' | 'Website';
}

export const reviews: Review[] = [
  {
    name: 'Shane D.',
    text: 'What can i say?\nWell Laura, she was polite and patient with everything, we has a difficult time not because of here because i a third party but sue explained everything to the landlord and they was quite understanding! I really would say without her i wouldn’t have got the place i wanted, if you need anything or a agent from local letting experts, your best bet is to request her\nThe estate agents was a 10/10 but her well she is definitely Irreplaceable',
    rating: 5,
    date: 'December 2026',
    source: 'Google',
  },
  {
    name: 'Aldridge M.',
    text: 'A special thank you to Laura for her professionalism, excellent communication and willingness to help. She kept us informed at every stage and made what can sometimes be a stressful process feel so much easier.⭐️⭐️⭐️⭐️⭐️',
    rating: 5,
    date: 'November 2026',
    source: 'Google',
  },
  {
    name: 'Abbie F.',
    text: 'Laura was so helpful providing house information on the local market. She is thorough and keeps you up to date through the whole process. Couldn’t recommend her more! She so approachable and easy to talk to and put all our worries to rest by keeping us up to date!',
    rating: 5,
    date: 'October 2026',
    source: 'Google',
  },
  {
    name: 'Tariro C.',
    text: 'Laura is an excellent house agent. She provides timely updates on rent payments and ensures housekeeping is handled properly. She’s communicative, organized, and makes the whole process very smooth. Would definitely recommend her services.',
    rating: 5,
    date: 'August 2026',
    source: 'Google',
  },
  {
    name: 'Emma D.',
    text: 'Laura is fantastic, I was so nervous about renting out my cottage. Laura handled everything for me in such a kind, understanding, professional manner. I honestly can’t recommend her enough and send so much thanks……Emma x',
    rating: 5,
    date: 'August 2026',
    source: 'Google',
  },
  {
    name: 'Katie R.',
    text: 'Laura is professional yet friendly, what a lovely lady. Always on hand if I need anything, would definitely recommend 💖',
    rating: 5,
    date: 'August 2026',
    source: 'Google',
  },
  {
    name: 'Claire H.',
    text: 'Went above and beyond to help us before we moved in and if we need anything always at the end of the phone! Always kind and helpful 😊',
    rating: 5,
    date: 'August 2026',
    source: 'Google',
  },
  {
    name: 'Eduards C.',
    text: 'Very kind and supporting.',
    rating: 5,
    date: 'August 2026',
    source: 'Google',
  },
  {
    name: 'Chlo T.',
    text: 'Laura was amazing! Everything was done quickly and efficiently. Commutation has been great as well!',
    rating: 5,
    date: 'June 2026',
    source: 'Google',
  },
  {
    name: 'Lee S.',
    text: 'Local Letting Expert have been fantastic from start to finish. Friendly, professional, and genuinely helpful — they handled everything smoothly and kept me updated throughout. Their local knowledge really shows, and the whole process was completely stress‑free. Highly recommend to any landlord looking for a reliable, honest letting agent.',
    rating: 5,
    date: 'May 2026',
    source: 'Google',
  },
  {
    name: 'Louiza-Jayne W.',
    text: 'Caring, efficient, friendly, fair, comprehensive and very helpful would recommend to anyone looking for a new home',
    rating: 5,
    date: 'May 2026',
    source: 'Google',
  },
  {
    name: 'Skhumbuzo N.',
    text: 'The process of aquiring the room was done in less than 24 hrs',
    rating: 5,
    date: 'May 2026',
    source: 'Google',
  },
  {
    name: 'D. P.',
    text: 'Very professional and helpful, excellent service',
    rating: 5,
    date: 'May 2026',
    source: 'Google',
  },
  {
    name: 'Rick',
    text: 'Laura was exceptionally helpful in providing an insight to what the housing market is all about. Very knowledgeable. Went through the process step by step to advise the best way forwards when it comes to by-to-lets.',
    rating: 5,
    date: 'April 2026',
    source: 'Google',
  },
  {
    name: 'Elsie-Jess W.',
    text: 'Laura provides an excellent service; she’s attentive, professional and ensures everything is as stress free as possible. We would happily recommend Laura.',
    rating: 5,
    date: 'April 2026',
    source: 'Google',
  },
  {
    name: 'Kimberley O.',
    text: 'I’ve known Laura for a number of years when I first started renting out my home she helped arrange and set everything up. So it was a no brained when she started Local Letting Expert I would want her to help find new tenants and manage my property. From the start Laura has been amazing very thorough and transparent about everything. She has been incredibly helpful in getting the house ready for the new tenants and I can not fault her at all!',
    rating: 5,
    date: 'April 2026',
    source: 'Google',
  },
  {
    name: 'Alex S.',
    text: 'Laura was excellent throughout my moving process, I\'m due to collect my keys tomorrow for my new home, she was a good communicator via phone and text, my viewing was arranged quickly within 24 hours of my interest and we have finalised my move with paperwork yesterday. The whole process was swift. Recommend using Laura and Local Letting Expert.',
    rating: 5,
    date: 'April 2026',
    source: 'Google',
  },
  {
    name: 'Iain B.',
    text: 'From start to finish Laura did everything that was asked of her and more. She went above and beyond, made the whole process for us a breeze and as a landlord I have total confidence in this company and would highly recommend',
    rating: 5,
    date: 'January 2026',
    source: 'Google',
  },
  {
    name: 'Victoria C.',
    text: 'I’ve been really impressed with Laura from Local Lettings Expert. She’s done a fantastic job letting my properties. Laura is professional, proactive, and always easy to deal with. Laura provides excellent customer service, keeps me updated throughout the process, and always finds great tenants quickly.\n\nHer attention to detail and commitment to delivering real value make her stand out from other agents I’ve worked with. I wouldn’t hesitate to recommend Laura and the team at Local Lettings Expert to any landlord looking for a reliable and efficient letting service.',
    rating: 5,
    source: 'Google',
  },
  {
    name: 'Finnen A.',
    text: 'Laura has been absolutely fantastic. From a landlord’s perspective, I can say with complete confidence that she is the right person to let your property through. She brings a wealth of knowledge and openly shares her experience, ensuring you\'re well-informed every step of the way. Laura genuinely cares about achieving the best outcome for everyone involved in the process. I would highly recommend her as your local letting expert.',
    rating: 5,
    source: 'Google',
  },
  {
    name: 'Lizzie H.',
    text: '⭐️⭐️⭐️⭐️⭐️\nPhenomenal from start to finish!\n\nI have had the pleasure of working with Laura across multiple property journeys—renting out a home, finding a rented property and selling our own—and each time she has been nothing short of exceptional. Her eye for detail is impeccable, her dedication to clients is unwavering, and she consistently goes above and beyond to make the process smooth, stress-free, and successful.\n\nLaura combines professionalism with genuine care, making you feel supported and prioritised every step of the way. She’s not just an estate agent—she’s a powerhouse of precision, kindness, and results. We wouldn’t hesitate to recommend her to anyone looking for outstanding service.',
    rating: 5,
    source: 'Google',
  },
  {
    name: 'Jaide A.',
    text: 'Been with Laura for a good few years now, Shes always been very well at communicating everything relevant to me in regards to tenency related information cannot fault her on that. She keeps me in the know and has always supported me through out.\nWould definitely recommend her with assisting you through your moving journey.',
    rating: 5,
    source: 'Google',
  },
  {
    name: 'Stephen F.',
    text: 'My dealings with this company have been through the agent Laura. She is an asset to this company. I\'ve found the whole process from start to finish much less stressful than other property agents I\'ve dealt with over the last few months. Beyond helpful, I have been walked through the process effortlessly. considering I suffer with stress she has been a godsend.',
    rating: 5,
    source: 'Google',
  },
  {
    name: 'Karl C.',
    text: 'Laura is a brilliant agent that listens to your needs, understands your situation and delivers on every level. Kept fully up to date through the process and couldn’t fault her one bit and she certainly lives up to her name and answered any questions I had without hesitation that’s when you know an agent loves and is the best at what they do!',
    rating: 5,
    source: 'Google',
  },
  {
    name: 'Maria Z.',
    text: 'After being unsure on how to let my property out\nLaura‘s help was amazing ,\nHer knowledge in the letting business was so professional and helpful and reassuring to me ,\nGuiding me every step of the way and finding me the most perfect tenants would most definitely use again',
    rating: 5,
    source: 'Google',
  },
  {
    name: 'Georgia A.',
    text: 'Had a great experience with local letting experts. Nothing bad to say. Thank you for the great start onto the property ladder and excepting me as a single parent as I know a lot of landlords don’t. Great communication and always friendly on inspections and get problems sorted fast.\nThank you',
    rating: 5,
    source: 'Google',
  },
  {
    name: 'Debbie W.',
    text: 'So easy and no stress, Laura kept me updated with everything, from viewings to finding the most suitable tenant, always at the end of the phone if ever needed , highly recommended Laura.',
    rating: 5,
    source: 'Google',
  },
  {
    name: 'Helen R.',
    text: 'Laura understood my needs when looking for the right tenant, very professional and knowledgeable. Excellent service throughout and would highly recommend.',
    rating: 5,
    source: 'Google',
  },
  {
    name: 'Arran H.',
    text: 'Highly recommend, polite and prompt with responses. Smooth and quick process from start to finish. Will be using Laura again if I happen to move.',
    rating: 5,
    source: 'Google',
  },
  {
    name: 'Jonathan D.',
    text: 'Laura has been involved in my rental property for several years,I have found her very professional,helpful and full of good advice!',
    rating: 5,
    source: 'Google',
  },
  {
    name: 'Liudmyla Z.',
    text: 'This is one of the best agencies I know in Tamworth. They respond quickly to requests, are always helpful, and always offer advice.\nI highly recommend them!',
    rating: 5,
    source: 'Google',
  },
  {
    name: 'AJ',
    text: 'Laura has been really good with securing us a rental! Upfront and honest would definitely recommend',
    rating: 5,
    source: 'Google',
  },
  {
    name: 'Hannah B.',
    text: 'Always had excellent communication from Laura, nothing is too much trouble. Would highly recommend.',
    rating: 5,
    source: 'Google',
  },
  {
    name: 'Tina M.',
    text: 'Laura is professional and also personable. Very dedicated in giving the best service for your needs. Highly recommend.',
    rating: 5,
    source: 'Google',
  },
  {
    name: 'Kyle R.',
    text: 'Can’t recommend Laura enough, brilliant & professional at what she does, always keeps me informed and upto date, very knowledgeable and has helped me out greatly with legalities in the past.',
    rating: 5,
    source: 'Google',
  },
  {
    name: 'Ravi M.',
    text: 'Laura is knowledgeable about the area, very responsive, and it was an absolute pleasure working with her.',
    rating: 5,
    source: 'Google',
  },
  {
    name: 'Chloe W.',
    text: 'Such an amazing women , amazing at her job . Supports you in anyway that she can .',
    rating: 5,
    source: 'Google',
  },
  {
    name: 'Paul B.',
    text: 'Great to work with an experienced Letting Agency who go the extra mile.',
    rating: 5,
    source: 'Google',
  },
  {
    name: 'Alan T.',
    text: 'A very professional and reliable service would highly recommend',
    rating: 5,
    source: 'Google',
  },
  {
    name: 'Katie H.',
    text: 'Absolutely brilliant - amazing service!!!',
    rating: 5,
    source: 'Google',
  },
  {
    name: 'Christian A.',
    text: 'Brilliant service, highly recommend! ✌🏽',
    rating: 5,
    source: 'Google',
  },
  {
    name: 'Harry K.',
    text: 'Fantastic experience. Highly recommend',
    rating: 5,
    source: 'Google',
  },
  {
    name: 'Paul D.',
    text: 'Excellent professional service.',
    rating: 5,
    source: 'Google',
  },
];
