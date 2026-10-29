// Mock backend. Every function in this folder stands in for a supabase-js call or RPC
// (named in the comment above it). Data lives in memory and resets on reload.
import { seedCourses } from './seedCourses'

export const db = seedCourses()

export const sleep = (min: number, max = min) => new Promise((r) => setTimeout(r, min + Math.random() * (max - min)))
