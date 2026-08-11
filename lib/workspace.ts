export type CompanyProfile = {
  id: string;
  sourceUrl: string;
  name: string;
  shortName: string;
  headline: string;
  subheading: string;
  phone: string;
  email: string;
  primaryColor: string;
  serviceArea: string;
  hours: string;
  services: string[];
  greeting: string;
};

export type Lead = {
  id: string;
  name: string;
  initials: string;
  request: string;
  suburb: string;
  fit: "Strong fit" | "Possible fit";
  score: number;
  channel: "AI chat" | "AI phone";
  time: string;
  booking: string;
  summary: string;
};

export type CompanyRecord = {
  key: string;
  profile: CompanyProfile;
  published: CompanyProfile;
  isLive: boolean;
  leadCount: number;
  updatedAt: string;
  publishedAt: string | null;
};

export type WorkspaceSnapshot = {
  companies: CompanyRecord[];
  company: CompanyRecord;
  leads: Lead[];
};

export const starterProfile: CompanyProfile = {
  id: "harbour-pine-plumbing",
  sourceUrl: "https://harbourandpine.example.com.au",
  name: "Harbour & Pine Plumbing",
  shortName: "H&P",
  headline: "Sydney plumbing, without the runaround.",
  subheading:
    "Straight answers, tidy workmanship and licensed plumbers across Parramatta and Sydney's inner west.",
  phone: "(02) 9XXX XXXX",
  email: "hello@harbourandpine.com.au",
  primaryColor: "#075e62",
  serviceArea: "Parramatta, Inner West and surrounding suburbs",
  hours: "Mon-Fri 7am-6pm, emergency support 24/7",
  services: ["Emergency plumbing", "Blocked drains", "Hot water systems"],
  greeting:
    "G'day, you've reached Harbour & Pine's AI receptionist. I can help work out what you need and find a suitable appointment.",
};

export const initialLeads: Lead[] = [
  {
    id: "L-1042",
    name: "Amelia Hart",
    initials: "AH",
    request: "Burst pipe",
    suburb: "Westmead",
    fit: "Strong fit",
    score: 96,
    channel: "AI phone",
    time: "10:42am",
    booking: "Today, 2:30pm",
    summary:
      "Residential burst pipe. Water is isolated and the customer is available this afternoon.",
  },
  {
    id: "L-1041",
    name: "Noah Chen",
    initials: "NC",
    request: "Hot water repair",
    suburb: "Newington",
    fit: "Strong fit",
    score: 88,
    channel: "AI chat",
    time: "9:18am",
    booking: "Tomorrow, 9:00am",
    summary:
      "Gas hot water system is producing lukewarm water. No leak or immediate safety concern reported.",
  },
  {
    id: "L-1040",
    name: "Sienna Brooks",
    initials: "SB",
    request: "Bathroom renovation",
    suburb: "Ryde",
    fit: "Possible fit",
    score: 64,
    channel: "AI chat",
    time: "Yesterday",
    booking: "Callback requested",
    summary:
      "Early-stage renovation enquiry outside the standard service area. Human review recommended.",
  },
];

export function duplicateProfile(profile: CompanyProfile): CompanyProfile {
  return {
    ...profile,
    id: `${profile.id}-copy`,
    name: `${profile.name} copy`,
    services: [...profile.services],
  };
}

export function blankProfile(): CompanyProfile {
  return {
    ...starterProfile,
    id: "new-company-demo",
    sourceUrl: "https://example.com.au",
    name: "New company demo",
    shortName: "NC",
    headline: "Reliable local help, without the runaround.",
    email: "hello@example.com.au",
    services: ["Primary service", "Second service", "Third service"],
    greeting:
      "Hello, you've reached our AI receptionist. I can help work out what you need and find a suitable demonstration appointment.",
  };
}
