import { LOCAL_GEMINI_API_KEY } from '@/config/gemini-key.local';
import {
  ItemCategory,
  ItemCondition,
  ItemIntent,
} from '@/context/relife-store';

export type PathSuitability = 'Best Match' | 'Good Option' | 'Possible' | 'Not Ideal';

export interface PathReport {
  intent: ItemIntent;
  suitability: PathSuitability;
  summary: string;
  steps: string[];
  impact: string;
  safetyNote: string;
}

export interface ItemAnalysisResult {
  title: string;
  category: ItemCategory;
  condition: ItemCondition;
  recommendedIntent: ItemIntent;
  isGeneralWaste: boolean;
  disposalAdvice: string;
  description: string;
  reports: Record<ItemIntent, PathReport>;
}

const VALID_CATEGORIES: ItemCategory[] = [
  'Furniture',
  'Electronics',
  'Clothing',
  'Books',
  'Sports & Outdoors',
  'Other',
];

const VALID_CONDITIONS: ItemCondition[] = ['Like New', 'Good', 'Fair'];

export const ALL_INTENTS: ItemIntent[] = [
  'Reuse',
  'Repair',
  'Donate',
  'Recycle',
];

const VALID_SUITABILITY: PathSuitability[] = [
  'Best Match',
  'Good Option',
  'Possible',
  'Not Ideal',
];

const ITEM_REPORT_SCHEMA = {
  type: 'object',
  properties: {
    title: {
      type: 'string',
      description: 'Short, clear listing title for the photographed item (3-6 words).',
    },
    category: {
      type: 'string',
      enum: VALID_CATEGORIES,
      description: 'Best matching category for the item.',
    },
    condition: {
      type: 'string',
      enum: VALID_CONDITIONS,
      description: 'Visual condition of the item.',
    },
    recommendedIntent: {
      type: 'string',
      enum: ALL_INTENTS,
      description: 'The single best second-life path for this item.',
    },
    isGeneralWaste: {
      type: 'boolean',
      description:
        'True ONLY if the item is unusable trash/general waste (e.g. crumpled/used tissue, soiled napkins, food scraps, heavily soiled food packaging, used hygiene items, broken unusable debris) that should NOT be reused, repaired, donated, or recycled.',
    },
    disposalAdvice: {
      type: 'string',
      description:
        'Short 1-2 sentence responsible disposal note (especially important if isGeneralWaste is true, e.g., dispose in a general waste bin rather than Singapore Bloobins).',
    },
    description: {
      type: 'string',
      description:
        'Helpful 1-2 sentence listing description mentioning visible details and usability.',
    },
    pathReports: {
      type: 'array',
      description:
        'Exactly 4 entries, one for each path: Reuse, Repair, Donate, Recycle.',
      items: {
        type: 'object',
        properties: {
          intent: {
            type: 'string',
            enum: ALL_INTENTS,
          },
          suitability: {
            type: 'string',
            enum: VALID_SUITABILITY,
          },
          summary: {
            type: 'string',
            description: '2 sentences explaining how this specific option applies to the item.',
          },
          steps: {
            type: 'array',
            items: { type: 'string' },
            description: '2 to 3 short, practical action steps for the user.',
          },
          impact: {
            type: 'string',
            description: '1 short sentence on the sustainability or community impact.',
          },
          safetyNote: {
            type: 'string',
            description:
              '1 concise safety or hygiene risk reminder specific to this item and path (e.g., BPA/microplastics or hot-liquid risks for reused plastic bottles, electrical/battery hazards, sharp edges, mould, or structural wear).',
          },
        },
        required: ['intent', 'suitability', 'summary', 'steps', 'impact', 'safetyNote'],
      },
    },
  },
  required: [
    'title',
    'category',
    'condition',
    'recommendedIntent',
    'isGeneralWaste',
    'disposalAdvice',
    'description',
    'pathReports',
  ],
};

function extractTextFromInteraction(payload: unknown): string | null {
  if (!payload || typeof payload !== 'object') return null;
  const data = payload as {
    output_text?: unknown;
    steps?: {
      type?: string;
      content?: { type?: string; text?: string }[];
    }[];
  };

  if (typeof data.output_text === 'string' && data.output_text.trim()) {
    return data.output_text.trim();
  }

  if (Array.isArray(data.steps)) {
    const texts: string[] = [];
    for (const step of data.steps) {
      if (step.type === 'model_output' && Array.isArray(step.content)) {
        for (const part of step.content) {
          if (part.type === 'text' && typeof part.text === 'string') {
            texts.push(part.text);
          }
        }
      }
    }
    if (texts.length > 0) {
      return texts.join('').trim();
    }
  }

  return null;
}

