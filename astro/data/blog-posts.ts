/**
 * Blog post catalogue: the single list the /blog index renders from.
 *
 * Each post's page lives at astro/pages/blog/<slug>.astro. When you add a
 * post, add it here too (blog-posts.test.ts fails if a page has no entry, or
 * an entry has no page), pick its topic, and set `featured` (its position) if it belongs in
 * "Start here" at the top of the index.
 */

export type BlogTopicId = "rule-basics" | "planning" | "accuracy";

export interface BlogTopic {
  id: BlogTopicId;
  /** Heading on the index, and the label of the topic's jump link. */
  label: string;
  /** Short label for the jump-link chips on phones. */
  shortLabel: string;
  /** One line under the heading saying what the topic's posts cover. */
  blurb: string;
}

export interface BlogPost {
  slug: string;
  title: string;
  excerpt: string;
  /** Publication date, YYYY-MM-DD. Matches the date on the post's page. */
  date: string;
  readMinutes: number;
  topic: BlogTopicId;
  /**
   * Position in "Start here" at the top of the index (1 = first). Leave it
   * out for posts that aren't featured; keep it to two or three posts.
   */
  featured?: number;
}

/** Topics in the order they appear on the index. */
export const BLOG_TOPICS: BlogTopic[] = [
  {
    id: "rule-basics",
    label: "How the 90/180 rule works",
    shortLabel: "The 90/180 rule",
    blurb: "The rolling window, which days count, and when days come back.",
  },
  {
    id: "planning",
    label: "Planning your trips",
    shortLabel: "Planning",
    blurb:
      "Travelling as a couple, other countries' 90/180 counters, and what happens if you get it wrong.",
  },
  {
    id: "accuracy",
    label: "Calculators & accuracy",
    shortLabel: "Accuracy",
    blurb:
      "Why tools disagree, what to do when the EES disagrees with you, whether chatbots can do the maths, and where our data comes from.",
  },
];

export const BLOG_POSTS: BlogPost[] = [
  {
    slug: "the-schengen-90-180-rolling-window",
    title: "The Schengen 90/180 Rolling Window",
    excerpt:
      "The Schengen rule uses a rolling, often-misunderstood 180-day window. We walk through five scenarios, from simple to complex, to show how it works.",
    date: "2026-06-08",
    readMinutes: 10,
    topic: "rule-basics",
    featured: 1,
  },
  {
    slug: "when-does-schengen-reset",
    title: "When Does Your Schengen Allowance Reset?",
    excerpt:
      "Your Schengen days come back one at a time as they age out of a rolling window. What that means for when you can go back, and the one date that's always safe.",
    date: "2026-09-09",
    readMinutes: 5,
    topic: "rule-basics",
  },
  {
    slug: "does-your-entry-day-count-as-a-schengen-day",
    title: "Does Your Entry Day Count as a Schengen Day? Yes, yes it does.",
    excerpt:
      "Both your entry day and your exit day count as full Schengen days, regardless of what time you cross the border. How that adds up across trips, and how the timing of a crossing changes your count.",
    date: "2026-04-21",
    readMinutes: 3,
    topic: "rule-basics",
  },
  {
    slug: "schengen-overstay-consequences",
    title: "What Actually Happens If You Overstay Your Schengen Allowance",
    excerpt:
      "A one-day overstay and a one-month overstay are treated differently. The penalties by country, what the EES records, and what to do if you've miscounted.",
    date: "2026-11-03",
    readMinutes: 9,
    topic: "planning",
    featured: 2,
  },
  {
    slug: "which-countries-use-the-90-180-rule",
    title: "Which Countries Use the 90/180 Rule? (It's Not Just Schengen)",
    excerpt:
      "Leaving the Schengen Area stops your Schengen clock, but the country you go to may start one of its own. The European countries that run a separate 90/180 counter, and the ones that don't.",
    date: "2026-10-21",
    readMinutes: 7,
    topic: "planning",
  },
  {
    slug: "why-the-schengen-shuffle-comes-up-a-day-short",
    title: "90 Days In, 90 Days Out: Why the Schengen Shuffle Comes Up a Day Short",
    excerpt:
      "If the country you wait in also runs a 90/180 rule, the border day counts in both places and leaves you one day short. Covering it takes a short trip to a third country.",
    date: "2026-12-02",
    readMinutes: 7,
    topic: "planning",
  },
  {
    slug: "schengen-calculator-couples",
    title:
      "How to Track Schengen Days When You and Your Partner Have Different Dates of Travel",
    excerpt:
      "Most Schengen calculators assume one traveler. How to track two people with different entry and exit dates, from a couple who spent 20 months doing it.",
    date: "2026-08-26",
    readMinutes: 8,
    topic: "planning",
  },
  {
    slug: "ees-says-your-trip-is-not-ok",
    title:
      "EES Says Your Trip Is NOT OK? How to Find Out Who's Right",
    excerpt:
      "The EU's official stay check can be wrong. Work out whose count is off, gather proof, and get your EES record corrected.",
    date: "2026-11-19",
    readMinutes: 8,
    topic: "accuracy",
    featured: 3,
  },
  {
    slug: "can-you-trust-ai-chatbots-with-schengen-math",
    title: "Can You Trust an AI Chatbot With Schengen Math?",
    excerpt:
      "We asked the free versions of Claude, ChatGPT, and Gemini 20 Schengen questions. Claude got all 20 right. The other two missed 21 of 40.",
    date: "2026-10-07",
    readMinutes: 6,
    topic: "accuracy",
  },
  {
    slug: "how-we-source-and-verify-visa-data",
    title: "How We Source and Verify Our Visa Data",
    excerpt:
      "Every stay-limit rule traces back to a specific government regulation. Where our data comes from, how often we check it, and how we handle rule changes.",
    date: "2026-09-10",
    readMinutes: 4,
    topic: "accuracy",
  },
  {
    slug: "why-schengen-calculators-give-different-results",
    title:
      "Why Schengen Calculators Give Different Results And How to Know Which One Is Right",
    excerpt:
      "Two Schengen calculators can give the same dates different answers. Why tools disagree, how to test one, and which result to trust.",
    date: "2026-04-07",
    readMinutes: 5,
    topic: "accuracy",
  },
  {
    slug: "schengen-remaining-days-vs-maximum-stay",
    title:
      "EES Shows Fewer Schengen Days Than You Expected? Remaining Days and Maximum Stay Are Different Numbers",
    excerpt:
      "In the Schengen Area, remaining days and maximum stay are two different numbers. Why a border officer can tell you that you have 7 days left while you can legally stay until late January, and how to tell which number you're looking at.",
    date: "2026-12-18",
    readMinutes: 6,
    topic: "accuracy",
  },
];

/** Newest first. */
export function byNewest(a: BlogPost, b: BlogPost): number {
  return b.date.localeCompare(a.date);
}

/** "November 3, 2026", matching the dates printed on the post pages. */
export function formatPostDate(date: string): string {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
}
