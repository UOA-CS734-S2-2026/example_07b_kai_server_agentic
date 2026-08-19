// COMPSCI 734 - Kai Events server, v3 data.
// In memory only, so everything resets whenever the process restarts.
//
// v3 exists because agents ask harder questions than screens do. A feed card
// needs a name and a number. An agent asked "I'm at OGGB and vegetarian,
// anything I can get to in the next 20 minutes?" needs to know what is in the
// food, where it is, and whether it is still going. So v3 adds three things to
// the v2 record: a description, dietary tags, and a start and end time.
//
// Everything v2 served is still served, in the same shape, so the Week 02,
// Week 03 and Week 05 clients run against this server unchanged.

export type User = {
  id: string;
  name: string;
  dept: string;
};

// The dietary vocabulary. A closed set, because a tool that filters on free
// text is a tool that silently returns nothing when someone writes "veggie".
// Real systems have this argument too, and usually lose it.
export const DIETARY_TAGS = ['vegetarian', 'vegan', 'halal', 'gluten-free', 'nut-free'] as const;

export type DietaryTag = (typeof DIETARY_TAGS)[number];

// What is actually stored. Note the absence of isActive, and that the times are
// stored as minute offsets rather than timestamps: see buildEvents below.
type EventSeed = {
  id: string;
  name: string;
  description: string;
  location: string;
  emoji: string;
  portionsLeft: number;
  lat: number;
  lng: number;
  postedById: string;
  dietary: DietaryTag[];
  // Minutes from server start. Negative is in the past.
  startsInMinutes: number;
  endsInMinutes: number;
};

type EventRecord = Omit<EventSeed, 'startsInMinutes' | 'endsInMinutes'> & {
  startTime: string;
  endTime: string;
};

// What the store hands out, and what both REST and GraphQL serve. Named
// KaiEvent rather than Event because Node already has a global Event, and
// because that is what the Flutter client calls it.
export type KaiEvent = EventRecord & { isActive: boolean };

export const DECAY_INTERVAL_MS = 15000;

const USERS: User[] = [
  { id: 'u1', name: 'Priya', dept: 'Engineering' },
  { id: 'u2', name: 'Tama', dept: 'Computer Science' },
  { id: 'u3', name: 'Mei', dept: 'Science' },
  { id: 'u4', name: 'Josh', dept: 'Business School' },
  { id: 'u5', name: 'Aroha', dept: 'Arts' },
  { id: 'u6', name: 'Sam', dept: 'Medical and Health Sciences' },
];

