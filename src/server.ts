// COMPSCI 734 - Kai Events server v3, the Week 06 backend.
// The Lecture 08 server (example_05_kai_server_graphql) with a data model rich
// enough for agents to ask real questions of: descriptions, dietary tags and
// time windows. REST and GraphQL still serve the same in-memory store.
//
// This binds the same port 3734 as example_05, so run one or the other, never
// both. Week 06 wants this one.

import { ApolloServer } from '@apollo/server';
import { expressMiddleware } from '@as-integrations/express5';
import cors from 'cors';
import express from 'express';

import { DECAY_INTERVAL_MS, startDecay } from './data';
import { resolvers } from './graphql/resolvers';
import { typeDefs } from './graphql/schema';
import { rest } from './rest';

const PORT = 3734;

const app = express();
app.use(cors());
app.use(express.json());
app.use(rest);

// GraphQL arrives as one more piece of middleware on the app we already had.
// Nothing above this line changed, which is the point: REST did not have to die
// for GraphQL to turn up. Apollo also serves its Sandbox explorer here whenever
// NODE_ENV is not production, so a browser pointed at /graphql gets an IDE.
const server = new ApolloServer({ typeDefs, resolvers });
await server.start();

app.use('/graphql', cors(), express.json(), expressMiddleware(server));

app.listen(PORT, () => {
  console.log(`Kai Events server v3 listening on http://localhost:${PORT}`);
  console.log(`GraphQL and Apollo Sandbox at http://localhost:${PORT}/graphql`);
  console.log(`Portions decay every ${DECAY_INTERVAL_MS / 1000} seconds.`);
  startDecay();
});