function buildFallbackReport(intent: ItemIntent, isRecommended: boolean): PathReport {
  const defaultSafety =
    intent === 'Reuse'
      ? 'Inspect for cracks, mould, worn coatings, or sharp edges before reusing. Avoid reusing scratched or old plastics for hot food or drinks.'
      : intent === 'Repair'
        ? 'Unplug powered items and wear protective gear where needed; use a qualified workshop for electrical or battery faults.'
        : 'Clean the item and check for sharp edges, leaks, or hazardous batteries before handing it off.';

  return {
    intent,
    suitability: isRecommended ? 'Best Match' : 'Possible',
    summary: `This item can be routed through ${intent.toLowerCase()} to extend its useful life and reduce waste.`,
    steps: [
      'Clean and inspect the item before handing it off.',
      'Add clear pickup notes and location details.',
    ],
    impact: 'Keeps usable materials out of landfill and supports circular sharing.',
    safetyNote: defaultSafety,
  };
}

function normalizeResult(raw: Record<string, unknown>): ItemAnalysisResult {
  const category = VALID_CATEGORIES.includes(raw.category as ItemCategory)
    ? (raw.category as ItemCategory)
    : 'Other';
  const condition = VALID_CONDITIONS.includes(raw.condition as ItemCondition)
    ? (raw.condition as ItemCondition)
    : 'Good';
  const recommendedIntent = ALL_INTENTS.includes(raw.recommendedIntent as ItemIntent)
    ? (raw.recommendedIntent as ItemIntent)
    : 'Reuse';

  const reports = {} as Record<ItemIntent, PathReport>;

  if (Array.isArray(raw.pathReports)) {
    for (const entry of raw.pathReports) {
      if (!entry || typeof entry !== 'object') continue;
      const item = entry as Record<string, unknown>;
      const intent = item.intent as ItemIntent;
      if (!ALL_INTENTS.includes(intent)) continue;

      const suitability = VALID_SUITABILITY.includes(item.suitability as PathSuitability)
        ? (item.suitability as PathSuitability)
        : intent === recommendedIntent
          ? 'Best Match'
          : 'Possible';

      const steps = Array.isArray(item.steps)
        ? item.steps.filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
        : [];

      reports[intent] = {
        intent,
        suitability,
        summary:
          typeof item.summary === 'string' && item.summary.trim()
            ? item.summary.trim()
            : buildFallbackReport(intent, intent === recommendedIntent).summary,
        steps:
          steps.length > 0
            ? steps.slice(0, 4)
            : buildFallbackReport(intent, intent === recommendedIntent).steps,
        impact:
          typeof item.impact === 'string' && item.impact.trim()
            ? item.impact.trim()
            : buildFallbackReport(intent, intent === recommendedIntent).impact,
        safetyNote:
          typeof item.safetyNote === 'string' && item.safetyNote.trim()
            ? item.safetyNote.trim()
            : buildFallbackReport(intent, intent === recommendedIntent).safetyNote,
      };
    }
  }

  for (const intent of ALL_INTENTS) {
    if (!reports[intent]) {
      reports[intent] = buildFallbackReport(intent, intent === recommendedIntent);
    }
  }

  const allNotIdeal = ALL_INTENTS.every(
    (intent) => reports[intent]?.suitability === 'Not Ideal'
  );
  const isGeneralWaste = Boolean(raw.isGeneralWaste) || allNotIdeal;

  if (isGeneralWaste) {
    for (const intent of ALL_INTENTS) {
      reports[intent] = {
        ...reports[intent],
        suitability: 'Not Ideal',
      };
    }
  }

  return {
    title:
      typeof raw.title === 'string' && raw.title.trim() ? raw.title.trim() : 'Pre-loved Item',
    category,
    condition,
    recommendedIntent,
    isGeneralWaste,
    disposalAdvice:
      typeof raw.disposalAdvice === 'string' && raw.disposalAdvice.trim()
        ? raw.disposalAdvice.trim()
        : isGeneralWaste
          ? 'This item is general waste and cannot be donated, reused, repaired, or placed in recycling bins. Please dispose of it responsibly in a general waste bin.'
          : 'Follow the recommended second-life option above to keep this item out of landfill.',
    description:
      typeof raw.description === 'string' && raw.description.trim()
        ? raw.description.trim()
        : 'Item ready for a second life.',
    reports,
  };
}