// Fourteen events, spread across dietary needs, campuses and times, because
// every one of those three is a filter an agent has to get right.
//
// Coordinates are approximate University of Auckland positions: close enough
// for a demo map. The first six are the Week 02 server's events, ids, names,
// locations and coordinates unchanged, now with the v3 fields filled in. The
// rest are new, and several of them are deliberately far away: an agent that
// never excludes anything has not demonstrated anything.
const INITIAL_EVENTS: EventSeed[] = [
  {
    id: 'sausage-sizzle',
    name: 'Sausage sizzle',
    description: 'Engineering Revue fundraiser. Pork and beef snags, white bread, onions, sauce.',
    location: 'Engineering courtyard',
    emoji: '🌭',
    portionsLeft: 40,
    lat: -36.8527,
    lng: 174.7666,
    postedById: 'u2',
    dietary: [],
    startsInMinutes: -45,
    endsInMinutes: 240,
  },
  {
    id: 'seminar-catering',
    name: 'Seminar catering leftovers',
    description: 'Sandwich platters from the postgrad seminar. Chicken, ham and egg, all on one tray.',
    location: 'Science Centre 303',
    emoji: '🥪',
    portionsLeft: 15,
    lat: -36.8525,
    lng: 174.7629,
    postedById: 'u3',
    dietary: [],
    startsInMinutes: -20,
    endsInMinutes: 210,
  },
  {
    id: 'club-barbecue',
    name: 'Club barbecue',
    description: 'Muslim Students Association barbecue. All halal, lamb and chicken skewers.',
    location: 'OGGB lawn',
    emoji: '🍖',
    portionsLeft: 60,
    lat: -36.8536,
    lng: 174.77,
    postedById: 'u4',
    dietary: ['halal'],
    startsInMinutes: -30,
    endsInMinutes: 260,
  },
  {
    id: 'free-samosas',
    name: 'Free samosas',
    description: 'Potato and pea samosas with tamarind chutney. No meat, no dairy.',
    location: 'City Campus quad',
    emoji: '🥟',
    portionsLeft: 25,
    lat: -36.8517,
    lng: 174.7687,
    postedById: 'u1',
    dietary: ['vegetarian', 'vegan'],
    startsInMinutes: -15,
    endsInMinutes: 200,
  },
  {
    id: 'bake-sale',
    name: 'Bake sale seconds',
    description: 'Unsold cupcakes and brownies from the cancer fundraiser. Contains nuts and dairy.',
    location: 'Kate Edger foyer',
    emoji: '🧁',
    portionsLeft: 12,
    lat: -36.8521,
    lng: 174.7694,
    postedById: 'u2',
    dietary: ['vegetarian'],
    startsInMinutes: -60,
    endsInMinutes: 180,
  },
  {
    id: 'pizza-night',
    name: 'Study group pizza surplus',
    description: 'Four boxes left over from the 700-level study group. Pepperoni and meatlovers.',
    location: 'Leech building level 2',
    emoji: '🍕',
    portionsLeft: 20,
    lat: -36.853,
    lng: 174.768,
    postedById: 'u3',
    dietary: [],
    startsInMinutes: -10,
    endsInMinutes: 220,
  },

  // New in v3, City Campus.
  {
    id: 'kai-bowls',
    name: 'Kai bowls',
    description: 'Rice bowls with roast kumara, slaw and a coconut dressing. Vegan, no gluten.',
    location: 'City Campus quad',
    emoji: '🥗',
    portionsLeft: 18,
    lat: -36.8518,
    lng: 174.7691,
    postedById: 'u5',
    dietary: ['vegetarian', 'vegan', 'gluten-free'],
    startsInMinutes: -25,
    endsInMinutes: 230,
  },
  {
    id: 'veggie-samosas',
    name: 'Veggie samosas',
    description: 'Spinach and lentil samosas from the Indian Students Association stall.',
    location: 'Kate Edger courtyard',
    emoji: '🥟',
    portionsLeft: 9,
    lat: -36.8523,
    lng: 174.7697,
    postedById: 'u1',
    dietary: ['vegetarian', 'vegan', 'halal'],
    startsInMinutes: -5,
    endsInMinutes: 195,
  },
  {
    id: 'fruit-crate',
    name: 'Fruit crate',
    description: 'A crate of apples, mandarins and bananas nobody claimed after the open day.',
    location: 'Science courtyard',
    emoji: '🍎',
    portionsLeft: 30,
    lat: -36.8524,
    lng: 174.7676,
    postedById: 'u3',
    dietary: ['vegetarian', 'vegan', 'halal', 'gluten-free', 'nut-free'],
    startsInMinutes: -90,
    endsInMinutes: 300,
  },
  {
    id: 'dumpling-social',
    name: 'Dumpling social leftovers',
    description: 'Steamed cabbage and mushroom dumplings from the Arts faculty social.',
    location: 'Arts building level 1',
    emoji: '🥟',
    portionsLeft: 14,
    lat: -36.8515,
    lng: 174.7671,
    postedById: 'u5',
    dietary: ['vegetarian'],
    startsInMinutes: 45, // has not started yet
    endsInMinutes: 300,
  },
  {
    id: 'chai-and-biscuits',
    name: 'Chai and biscuits',
    description: 'Postgrad common room chai urn, plus two tins of gluten-free biscuits.',
    location: 'Kate Edger level 4',
    emoji: '🍵',
    portionsLeft: 22,
    lat: -36.8521,
    lng: 174.7695,
    postedById: 'u4',
    dietary: ['vegetarian', 'gluten-free'],
    startsInMinutes: -120,
    endsInMinutes: -15, // already over
  },

  // Off City Campus. These exist so distance filtering has something to do.
  {
    id: 'grafton-grand-round',
    name: 'Grand round catering',
    description: 'Sandwiches and slices from the Wednesday grand round at Grafton.',
    location: 'Grafton campus, building 505',
    emoji: '🥪',
    portionsLeft: 16,
    lat: -36.8608,
    lng: 174.7699,
    postedById: 'u6',
    dietary: ['vegetarian'],
    startsInMinutes: -35,
    endsInMinutes: 250,
  },
  {
    id: 'newmarket-bbq',
    name: 'Newmarket lab barbecue',
    description: 'End-of-project barbecue at the Newmarket engineering labs. Beef and lamb patties.',
    location: 'Newmarket campus, building 903',
    emoji: '🍔',
    portionsLeft: 24,
    lat: -36.8656,
    lng: 174.7742,
    postedById: 'u2',
    dietary: [],
    startsInMinutes: -40,
    endsInMinutes: 240,
  },
  {
    id: 'epsom-vegan-hangi',
    name: 'Vegan hāngī',
    description: 'Education faculty hāngī, entirely plant based: kūmara, pumpkin, cabbage, stuffing.',
    location: 'Epsom campus, Te Whare Kura',
    emoji: '🍠',
    portionsLeft: 35,
    lat: -36.8877,
    lng: 174.7756,
    postedById: 'u5',
    dietary: ['vegetarian', 'vegan', 'halal', 'gluten-free'],
    startsInMinutes: -20,
    endsInMinutes: 270,
  },
];

