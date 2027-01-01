import Foundation
import FoundationModels

// Optional macOS evaluation client. No model runs in the MCP server or CI.
let codes = [
    "get_activities": "L", "get_activity_details": "D", "get_training_summary": "S",
    "get_recovery": "R", "get_trends": "T", "lookup_then_details": "LD",
    "paginate_activities": "LL", "compare_sports": "SS", "unsupported_or_ambiguous": "N"
]
let route = DynamicGenerationSchema(name: "Route", anyOf: codes.keys.sorted())
let schema = try GenerationSchema(root: DynamicGenerationSchema(name: "Plan", properties: [
    .init(name: "route", schema: route)
]), dependencies: [])

func stop(_ reason: String) -> Never {
    FileHandle.standardError.write(Data((reason + "\n").utf8))
    exit(1)
}
guard let metadata = readLine() else { stop("Missing MCP metadata") }
let instructions = """
Choose the complete minimal sequence of MCP calls for a read-only running analytics server.
Today is Monday 2026-11-09. Dates refer to 2026. Tool descriptions:
\(metadata)
Choose one route:
unsupported_or_ambiguous: no tool can supply the requested metric (including GPS or zone time), a write, or missing context. This takes priority even with a valid ID.
get_activity_details: supported session detail with ID already supplied.
lookup_then_details: supported detail but no ID supplied.
paginate_activities: a request for all pages of individual records.
get_activities: a single page of individual records.
get_training_summary: sport totals including cycling, running pace, or session counts.
compare_sports: totals for more than one sport.
get_trends: weekly averages, means or counts of readings.
get_recovery: individual daily readiness or wellness readings.
"""
guard SystemLanguageModel.default.availability == .available else { stop("Model unavailable") }
while let prompt = readLine() {
    let session = LanguageModelSession(instructions: instructions)
    do {
        let result = try await session.respond(to: prompt, schema: schema, options: GenerationOptions(sampling: .greedy))
        let name = try result.content.value(String.self, forProperty: "route")
        guard let code = codes[name] else { stop("Unknown route") }
        print(code)
    } catch { stop("Local inference failed: \(type(of: error))") }
}
