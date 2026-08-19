// COMPSCI 734 - the resolvers.
// A plain object that mirrors the schema: one function per field the server has
// to work out for itself. Everything else, every plain scalar on an Event, is
// read straight off the object a resolver returned, so there is nothing to
// write for it. The Resolvers type is hand-written so the functions below can
// stay as short as they read.

import { matchesDietary, store, type KaiEvent, type User } from '../data';

type Resolvers = {
  Query: {
    events: (parent: unknown, args: { activeOnly?: boolean; dietary?: string }) => KaiEvent[];
    event: (parent: unknown, args: { id: string }) => KaiEvent | undefined;
  };
  Event: {
    postedBy: (event: KaiEvent) => User | undefined;
  };
  Mutation: {
    eatPortion: (parent: unknown, args: { id: string }) => KaiEvent | undefined;
  };
};

export const resolvers: Resolvers = {
  Query: {
    // Two arguments, both optional, and the filtering itself is four lines.
    // Doing it here rather than in the client is the whole argument for
    // arguments: the network carries what was asked for, not everything.
    events: (_, { activeOnly, dietary }) => {
      return store.events(activeOnly).filter((e) => matchesDietary(e, dietary));
    },

    event: (_, { id }) => store.event(id),
  },

  // A resolver on the Event type itself, not on Query. It runs once per event
  // in the result, and only when a client actually asks for postedBy. The N+1
  // problem did not vanish, it moved to the server, where at real scale a
  // pattern called a dataloader batches the lookups away.
  Event: {
    postedBy: (event) => store.user(event.postedById),
  },

  // The same work POST /events/:id/eat does, through the other door. Returning
  // the updated event means the client never has to fetch it back to find out
  // what happened, and an unknown id is a null rather than a 404.
  Mutation: {
    eatPortion: (_, { id }) => store.eatPortion(id),
  },
};
