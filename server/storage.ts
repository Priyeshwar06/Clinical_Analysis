import { type User, type InsertUser, type Extraction, type InsertExtraction } from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  createExtraction(extraction: InsertExtraction): Promise<Extraction>;
  getExtraction(id: string): Promise<Extraction | undefined>;
  getAllExtractions(): Promise<Extraction[]>;
  updateExtraction(id: string, updates: Partial<Extraction>): Promise<Extraction | undefined>;
  deleteExtraction(id: string): Promise<boolean>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private extractions: Map<string, Extraction>;

  constructor() {
    this.users = new Map();
    this.extractions = new Map();
  }

  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }

  async createExtraction(insertExtraction: InsertExtraction): Promise<Extraction> {
    const id = randomUUID();
    const extraction: Extraction = {
      id,
      filename: insertExtraction.filename,
      fileSize: insertExtraction.fileSize,
      status: insertExtraction.status || "processing",
      uploadedAt: new Date(),
      completedAt: insertExtraction.completedAt || null,
      rowsExtracted: insertExtraction.rowsExtracted || null,
      extractedData: insertExtraction.extractedData || null,
      periodAnalysis: insertExtraction.periodAnalysis || null,
      visitMapping: insertExtraction.visitMapping || null,
      statistics: insertExtraction.statistics || null,
      errorMessage: insertExtraction.errorMessage || null,
    };
    this.extractions.set(id, extraction);
    return extraction;
  }

  async getExtraction(id: string): Promise<Extraction | undefined> {
    return this.extractions.get(id);
  }

  async getAllExtractions(): Promise<Extraction[]> {
    return Array.from(this.extractions.values()).sort(
      (a, b) => b.uploadedAt.getTime() - a.uploadedAt.getTime()
    );
  }

  async updateExtraction(id: string, updates: Partial<Extraction>): Promise<Extraction | undefined> {
    const existing = this.extractions.get(id);
    if (!existing) return undefined;
    
    const updated = { ...existing, ...updates };
    this.extractions.set(id, updated);
    return updated;
  }

  async deleteExtraction(id: string): Promise<boolean> {
    return this.extractions.delete(id);
  }
}

export const storage = new MemStorage();
