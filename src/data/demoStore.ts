import { DEMO_STORAGE_KEY, type DemoDatabase } from './demoDb'
import { createDemoDatabase } from './demoSeed'

let memory: DemoDatabase | null = null

function persist(db: DemoDatabase) {
  memory = db
  try {
    localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(db))
  } catch {
    // Storage can be unavailable (private mode/quota). The session still works
    // in memory for this tab.
  }
}

export async function getDemoDb(): Promise<DemoDatabase> {
  if (memory) return memory

  try {
    const raw = localStorage.getItem(DEMO_STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as DemoDatabase
      if (parsed && parsed.version === 1 && Array.isArray(parsed.users)) {
        memory = parsed
        return parsed
      }
    }
  } catch {
    // Corrupted storage — reseed below.
  }

  const seeded = await createDemoDatabase()
  persist(seeded)
  return seeded
}

export async function saveDemoDb(db: DemoDatabase): Promise<void> {
  persist(db)
}

export async function resetDemoStore(): Promise<DemoDatabase> {
  memory = null
  try {
    localStorage.removeItem(DEMO_STORAGE_KEY)
  } catch {
    // ignore
  }
  const seeded = await createDemoDatabase()
  persist(seeded)
  return seeded
}
