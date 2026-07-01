export const analysisData = {
  totalReviews: 927,
  discoveryReviews: 284,
  sources: ["Play Store", "App Store"],
  themes: [
    {
      name: "Mood & Context Mismatch",
      count: 6,
      percentage: 26,
      color: "#1DB954",
      quotes: [
        "The recommendations never match my mood. When I'm working out it plays slow songs, when I want to chill it plays energetic stuff. Context doesn't exist for Spotify.",
        "Sometimes I want music that matches how I'm feeling right now — not what I felt last month. There's no way to tell Spotify what mood I'm in today.",
        "The For You playlists play exact same music regardless of whether I'm working, running, or at a pool party."
      ]
    },
    {
      name: "Algorithm Distrust",
      count: 5,
      percentage: 22,
      color: "#a78bfa",
      quotes: [
        "I play the same playlist every single day because every time I try something new on Spotify it's completely off. The algorithm doesn't understand me at all.",
        "After my subscription lapsed, suggestions and algorithm stopped working. Not satisfied with song suggestions at all.",
        "Spotify knows I love indie music but keeps pushing mainstream pop. It recommends what's trending, not what I actually like."
      ]
    },
    {
      name: "Repetitive / Stuck in Loop",
      count: 4,
      percentage: 17,
      color: "#f87171",
      quotes: [
        "I keep hearing the same 30 songs on shuffle even though I have 500 liked songs. The algorithm completely ignores most of my library.",
        "I have 300 liked songs but Spotify plays the same 20 on repeat. What's the point of liking songs if the algorithm ignores them?",
        "Spotify's shuffle algorithm seems broken. It cycles through maybe 15 songs on repeat every single session."
      ]
    },
    {
      name: "Paywall Blocks Discovery",
      count: 4,
      percentage: 17,
      color: "#fbbf24",
      quotes: [
        "As a free user I can't skip songs or choose what to play. Every time I find something new it forces shuffle. I just go back to my same playlist.",
        "Free users get the worst experience. Can't skip, can't choose songs, can't even hear an album in order. How am I supposed to discover anything?",
        "After I switched from premium to free, discovery became impossible. Forced shuffle means I can't even choose to explore a new album."
      ]
    },
    {
      name: "General Discovery Friction",
      count: 3,
      percentage: 13,
      color: "#38bdf8",
      quotes: [
        "I discover more music through Instagram Reels and YouTube than through Spotify's own discovery features. That's embarrassing for a music app.",
        "Friends keep telling me about amazing artists I've never heard of. Spotify should be doing that job, not my WhatsApp group.",
        "The algorithm is stuck in 2022. It still recommends music based on a phase I went through 2 years ago. My taste has evolved."
      ]
    },
    {
      name: "Cannot Find New Music",
      count: 1,
      percentage: 4,
      color: "#fb923c",
      quotes: [
        "Discover Weekly used to be amazing. Now it just recommends the same artists I already listen to. Where's the actual discovery?",
        "This streaming used to be good. Now you can't find new music in each genre. I'm disappointed."
      ]
    }
  ],
  segments: [
    {
      icon: "🎭",
      name: "The Mood Seeker",
      desc: "Opens Spotify for a feeling, not a specific song. Finds recommendations don't match context — workout, study, wind-down. The core segment for our problem."
    },
    {
      icon: "🔄",
      name: "The Loop Prisoner",
      desc: "Has 200–500 liked songs but hears the same 30 on shuffle. Frustrated the algorithm ignores 80% of their library. Considers switching apps."
    },
    {
      icon: "📉",
      name: "The Disengaged Explorer",
      desc: "Used to explore genres, now just replays safe playlists. The algorithm's misfires scared them off discovery entirely."
    },
    {
      icon: "🎓",
      name: "The Paywall-Blocked Student",
      desc: "Uses Spotify free daily. Wants to discover but hits skip limits and forced shuffle. Loudest in reviews, but the friction is a symptom of the deeper mood problem."
    }
  ],
  pipelineSteps: [
    { num: "01", title: "Ingest", desc: "Scrape Play Store & App Store reviews via google-play-scraper and iTunes RSS API" },
    { num: "02", title: "Filter", desc: "Keyword relevance pass — keep only reviews containing discovery signals" },
    { num: "03", title: "Extract", desc: "Tag each review: theme, JTBD, user segment, emotional intensity" },
    { num: "04", title: "Synthesise", desc: "Aggregate into ranked themes with representative quotes and counts" },
    { num: "05", title: "Surface", desc: "Present insights on dashboard + live classifier for any new review" }
  ]
};

export function classifyReview(text: string): { theme: string; jtbd: string; segment: string } {
  const t = text.toLowerCase();
  if (/mood|vibe|feeling|workout|study|sleep|party|context|energy|chill|focus|running/.test(t)) {
    return {
      theme: "Mood & Context Mismatch",
      jtbd: "Get music that matches what I'm doing right now, not just past history",
      segment: "🎭 Mood Seeker — wants context-aware discovery, not genre loops"
    };
  }
  if (/same song|same 30|same playlist|repeat|over and over|loop|same shuffle|same order|same stuff|same songs/.test(t)) {
    return {
      theme: "Repetitive / Stuck in Loop",
      jtbd: "Hear variety from my library without the algorithm ignoring 80% of it",
      segment: "🔄 Loop Prisoner — trapped in familiar music despite large library"
    };
  }
  if (/paywall|premium|pay\b|subscription|free user|skip limit|can't skip|forced shuffle|6 skip|blocked|can't choose|can't play/.test(t)) {
    return {
      theme: "Paywall Blocks Discovery",
      jtbd: "Explore new music freely without being gated by subscription tier",
      segment: "🎓 Paywall-Blocked Free User — friction is a symptom of deeper mood gap"
    };
  }
  if (/algorithm|recommend|for you|daily mix|discover weekly|suggestion|radio|not relevant|wrong taste|doesn't know/.test(t)) {
    return {
      theme: "Algorithm Distrust",
      jtbd: "Trust that Spotify recommendations actually reflect my real taste",
      segment: "📉 Disengaged User — has given up on algorithmic discovery"
    };
  }
  if (/new music|new artist|discover|explore|variety|find music|fresh|bored|don't know what to listen/.test(t)) {
    return {
      theme: "Cannot Find New Music",
      jtbd: "Be introduced to artists I've never heard without manual searching",
      segment: "🔍 Active Explorer — wants serendipitous discovery, not curated familiarity"
    };
  }
  return {
    theme: "General Discovery Friction",
    jtbd: "Have a music discovery experience that feels personal and effortless",
    segment: "🎵 General Spotify User — experiencing friction in music exploration"
  };
}