export async function extractBase64FromUri(uri: string): Promise<string | null> {
  if (uri.startsWith('data:')) {
    const commaIdx = uri.indexOf(',');
    return commaIdx >= 0 ? uri.slice(commaIdx + 1) : null;
  }

  try {
    const response = await fetch(uri);
    const blob = await response.blob();
    return await new Promise<string | null>((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (typeof reader.result === 'string') {
          const commaIdx = reader.result.indexOf(',');
          resolve(commaIdx >= 0 ? reader.result.slice(commaIdx + 1) : null);
        } else {
          resolve(null);
        }
      };
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

export async function analyseItemPhoto({
  base64,
  mimeType = 'image/jpeg',
}: {
  base64: string;
  mimeType?: string;
}): Promise<ItemAnalysisResult> {
  const apiKey = process.env.EXPO_PUBLIC_GEMINI_API_KEY || LOCAL_GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('Missing EXPO_PUBLIC_GEMINI_API_KEY in .env.local');
  }

  const prompt =
    'You are a strict circular-economy sustainability assistant in Singapore (following Singapore NEA recycling guidelines). ' +
    'Inspect this photo of an item and generate a structured second-life report. ' +
    'Evaluate ALL FOUR options in pathReports: Reuse, Repair, Donate (charities, orphanages, shelters), and Recycle. ' +
    'CRITICAL RULES: ' +
    '1) Be honest and strict. If the item is unusable trash or soiled/hygiene waste (such as crumpled/used tissue paper, paper towels, used napkins, food waste, greasy/soiled food containers, used personal hygiene items, broken shards), set isGeneralWaste=true and mark ALL unsuitable paths as suitability="Not Ideal". ' +
    '2) Remember Singapore NEA rules: used tissues, paper towels, and contaminated paper CANNOT go into Bloobin recycling bins and MUST NOT be donated or reused. ' +
    '3) Only mark Donate as Best Match / Good Option / Possible if the item is genuinely clean, safe, and usable by another person or organisation. ' +
    '4) Always include a clear safetyNote reminding the user of hygiene, material, or safety risks. ' +
    'Return JSON matching the requested schema.';

  const response = await fetch('https://generativelanguage.googleapis.com/v1beta/interactions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': apiKey,
      'Api-Revision': '2026-05-20',
    },
    body: JSON.stringify({
      model: 'gemini-4-hydrogen',
      input: [
        { type: 'text', text: prompt },
        {
          type: 'image',
          data: base64,
          mime_type: mimeType,
        },
      ],
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: ITEM_REPORT_SCHEMA,
      },
    }),
  });

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    const errMsg =
      (payload &&
        typeof payload === 'object' &&
        'error' in payload &&
        payload.error &&
        typeof payload.error === 'object' &&
        'message' in payload.error &&
        typeof payload.error.message === 'string' &&
        payload.error.message) ||
      `Gemini API request failed (${response.status})`;
    throw new Error(errMsg);
  }

  const outputText = extractTextFromInteraction(payload);
  if (!outputText) {
    throw new Error('Gemini returned an empty response. Please try another photo.');
  }

  const parsed = JSON.parse(outputText) as Record<string, unknown>;
  return normalizeResult(parsed);
}

export type LiveVerdict = 'Reuse' | 'Repair' | 'Donate' | 'Recycle' | 'Dispose';

export interface LiveCallAssessment {
  itemDetected: string;
  verdict: LiveVerdict;
  canDonate: boolean;
  canRecycle: boolean;
  confidence: 'High' | 'Medium' | 'Low';
  spokenResponse: string;
  quickTips: string[];
}

