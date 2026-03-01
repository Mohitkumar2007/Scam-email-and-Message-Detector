export interface AnalysisResult {
  riskLevel: "Low" | "Medium" | "High";
  summary: string;
  redFlags: string[];
  detailedAnalysis: string;
  recommendations: string[];
  label: "scam" | "ham" | string;
  probability: number;
}

export interface AnalyzeRequest {
  subject: string;
  body: string;
}

export async function analyzeEmail(payload: AnalyzeRequest): Promise<AnalysisResult> {
  const baseUrl = import.meta.env.VITE_API_URL || "http://localhost:8000";
  const res = await fetch(`${baseUrl}/api/analyze`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    const message = data?.error || "Failed to analyze email. Please try again.";
    throw new Error(message);
  }

  const data = (await res.json()) as any;
  return {
    ...data,
    probability: data.probability ?? data.phishing_probability ?? 0,
  } as AnalysisResult;
}
