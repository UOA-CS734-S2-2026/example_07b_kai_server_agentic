// COMPSCI 734 - the GraphQL schema, written in SDL.
// This is the contract. It says everything a client may ask for and the exact
// shape of what comes back, it is checked on every single request, and it is
// also the documentation, so the two can never drift apart.
//
// The ! suffix means non-null: a promise the server is making. [Event!]! reads
// from the inside out, a non-null list of non-null events, so the list may be
// empty but it is never null and never has a hole in it.
//
// postedBy is what makes this a graph rather than a list of records: an Event
// has a User hanging off it, and a client can walk from one to the other in a
// single request without the server offering a URL for that particular trip.

// v3 adds description, dietary, startTime and endTime, and a dietary argument
// on the events query. A screen wanted a name and a number; an agent wants to
// know what is in the food and whether it is still going.

export const typeDefs = `#graphql
  type Event {
    id: ID!
    name: String!
    description: String!
    location: String!
    emoji: String!
    portionsLeft: Int!
    isActive: Boolean!
    lat: Float!
    lng: Float!
    postedBy: User!

    # Dietary tags drawn from a closed vocabulary: vegetarian, vegan, halal,
    # gluten-free, nut-free. An empty list means no claim is being made, which
    # is not the same as "suitable for everyone".
    dietary: [String!]!

    # ISO 8601. An event with food left but an endTime in the past is over,
    # and isActive says so.
    startTime: String!
    endTime: String!
  }

  type User {
    id: ID!
    name: String!
    dept: String!
  }

  # Query is the front door: every query starts at one of these fields.
  # event(id) is deliberately nullable, because kai that does not exist is a
  # null rather than an error.
  type Query {
    events(activeOnly: Boolean = false, dietary: String): [Event!]!
    event(id: ID!): Event
  }

  # Mutation is the other front door, for operations that change something.
  # The only real difference from a query is intent: a mutation returns the new
  # state, so a write and the read that confirms it are one round trip.
  type Mutation {
    eatPortion(id: ID!): Event
  }
`;