const LIVE_CALL_SCHEMA = {
  type: 'object',
  properties: {
    itemDetected: {
      type: 'string',
      description: 'Short name of the main object visible in the camera frame (2-5 words).',
    },
    verdict: {
      type: 'string',
      enum: ['Reuse', 'Repair', 'Donate', 'Recycle', 'Dispose'],
      description:
        'Single best sustainability action for this item. Use Dispose if it cannot be reused, repaired, donated, or recycled.',
    },
    canDonate: {
      type: 'boolean',
      description:
        'True ONLY if the item is clean, functional, safe, and suitable to donate to someone else. False if broken, unsafe, heavily worn, or trash/recyclable only.',
    },
    canRecycle: {
      type: 'boolean',
      description:
        'True if the item can be recycled through standard or specialized recycling. False if it is non-recyclable waste, contaminated, or cannot be recycled.',
    },
    confidence: {
      type: 'string',
      enum: ['High', 'Medium', 'Low'],
    },
    spokenResponse: {
      type: 'string',
      description:
        'Warm, conversational 2-3 sentence spoken answer for a live video call explaining the verdict and why.',
    },
    quickTips: {
      type: 'array',
      items: { type: 'string' },
      description: '2-3 short, practical next steps for the user.',
    },
  },
  required: [
    'itemDetected',
    'verdict',
    'canDonate',
    'canRecycle',
    'confidence',
    'spokenResponse',
    'quickTips',
  ],
};

const VALID_LIVE_VERDICTS: LiveVerdict[] = ['Reuse', 'Repair', 'Donate', 'Recycle', 'Dispose'];

export async function analyseLiveVideoFrame({
  base64,
  mimeType = 'image/jpeg',
  userQuestion,
}: {
  base64: string;
  mimeType?: string;
  userQuestion?: string;
}): Promise<LiveCallAssessment> {
  const apiKey = process.env.EXPO_PUBLIC_GEMINI_API_KEY || LOCAL_GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('MISSING_API_KEY');
  }

  const questionPart = userQuestion?.trim()
    ? ` The user is asking: "${userQuestion.trim()}". Answer their question directly.`
    : '';

  const prompt =
    'You are ReLife AI on a real-time video call with a user holding up an item to their phone camera. ' +
    'Inspect the live video frame and decide whether the item is best suited to Reuse, Repair, Donate, or Recycle. ' +
    'Respond naturally and warmly as if speaking on a video call (2-3 short sentences in spokenResponse), plus 2-3 brief actionable quickTips.' +
    questionPart +
    ' Return JSON matching the requested schema.';

  const response = await fetch('https://generativelanguage.googleapis.com/v1beta/interactions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': apiKey,
      'Api-Revision': '2026-05-20',
    },
    body: JSON.stringify({
      model: 'gemini-4-hydrogen',
      input: [
        { type: 'text', text: prompt },
        {
          type: 'image',
          data: base64,
          mime_type: mimeType,
        },
      ],
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: LIVE_CALL_SCHEMA,
      },
    }),
  });

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    const errMsg =
      (payload &&
        typeof payload === 'object' &&
        'error' in payload &&
        payload.error &&
        typeof payload.error === 'object' &&
        'message' in payload.error &&
        typeof payload.error.message === 'string' &&
        payload.error.message) ||
      `Gemini API request failed (${response.status})`;
    throw new Error(errMsg);
  }

  const outputText = extractTextFromInteraction(payload);
  if (!outputText) {
    throw new Error('AI could not see the frame clearly. Try pointing at the item in better light.');
  }

  const parsed = JSON.parse(outputText) as Record<string, unknown>;
  const rawVerdict = parsed.verdict;
  const verdict: LiveVerdict =
    typeof rawVerdict === 'string' && VALID_LIVE_VERDICTS.includes(rawVerdict as LiveVerdict)
      ? (rawVerdict as LiveVerdict)
      : 'Donate';

  const rawConf = parsed.confidence;
  const confidence: 'High' | 'Medium' | 'Low' =
    rawConf === 'High' || rawConf === 'Medium' || rawConf === 'Low' ? rawConf : 'Medium';

  const quickTips = Array.isArray(parsed.quickTips)
    ? parsed.quickTips.filter((t): t is string => typeof t === 'string' && t.trim().length > 0).slice(0, 3)
    : [];

  const canDonate =
    typeof parsed.canDonate === 'boolean'
      ? parsed.canDonate
      : verdict === 'Donate' || verdict === 'Reuse';

  const canRecycle =
    typeof parsed.canRecycle === 'boolean' ? parsed.canRecycle : verdict !== 'Dispose';

  return {
    itemDetected:
      typeof parsed.itemDetected === 'string' && parsed.itemDetected.trim()
        ? parsed.itemDetected.trim()
        : 'Item in view',
    verdict,
    canDonate,
    canRecycle,
    confidence,
    spokenResponse:
      typeof parsed.spokenResponse === 'string' && parsed.spokenResponse.trim()
        ? parsed.spokenResponse.trim()
        : `This item looks like a good candidate to ${verdict.toLowerCase()}.`,
    quickTips,
  };
}
