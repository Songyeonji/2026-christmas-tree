import { boolean, integer, pgTable, smallint, text, timestamp, varchar } from 'drizzle-orm/pg-core';

export const wishes = pgTable('wishes', {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  nickname: varchar({ length: 12 }).notNull(),
  message: varchar({ length: 100 }).notNull(),
  color: smallint().notNull().default(0),
  hidden: boolean().notNull().default(false),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

/** 도배 방지용. 소원과 연결되지 않으며 행사가 끝나면 비운다. */
export const rateLimits = pgTable('rate_limits', {
  ipHash: text('ip_hash').primaryKey(),
  lastAt: timestamp('last_at', { withTimezone: true }).notNull().defaultNow(),
});
