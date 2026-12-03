import { Plugin } from "@opencode/plugin"
import { GoUsage } from "./rpc"

const USAGE_URL = "https://opencode.ai/inference/go/v1/usage"
const CACHE_MS = 30_000

type Meter = { status: string; percent: number; resetsAt: string }
type UsageOutput = {
  ok: boolean
  error?: string
  rolling?: Meter
  weekly?: Meter
  monthly?: Meter
  fetchedAt: number
}

function extractToken(credential: unknown): string | undefined {
  if (typeof credential === "string") return credential
  if (!credential || typeof credential !== "object") return undefined
  const record = credential as Record<string, unknown>
  for (const key of ["key", "access", "accessToken", "access_token", "token", "apiKey", "api_key"]) {
    const value = record[key]
    if (typeof value === "string" && value.length > 0) return value
  }
  return undefined
}

export default Plugin.define({
  id: "opencode-go-usage-sidebar",
  async setup(ctx) {
    let cache: { at: number; value: UsageOutput } | undefined

    async function resolveToken(): Promise<string | undefined> {
      for (const integrationID of ["opencode-go", "opencode"]) {
        const connection = await ctx.integration.connection.active(integrationID)
        if (!connection) continue
        const credential = await ctx.integration.connection.resolve(connection)
        const token = extractToken(credential)
        if (token) return token
        console.log(
          `[go-usage] credential for ${integrationID} had no token; shape:`,
          credential && typeof credential === "object" ? Object.keys(credential) : typeof credential,
        )
      }
      return process.env.OPENCODE_API_KEY
    }

    async function fetchUsage(force: boolean): Promise<UsageOutput> {
      if (!force && cache && Date.now() - cache.at < CACHE_MS) return cache.value
      const fetchedAt = Date.now()
      try {
        const token = await resolveToken()
        if (!token) {
          return { ok: false, error: "no-credential", fetchedAt }
        }
        const response = await fetch(USAGE_URL, {
          headers: { Authorization: `Bearer ${token}`, "User-Agent": "opencode-go-usage/0.1" },
          signal: AbortSignal.timeout(10_000),
        })
        if (!response.ok) {
          const body = await response.text().catch(() => "")
          console.log(`[go-usage] usage endpoint answered ${response.status}: ${body.slice(0, 300)}`)
          return { ok: false, error: `http-${response.status}`, fetchedAt }
        }
        const data = (await response.json()) as { usage?: Record<string, Meter> }
        const usage = data.usage ?? {}
        const value: UsageOutput = {
          ok: true,
          rolling: usage.rolling,
          weekly: usage.weekly,
          monthly: usage.monthly,
          fetchedAt,
        }
        cache = { at: fetchedAt, value }
        return value
      } catch (error) {
        console.log(`[go-usage] fetch failed: ${String(error)}`)
        return { ok: false, error: "network", fetchedAt }
      }
    }

    const registration = await ctx.rpc.register(GoUsage, {
      usage: async (input, _context) => {
        const force = (input as { force?: boolean } | undefined)?.force === true
        return fetchUsage(force)
      },
    })

    return () => {
      void registration.dispose()
    }
  },
})
