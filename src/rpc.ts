import { Rpc } from "@opencode/plugin/rpc"

const meter = {
  type: "object",
  properties: {
    status: { type: "string" },
    percent: { type: "number" },
    resetsAt: { type: "string" },
  },
  required: ["status", "percent", "resetsAt"],
  additionalProperties: false,
} as const

export const GoUsage = Rpc.define({
  id: "opencode-go-usage-sidebar",
  methods: {
    usage: {
      input: {
        type: "object",
        properties: { force: { type: "boolean" } },
        additionalProperties: false,
      },
      output: {
        type: "object",
        properties: {
          ok: { type: "boolean" },
          error: { type: "string" },
          rolling: meter,
          weekly: meter,
          monthly: meter,
          fetchedAt: { type: "number" },
        },
        required: ["ok", "fetchedAt"],
        additionalProperties: false,
      },
    },
  },
  events: {},
})
