// COMPSCI 734 - the REST half of the Kai Events server, v3.
// Every route the Week 02 server had, answering exactly as it did, so the apps
// built in Week 02 and Week 03 run against this server unchanged. The payload
// is a superset of v2's: three new fields per event, and two optional query
// parameters on /events. Nothing was removed and nothing was renamed.
//
// This is the surface the Lecture 10 agent tools call. REST rather than
// GraphQL, because tool code that a lecture theatre has to read should be four
// lines of fetch, not a query document.

import { Router } from 'express';

import { matchesDietary, store } from './data';

// Artificial latency so loading spinners are actually visible in the client.
const EVENTS_LATENCY_MS = 300;

export const rest = Router();

rest.get('/health', (req, res) => {
  res.json({ ok: true });
});

// v3 accepts two optional query parameters, so REST and GraphQL can answer the
// same questions. Neither is required, and with neither supplied this route
// answers exactly as the Week 02 server did.
//   GET /events?activeOnly=true&dietary=vegan
rest.get('/events', (req, res) => {
  const activeOnly = req.query.activeOnly === 'true';
  const dietary = typeof req.query.dietary === 'string' ? req.query.dietary : undefined;
  setTimeout(() => {
    res.json(store.events(activeOnly).filter((e) => matchesDietary(e, dietary)));
  }, EVENTS_LATENCY_MS);
});

rest.get('/events/:id', (req, res) => {
  const event = store.event(req.params.id);
  if (!event) {
    res.status(404).json({ error: 'not found' });
    return;
  }
  res.json(event);
});

// The lecturer's controllable "someone just took one" moment:
// curl -X POST localhost:3734/events/free-samosas/eat
rest.post('/events/:id/eat', (req, res) => {
  const event = store.eatPortion(req.params.id);
  if (!event) {
    res.status(404).json({ error: 'not found' });
    return;
  }
  res.json(event);
});

rest.post('/reset', (req, res) => {
  res.json(store.reset());
});

// New in v2. People are resources too, and that one addition is what turns
// rendering a feed card into 1 + N requests.
rest.get('/users/:id', (req, res) => {
  const user = store.user(req.params.id);
  if (!user) {
    res.status(404).json({ error: 'not found' });
    return;
  }
  res.json(user);
});

// The bespoke aggregate endpoint: one screen's needs, baked into a URL. It
// works, and that is exactly the problem. Every other screen wants a different
// shape, so every other screen eventually gets a route of its own.
rest.get('/events-with-users', (req, res) => {
  res.json(
    store.events().map((event) => ({
      ...event,
      postedBy: store.user(event.postedById),
    })),
  );
});
