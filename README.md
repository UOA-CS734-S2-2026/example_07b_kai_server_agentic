# Kai Events server, v3

The Kai Events server with a data model rich enough for an agent to ask real
questions of. This is the backend for all of Week 06: the Lecture 10 agent
demos, the Lecture 11 opencode demos, and the Kai Concierge lab.

It is the Lecture 08 server (`example_05_kai_server_graphql`) with three fields
added to every event and one argument added to the events query. Nothing was
removed and nothing was renamed, so every client built in Weeks 2, 3 and 5 runs
against this server unchanged.

## Why v3 exists

A feed card needs a name and a number. An agent asked

> I'm at OGGB and vegetarian, anything I can get to in the next 20 minutes?

needs to know what is in the food, where it is, and whether it is still going.
So v3 adds `description`, `dietary` and a `startTime`/`endTime` window, and
folds the time window into `isActive`.

That question is also why the seed data is what it is. Fourteen events, spread
so that every filter has something to exclude:

| Filter | What it removes |
|---|---|
| dietary | five events make no vegetarian claim |
| time | one event has ended, one has not started |
| distance | Epsom is a 49 minute walk from the City Campus |

Asked from OGGB, "vegetarian, on now, within a 20 minute walk" narrows fourteen
events to six. An agent that never excludes anything has not demonstrated
anything.

## Running it

```bash
npm install
npm run dev
```

Then `http://localhost:3734`, with Apollo Sandbox at `/graphql`.

**This binds the same port 3734 as `example_05_kai_server_graphql`.** Run one or
the other, never both. Week 06 wants this one.

## The data model

```ts
{
  id, name, description, location, emoji,
  portionsLeft, isActive, lat, lng, postedById,
  dietary: string[],        // vegetarian | vegan | halal | gluten-free | nut-free
  startTime, endTime        // ISO 8601
}
```

`isActive` is derived on the way out and never stored, so it cannot drift: it
means there is food left AND the current time is inside the event's window.

`dietary` is a closed vocabulary. An empty list means no claim is being made,
which is not the same as "suitable for everyone" - the sausage sizzle and the
mixed sandwich platter both carry no tags, for different reasons.

Times are seeded as offsets from server start, not as fixed timestamps, so the
data is always live relative to whenever you started it. `POST /reset` rebuilds
them, so an event that had ended is running again.

## Endpoints

| Method | Path | Notes |
|---|---|---|
| GET | `/health` | `{ ok: true }` |
| GET | `/events` | optional `?activeOnly=true` and `?dietary=vegan` |
| GET | `/events/:id` | 404 if unknown |
| GET | `/users/:id` | |
| GET | `/events-with-users` | the bespoke aggregate endpoint, kept for Lecture 08 |
| POST | `/events/:id/eat` | someone just took one |
| POST | `/reset` | back to the initial fourteen events |
| POST | `/graphql` | Apollo Sandbox in a browser |

```bash
curl localhost:3734/events
curl 'localhost:3734/events?activeOnly=true&dietary=vegan'
curl -X POST localhost:3734/events/free-samosas/eat
curl -X POST localhost:3734/reset
```

Reference GraphQL operations are in `demo-queries.graphql`.

## The food runs out

Every 15 seconds each event loses 0, 1 or 2 portions, so a client that
re-fetches visibly sees the numbers fall and events die during a single
lecture. `POST /reset` puts it all back.

## Note for the Lecture 10 tools

`GET /events` accepts `?dietary=`, but the agent's `filter_events` tool
deliberately does not use it: it fetches everything and filters in the tool, so
the lecture has a pure function to point at. Both answers agree, which is the
point of `matchesDietary` living in `data.ts` and being used by REST and
GraphQL alike.

## No demo steps here

This repo has no `demo.sh` and no step tags. It is infrastructure: start it and
forget it. The stepped demos are in `example_07_kai_agents` and
`example_08_kai_opencode`.
