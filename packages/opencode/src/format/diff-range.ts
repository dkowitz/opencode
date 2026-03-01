import { diffLines } from "diff"

const ADJACENT_THRESHOLD = 6

export type DiffRange = {
  start: number
  end: number
  byteStart?: number
  byteEnd?: number
}

export const DiffRange = {
  create(char: number, charLen: number, byte: number, byteLen: number): DiffRange {
    return { start: char, end: char + charLen, byteStart: byte, byteEnd: byte + byteLen }
  },

  from(data: { start: number; end: number; byteOffset?: number; byteLength?: number }): DiffRange {
    const range: DiffRange = { start: data.start, end: data.end }
    if (data.byteOffset != null && data.byteLength != null) {
      range.byteStart = data.byteOffset
      range.byteEnd = data.byteOffset + data.byteLength
    }
    return range
  },

  toJSON(r: DiffRange) {
    return {
      start: r.start,
      end: r.end,
      byteOffset: r.byteStart,
      byteLength: r.byteEnd != null && r.byteStart != null ? r.byteEnd - r.byteStart : undefined,
    }
  },

  merge(a: DiffRange, b: DiffRange): DiffRange {
    const merged: DiffRange = {
      start: Math.min(a.start, b.start),
      end: Math.max(a.end, b.end),
    }
    if (a.byteStart != null && a.byteEnd != null && b.byteStart != null && b.byteEnd != null) {
      merged.byteStart = Math.min(a.byteStart, b.byteStart)
      merged.byteEnd = Math.max(a.byteEnd, b.byteEnd)
    }
    return merged
  },

  adjacent(a: DiffRange, b: DiffRange): boolean {
    return b.start - a.end <= ADJACENT_THRESHOLD
  },
}

function buildMapping(content: string): { map: number[]; bytes: number[] } {
  const map: number[] = []
  const bytes: number[] = []
  let charOffset = 0
  let byteOffset = 0
  const chars = Array.from(content)
  const encoder = new TextEncoder()

  for (let i = 0; i < chars.length; i++) {
    const char = chars[i]!
    map.push(charOffset)
    bytes.push(byteOffset)
    if (char === "\r" && chars[i + 1] === "\n") {
      byteOffset += 2
      charOffset += 2
      i++
    } else {
      byteOffset += encoder.encode(char).length
      charOffset++
    }
  }
  map.push(charOffset)
  bytes.push(byteOffset)

  return { map, bytes }
}

export function calculateRanges(oldContent: string, newContent: string): DiffRange[] {
  const { map, bytes } = buildMapping(newContent)
  const normalizedOld = oldContent.replace(/\r\n/g, "\n")
  const normalizedNew = newContent.replace(/\r\n/g, "\n")
  const changes = diffLines(normalizedOld, normalizedNew)
  const result: DiffRange[] = []
  let offset = 0

  for (const change of changes) {
    const valueChars = Array.from(change.value)
    if (change.added) {
      const start = map[offset] ?? newContent.length
      const endIdx = offset + valueChars.length
      const end = endIdx < map.length ? map[endIdx]! : newContent.length
      result.push(DiffRange.create(start, end - start, bytes[offset]!, bytes[endIdx]! - bytes[offset]!))
      offset += valueChars.length
    } else if (change.removed) {
      const start = map[offset] ?? newContent.length
      result.push(DiffRange.create(start, 0, bytes[offset] ?? bytes[bytes.length - 1] ?? 0, 0))
    } else {
      offset += valueChars.length
    }
  }

  return merge(result)
}

function merge(ranges: DiffRange[]): DiffRange[] {
  if (!ranges.length) return ranges
  return ranges.reduce((acc, r) => {
    const last = acc[acc.length - 1]
    last && DiffRange.adjacent(last, r) ? (acc[acc.length - 1] = DiffRange.merge(last, r)) : acc.push(r)
    return acc
  }, [] as DiffRange[])
}
