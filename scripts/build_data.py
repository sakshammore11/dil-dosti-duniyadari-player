import json, re
from pathlib import Path

ROOT = Path('/Users/sakshammore/.gemini/antigravity/scratch/dil-dosti-duniyadari-player')
raw = json.loads((ROOT / 'data' / 'raw_videos.json').read_text(encoding='utf-8'))

SPECIFIC_SUMMARIES = {
    1: ("Reshma's Unique Train Journey", "Reshma boards a train to Mumbai carrying her hopes and a sudden life turn, setting off the chain of events that brings her to Mazghar and the five roommates."),
    14: ("Will Reshma Survive?", "Panic and chaos erupt at Mazghar as the roommates worry about Reshma's wellbeing, leading to emotional moments and classic roommate misunderstandings."),
    17: ("Eye Contact in the Bathroom — Love?", "A hilarious bathroom mix-up sparks awkwardness and teasing among the Mazghar gang about who might be falling in love."),
    21: ("They Tricked Baba!", "The roommates team up to pull off a clever deception to keep Baba from discovering what's really going on inside Mazghar."),
    42: ("Sunny Day, So Named 'Leone'", "A funny naming misunderstanding around 'Sunny' spirals into comedy at Mazghar."),
    43: ("Love You Baccha!", "Affection, teasing, and Pushkaraj/Anna's trademark antics bring warmth and laughter to the apartment."),
    47: ("For Everyone Who Wakes Up Late", "A relatable morning-routine comedy about late risers at Mazghar trying to get their day together."),
    50: ("The Dough Turned to Water — Boys Take the Cooking Challenge", "The boys accept a kitchen challenge to cook on their own, with chaotic and hilarious results."),
    52: ("A Runaway Married Couple Arrives at Mazghar", "A runaway newlywed couple unexpectedly shows up at Mazghar, turning the roommates' peaceful routine upside down."),
    53: ("Roommates Fed Up With the Couple", "The Mazghar gang grows increasingly exasperated trying to manage the runaway couple staying in their flat."),
    61: ("This Is What Friendship Looks Like", "Through thick and thin, the six friends prove why their bond at Mazghar is unbreakable."),
    68: ("Bolya Jagatjanani Bolya!", "Dramatic declarations and witty banter take over Mazghar in this lively comedy episode."),
    72: ("Who's Smoking in the House? — Cigarette Comedy", "Suspicion falls on everyone in Mazghar as the gang tries to figure out who has been secretly smoking."),
    84: ("Kaivalya Becomes Sujay's Bodyguard", "Kaivalya takes on the self-appointed role of Sujay's personal bodyguard, leading to over-the-top comedy."),
    99: ("Who Is the Prettiest Girl in Mazghar?", "A playful debate over who is the prettiest girl in Mazghar sparks teasing, vanity, and laughs."),
    105: ("Reshma's Sister Reva Arrives", "Reshma's sister Reva visits Mazghar, bringing new energy, surprises, and fresh dynamics to the household."),
    109: ("Mom's Surprise Visit Reveals Many Secrets", "An unexpected visit from mom puts the roommates on edge as hidden secrets start spilling out."),
    112: ("Reshma Feels Uncomfortable", "An awkward situation leaves Reshma uncomfortable, prompting her friends to step in and support her."),
    132: ("Out of Gas — Roasting Papad on an Iron!", "When the cooking gas runs out, the resourceful Mazghar roommates improvise by roasting papad on a clothes iron."),
    250: ("Ashu Becomes Santa Claus for Ana", "In a heartwarming holiday-themed episode, Ashu (Anna) dresses up as Santa Claus to bring joy to Ana."),
    257: ("Whatever Happened Between the Two Turned Out Great", "Lalit and Swanandi's track takes a sweet, positive turn, leaving everyone smiling."),
    283: ("One-Sided Love", "Emotions run high as Reshma, Kaivalya, and Meenal navigate the complexities of unrequited feelings."),
}

ARCS = [
    (1, 30, "Arrival at Mazghar", "Six strangers from different walks of life—Sujay, Kaivalya, Anna, Meenal, Reshma, and Pari—come together in Mumbai's Mazghar flat and form an unlikely family."),
    (31, 80, "Roommate Chaos & Rent", "Everyday Mazghar life: splitting chores, dodging rent trouble, quirky neighbors, and hilarious schemes as the six friends settle into Mumbai."),
    (81, 150, "Careers, Guests & Pranks", "Job hunts, audition struggles, surprise family visits, and elaborate pranks test the roommates' patience and deepen their bond."),
    (151, 225, "Changing Dynamics & Feelings", "Career crossroads and unspoken feelings begin to surface at Mazghar, blending classic sitcom humor with heartfelt drama."),
    (226, 300, "Milestones & The Farewell Arc", "New relationships, big life decisions, and bittersweet moments as the Mazghar gang approaches their final chapter together."),
]

def get_arc(ep_num):
    for start, end, name, desc in ARCS:
        if start <= ep_num <= end:
            return name, desc
    return "Mazghar Chronicles", "Life, friendship, and comedy at Mazghar."

ep_map = {}
for v in raw:
    m = re.search(r'(?:EP|Ep|ep)\s*[-]?\s*(\d+)', v['title'])
    if not m:
        continue
    ep = int(m.group(1))
    has_marathi = any('\u0900' <= c <= '\u097f' for c in v['title'])
    if ep not in ep_map:
        ep_map[ep] = v
    else:
        prev_marathi = any('\u0900' <= c <= '\u097f' for c in ep_map[ep]['title'])
        if has_marathi and not prev_marathi:
            ep_map[ep] = v

episodes = []
for ep in sorted(ep_map):
    v = ep_map[ep]
    arc_name, arc_desc = get_arc(ep)
    if ep in SPECIFIC_SUMMARIES:
        short_title, summary = SPECIFIC_SUMMARIES[ep]
    else:
        short_title = f"Episode {ep} — {arc_name}"
        summary = f"Part of the '{arc_name}' chapter: {arc_desc}"
    episodes.append({
        "episode": ep,
        "videoId": v["videoId"],
        "youtubeUrl": f"https://www.youtube.com/watch?v={v['videoId']}",
        "duration": v.get("duration") or "~21m",
        "title": short_title,
        "rawTitle": v["title"],
        "arc": arc_name,
        "summary": summary,
        "hasSpecificSummary": ep in SPECIFIC_SUMMARIES,
    })

(ROOT / 'data' / 'episodes.json').write_text(json.dumps(episodes, ensure_ascii=False, indent=2), encoding='utf-8')
(ROOT / 'data' / 'episodes.js').write_text(
    "window.EPISODES_DATA = " + json.dumps(episodes, ensure_ascii=False) + ";\n",
    encoding='utf-8'
)
print(f"Built {len(episodes)} episodes (Ep {episodes[0]['episode']} to Ep {episodes[-1]['episode']})")