// Times are seeded as offsets and turned into timestamps here, at build time,
// so the data is always live relative to whenever the server started. A demo
// that seeds fixed timestamps is a demo that is stale by the second lecture.
//
// The windows are generous - most events run for three or four hours - so a
// server started before class is still serving live data an hour in. Two
// events are deliberately outside their window: one has ended and one has not
// begun, so that "on now" has something to exclude. POST /reset rebuilds all
// of it relative to the moment you call it.
function buildEvents(): EventRecord[] {
  const now = Date.now();
  return INITIAL_EVENTS.map(({ startsInMinutes, endsInMinutes, ...event }) => ({
    ...event,
    dietary: [...event.dietary],
    startTime: new Date(now + startsInMinutes * 60_000).toISOString(),
    endTime: new Date(now + endsInMinutes * 60_000).toISOString(),
  }));
}

// The single source of truth.
let events = buildEvents();

// isActive is derived here, on the way out, and never stored, so it cannot
// drift out of sync with portionsLeft. v3 adds the time window to the test:
// an event is active if there is food left AND it is happening right now.
// That is one more way for an agent to be wrong, which is the point.
function toEvent(record: EventRecord): KaiEvent {
  const now = Date.now();
  const started = Date.parse(record.startTime) <= now;
  const finished = Date.parse(record.endTime) <= now;
  return {
    id: record.id,
    name: record.name,
    description: record.description,
    location: record.location,
    emoji: record.emoji,
    portionsLeft: record.portionsLeft,
    isActive: record.portionsLeft > 0 && started && !finished,
    lat: record.lat,
    lng: record.lng,
    postedById: record.postedById,
    dietary: record.dietary,
    startTime: record.startTime,
    endTime: record.endTime,
  };
}

// One dietary test, used by both REST and GraphQL, so the two cannot answer
// the same question differently. The parameter is a plain string rather than a
// DietaryTag because it arrives off the wire, where nobody has checked it yet:
// an unknown tag simply matches nothing, and 'none' means no restriction.
export function matchesDietary(event: KaiEvent, dietary?: string): boolean {
  if (!dietary || dietary === 'none') return true;
  return (event.dietary as readonly string[]).includes(dietary);
}

// Everything that reads or writes the data goes through here, so REST and
// GraphQL are demonstrably serving the same thing.
export const store = {
  events(activeOnly = false): KaiEvent[] {
    const all = events.map(toEvent);
    return activeOnly ? all.filter((e) => e.isActive) : all;
  },

  event(id: string): KaiEvent | undefined {
    const event = events.find((e) => e.id === id);
    return event && toEvent(event);
  },

  user(id: string): User | undefined {
    return USERS.find((u) => u.id === id);
  },

  // Someone just took one.
  eatPortion(id: string): KaiEvent | undefined {
    const event = events.find((e) => e.id === id);
    if (!event) return undefined;
    event.portionsLeft = Math.max(0, event.portionsLeft - 1);
    console.log(`eat: ${event.name} -> ${event.portionsLeft}`);
    return toEvent(event);
  },

  // Restore the initial data so the demo can be rerun without restarting.
  // Rebuilding means the time windows are recomputed too, so an event that
  // had ended is live again.
  reset(): KaiEvent[] {
    events = buildEvents();
    console.log(`reset: back to the initial ${INITIAL_EVENTS.length} events`);
    return events.map(toEvent);
  },
};

// Every 15 seconds the food runs out a little more, so a client that re-fetches
// visibly sees the numbers fall and events die during a single lecture.
//
// Gentler than the v2 server's decay, which took 0, 1 or 2 portions from every
// event on every tick and stripped the whole campus bare inside an hour. That
// was fine for a five minute REST demo and useless for a server left running
// through a lecture. Now each event has a one in three chance of losing one
// portion per tick: the numbers still visibly fall, and there is still food an
// hour later. POST /reset puts it all back regardless.
function decay(): void {
  const changes: string[] = [];
  for (const event of events) {
    if (event.portionsLeft <= 0) continue;
    const eaten = Math.random() < 1 / 3 ? 1 : 0;
    if (eaten === 0) continue;
    event.portionsLeft = Math.max(0, event.portionsLeft - eaten);
    changes.push(
      `${event.name}: -${eaten} -> ${event.portionsLeft}${event.portionsLeft === 0 ? ' (all gone)' : ''}`,
    );
  }
  if (changes.length === 0) {
    console.log('decay tick: nothing changed');
  } else {
    console.log(`decay tick: ${changes.join(', ')}`);
  }
}

export function startDecay(): void {
  setInterval(decay, DECAY_INTERVAL_MS);
}
