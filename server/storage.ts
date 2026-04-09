import { and, desc, eq } from "drizzle-orm";
import { db, hasDatabase } from "./db.js";
import { items, users, type Item, type NewItem, type UpsertUser, type User } from "../shared/schema.js";

let memoryUsers: User[] = [];
let memoryItems: Item[] = [];
let nextItemId = 1;

export async function getUserById(id: string) {
  if (!hasDatabase || !db) {
    return memoryUsers.find((user) => user.id === id) ?? null;
  }

  const [user] = await db.select().from(users).where(eq(users.id, id)).limit(1);
  return user ?? null;
}

export async function upsertUser(input: UpsertUser): Promise<User> {
  if (!hasDatabase || !db) {
    const existingIndex = memoryUsers.findIndex((user) => user.id === input.id);
    const user: User = {
      id: input.id,
      email: input.email ?? null,
      firstName: input.firstName ?? null,
      lastName: input.lastName ?? null,
      profileImageUrl: input.profileImageUrl ?? null,
      createdAt: existingIndex >= 0 ? memoryUsers[existingIndex].createdAt : new Date(),
      updatedAt: new Date(),
    };

    if (existingIndex >= 0) {
      memoryUsers[existingIndex] = user;
    } else {
      memoryUsers.push(user);
    }

    return user;
  }

  const [user] = await db
    .insert(users)
    .values(input)
    .onConflictDoUpdate({
      target: users.id,
      set: {
        email: input.email,
        firstName: input.firstName,
        lastName: input.lastName,
        profileImageUrl: input.profileImageUrl,
        updatedAt: new Date(),
      },
    })
    .returning();

  return user;
}

export async function listItems(options: { onlyPublic?: boolean; userId?: string } = {}) {
  if (!hasDatabase || !db) {
    const filtered = memoryItems.filter((item) => {
      if (options.onlyPublic) return item.isPublic;
      if (options.userId) return item.userId === options.userId;
      return true;
    });

    return [...filtered].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  if (options.onlyPublic) {
    return db.select().from(items).where(eq(items.isPublic, true)).orderBy(desc(items.createdAt));
  }

  if (options.userId) {
    return db
      .select()
      .from(items)
      .where(eq(items.userId, options.userId))
      .orderBy(desc(items.createdAt));
  }

  return db.select().from(items).orderBy(desc(items.createdAt));
}

export async function getItemById(id: number) {
  if (!hasDatabase || !db) {
    return memoryItems.find((item) => item.id === id) ?? null;
  }

  const [item] = await db.select().from(items).where(eq(items.id, id)).limit(1);
  return item ?? null;
}

export async function getItemByFileUrl(fileUrl: string) {
  if (!hasDatabase || !db) {
    return memoryItems.find((item) => item.fileUrl === fileUrl) ?? null;
  }

  const [item] = await db.select().from(items).where(eq(items.fileUrl, fileUrl)).limit(1);
  return item ?? null;
}

export async function createItem(input: NewItem): Promise<Item> {
  if (!hasDatabase || !db) {
    const item: Item = {
      id: nextItemId++,
      userId: input.userId,
      type: input.type,
      title: input.title,
      description: input.description ?? null,
      tags: input.tags ?? [],
      date: input.date ?? null,
      fileUrl: input.fileUrl ?? null,
      linkUrl: input.linkUrl ?? null,
      isPublic: input.isPublic ?? true,
      createdAt: new Date(),
    };

    memoryItems.push(item);
    return item;
  }

  const [item] = await db.insert(items).values(input).returning();
  return item;
}

export async function updateItem(id: number, userId: string, input: Partial<NewItem>) {
  if (!hasDatabase || !db) {
    const index = memoryItems.findIndex((item) => item.id === id && item.userId === userId);
    if (index < 0) return null;

    memoryItems[index] = {
      ...memoryItems[index],
      ...input,
      description: input.description ?? memoryItems[index].description,
      date: input.date ?? memoryItems[index].date,
      fileUrl: input.fileUrl ?? memoryItems[index].fileUrl,
      linkUrl: input.linkUrl ?? memoryItems[index].linkUrl,
      tags: input.tags ?? memoryItems[index].tags,
      isPublic: input.isPublic ?? memoryItems[index].isPublic,
    };

    return memoryItems[index];
  }

  const [item] = await db
    .update(items)
    .set(input)
    .where(and(eq(items.id, id), eq(items.userId, userId)))
    .returning();

  return item ?? null;
}

export async function deleteItem(id: number, userId: string) {
  if (!hasDatabase || !db) {
    const index = memoryItems.findIndex((item) => item.id === id && item.userId === userId);
    if (index < 0) return null;

    const [deleted] = memoryItems.splice(index, 1);
    return deleted;
  }

  const [item] = await db
    .delete(items)
    .where(and(eq(items.id, id), eq(items.userId, userId)))
    .returning();

  return item ?? null;
}
