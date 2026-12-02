import type { HazardCategory, HazardSeverity } from '../types';

export interface HazardExtractionResult {
  category: HazardCategory;
  locationPhrase: string;
  accessibilityImpact: string;
  estimatedSeverity: HazardSeverity;
  confidence: number;
  clarifyingQuestion: string;
  normalizedSummary: string;
  source: 'gemini' | 'rule-based';
  fallbackReason?: string;
}

const KEYWORD_RULES: Array<{
  category: HazardCategory;
  patterns: RegExp[];
  impact: string;
  defaultSeverity: HazardSeverity;
}> = [
  {
    category: 'Blocked Ramp',
    patterns: [/\bblocked\s+ramp\b/i, /\bcar\s+on\s+(the\s+)?ramp\b/i, /\bcurb\s*cut\s*(is\s+)?blocked\b/i, /\bramp\s*(is\s+)?blocked\b/i],
    impact: 'Prevents step-free wheelchair, stroller, and walker curb access.',
    defaultSeverity: 'critical',
  },
  {
    category: 'Missing Ramp',
    patterns: [/\bno\s+ramp\b/i, /\bmissing\s+ramp\b/i, /\bno\s+curb\s*cut\b/i, /\bwithout\s+(a\s+)?ramp\b/i],
    impact: 'Forces pedestrians to step down high curbs without ramp access.',
    defaultSeverity: 'high',
  },
  {
    category: 'Staircase Obstruction',
    patterns: [/\bstair(s|case)?\b/i, /\bsteps\s+(are\s+)?blocked\b/i, /\bbroken\s+handrail\b/i],
    impact: 'Blocks step routes and creates fall hazards for older adults and injury recovery.',
    defaultSeverity: 'high',
  },
  {
    category: 'Broken Footpath',
    patterns: [/\bbroken\s+(footpath|sidewalk|pavement)\b/i, /\bcracked\s+(sidewalk|footpath)\b/i, /\buneven\s+(pavement|footpath|tiles)\b/i, /\bdamaged\s+(footpath|sidewalk)\b/i],
    impact: 'Uneven surface risks wheel tipping, tripping, and mobility strain.',
    defaultSeverity: 'high',
  },
  {
    category: 'Pothole',
    patterns: [/\bpothole\b/i, /\bdeep\s+hole\b/i, /\bcrater\b/i],
    impact: 'Sudden surface drop threatens wheelchair casters and ankle stability.',
    defaultSeverity: 'medium',
  },
  {
    category: 'Road Construction',
    patterns: [/\bconstruction\b/i, /\bbarricade\b/i, /\bscaffolding\b/i, /\broadwork\b/i, /\bdigging\b/i],
    impact: 'Narrows footpath width and may force detours near moving traffic.',
    defaultSeverity: 'high',
  },
  {
    category: 'Unsafe Crossing',
    patterns: [/\bcrossing\b/i, /\bcrosswalk\b/i, /\bsignal\s+(is\s+)?broken\b/i, /\bno\s+audio\b/i, /\bfast\s+traffic\b/i, /\bzebra\b/i],
    impact: 'Reduces visibility and timing safety for visually impaired and slower walkers.',
    defaultSeverity: 'high',
  },
  {
    category: 'Poor Lighting',
    patterns: [/\bdark\b/i, /\bpoor\s+lighting\b/i, /\bno\s+streetlight\b/i, /\blight\s+(is\s+)?out\b/i, /\bbroken\s+lamp\b/i],
    impact: 'Low visibility hides ground obstacles and decreases evening safety.',
    defaultSeverity: 'medium',
  },
  {
    category: 'Waterlogging',
    patterns: [/\bwaterlogg/i, /\bflood(ed|ing)?\b/i, /\bpuddle\b/i, /\bstanding\s+water\b/i, /\bslippery\b/i],
    impact: 'Slippery standing water obscures surface cracks and slows wheelchairs.',
    defaultSeverity: 'medium',
  },
];

export function extractLocationPhrase(text: string, nearbyStreetHint?: string): string {
  const prepositions = text.match(
    /\b(?:near|at|on|outside|by|beside|in front of|corner of)\s+([A-Za-z0-9'&\-\s]{3,42})/i,
  );
  if (prepositions && prepositions[1]) {
    const cleaned = prepositions[1]
      .replace(/\b(and|with|because|which|that|there|blocking|broken|is|are)\b.*$/i, '')
      .trim();
    if (cleaned.length >= 3) return cleaned;
  }
  if (nearbyStreetHint && nearbyStreetHint.trim().length >= 3) {
    return nearbyStreetHint.trim();
  }
  return 'Near current location';
}

export function extractHazardRuleBased(
  transcript: string,
  nearbyStreetHint?: string,
  fallbackReason?: string,
): HazardExtractionResult {
  const text = transcript.trim();
  let matchedCategory: HazardCategory = 'Other';
  let impact = 'May reduce pedestrian comfort or accessibility along this segment.';
  let severity: HazardSeverity = 'medium';
  let matchedKeyword = false;

  for (const rule of KEYWORD_RULES) {
    if (rule.patterns.some((p) => p.test(text))) {
      matchedCategory = rule.category;
      impact = rule.impact;
      severity = rule.defaultSeverity;
      matchedKeyword = true;
      break;
    }
  }

  // Severity modifiers
  if (/\b(completely\s+blocked|impossible|very\s+dangerous|emergency|severe|critical|huge)\b/i.test(text)) {
    severity = 'critical';
  } else if (/\b(minor|small|slight|little)\b/i.test(text)) {
    severity = 'low';
  }

  const locationPhrase = extractLocationPhrase(text, nearbyStreetHint);
  const wordCount = text.split(/\s+/).filter(Boolean).length;

  let confidence = matchedKeyword ? 0.78 : 0.42;
  if (locationPhrase === 'Near current location' && !nearbyStreetHint) {
    confidence -= 0.12;
  }
  if (wordCount < 4) {
    confidence = Math.min(confidence, 0.44);
  }
  confidence = Math.max(0.2, Math.min(0.95, Number(confidence.toFixed(2))));

  const clarifyingQuestion =
    confidence < 0.55
      ? 'Could you share a little more detail — is the path blocked, uneven, or missing a curb ramp?'
      : '';

  return {
    category: matchedCategory,
    locationPhrase,
    accessibilityImpact: impact,
    estimatedSeverity: severity,
    confidence,
    clarifyingQuestion,
    normalizedSummary: `${matchedCategory} reported at ${locationPhrase}. ${impact}`,
    source: 'rule-based',
    fallbackReason,
  };
}

export async function analyzeHazardInput(
  transcript: string,
  nearbyStreetHint?: string,
): Promise<HazardExtractionResult> {
  const trimmed = transcript.trim();
  if (!trimmed) {
    return extractHazardRuleBased('', nearbyStreetHint, 'Empty input');
  }

  try {
    const response = await fetch('/api/extract-hazard', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ transcript: trimmed, nearbyStreetHint }),
    });

    const data = await response.json();
    if (response.ok && data?.ok && data.extraction) {
      return {
        ...data.extraction,
        source: 'gemini',
      };
    }

    const reason = data?.error || `Server returned ${response.status}`;
    return extractHazardRuleBased(trimmed, nearbyStreetHint, reason);
  } catch (err) {
    const reason = err instanceof Error ? err.message : 'Network unavailable';
    return extractHazardRuleBased(trimmed, nearbyStreetHint, reason);
  }
}
