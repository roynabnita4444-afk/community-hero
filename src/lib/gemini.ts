import { GoogleGenerativeAI } from '@google/generative-ai';

export type IssueAIAnalysis = {
  category: 'pothole' | 'water_leakage' | 'streetlight' | 'waste_management' | 'road_damage' | 'flooding' | 'other';
  severity: 'low' | 'medium' | 'high' | 'critical';
  title: string;
  description: string;
  confidence: number;
  safety_risk: boolean;
  estimated_affected_people: string;
};

/**
 * Returns a fallback/default IssueAIAnalysis object.
 */
export function getDefaultAnalysis(description?: string): IssueAIAnalysis {
  return {
    category: 'other',
    severity: 'medium',
    title: 'Civic Issue',
    description: description ?? '',
    confidence: 0,
    safety_risk: false,
    estimated_affected_people: 'unknown',
  };
}

/**
 * Analyzes a civic issue image using Gemini Vision API.
 * Returns structured metadata about the detected issue.
 *
 * @param imageBase64 - Base64-encoded image data (without data URL prefix)
 * @param mimeType    - MIME type of the image (e.g. "image/jpeg")
 */
export async function analyzeIssueImage(
  imageBase64: string,
  mimeType: string
): Promise<IssueAIAnalysis> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not set');
  }

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

    const prompt = `You are a civic infrastructure analyst. Analyze this image and return ONLY valid JSON with no markdown fences, no explanation, just the raw JSON object.

Return exactly:
{
  "category": "pothole|water_leakage|streetlight|waste_management|road_damage|flooding|other",
  "severity": "low|medium|high|critical",
  "title": "max 60 char title describing the issue",
  "description": "2-3 sentences describing what you see and why it's a problem",
  "confidence": 0.0 to 1.0,
  "safety_risk": true or false,
  "estimated_affected_people": "rough estimate like '~50 pedestrians daily'"
}

Severity guide: low=minor inconvenience, medium=affects daily life, high=safety risk, critical=immediate danger`;

    const result = await model.generateContent([
      prompt,
      { inlineData: { data: imageBase64, mimeType } },
    ]);

    const text = result.response.text().trim();

    // Strip markdown code fences if present
    const jsonText = text.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '').trim();

    let parsed: any;
    try {
      parsed = JSON.parse(jsonText);
    } catch (err: any) {
      throw new Error('AI analysis failed to parse response JSON: ' + err.message);
    }

    // Validate that the parsed object has all required fields with correct types
    const validCategories = ['pothole', 'water_leakage', 'streetlight', 'waste_management', 'road_damage', 'flooding', 'other'];
    const validSeverities = ['low', 'medium', 'high', 'critical'];

    if (!parsed || typeof parsed !== 'object') {
      throw new Error('AI analysis failed: Response is not a JSON object');
    }
    if (!validCategories.includes(parsed.category)) {
      throw new Error(`AI analysis failed: Missing or invalid category "${parsed.category}"`);
    }
    if (!validSeverities.includes(parsed.severity)) {
      throw new Error(`AI analysis failed: Missing or invalid severity "${parsed.severity}"`);
    }
    if (typeof parsed.title !== 'string' || parsed.title.trim() === '') {
      throw new Error('AI analysis failed: Missing or invalid title');
    }
    if (typeof parsed.description !== 'string' || parsed.description.trim() === '') {
      throw new Error('AI analysis failed: Missing or invalid description');
    }
    if (typeof parsed.confidence !== 'number' || isNaN(parsed.confidence)) {
      throw new Error('AI analysis failed: Missing or invalid confidence score');
    }
    if (typeof parsed.safety_risk !== 'boolean') {
      throw new Error('AI analysis failed: Missing or invalid safety_risk flag');
    }
    if (typeof parsed.estimated_affected_people !== 'string') {
      throw new Error('AI analysis failed: Missing or invalid estimated_affected_people description');
    }

    return parsed as IssueAIAnalysis;
  } catch (err: any) {
    throw new Error('AI analysis failed: ' + err.message);
  }
}
