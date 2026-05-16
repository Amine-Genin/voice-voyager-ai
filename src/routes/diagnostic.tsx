import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Mic, Volume2, CheckCircle, AlertCircle, Loader } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { isSpeechSupported, listenOnce, speak, similarity } from "@/lib/speech";
import { useProfile } from "@/hooks/use-profile";
import { analyzeDiagnostic } from "@/lib/ai-gateway-backend";
import { toast } from "sonner";

export const Route = createFileRoute("/diagnostic")({
  head: () => ({ meta: [{ title: "Parlami — Diagnostic vocal" }] }),
  component: DiagnosticPage,
});

// Test sentences for different speech problems
const TEST_SENTENCES = [
  { text: "Bonjour, comment allez-vous?", category: "basic" },
  { text: "Je m'appelle Sophie et j'aime les fraises.", category: "articulation" },
  { text: "Les chevaux galopent rapidement dans le pré.", category: "rhotacism" },
  { text: "Charlie et sa soeur chantent ensemble.", category: "sibilants" },
  { text: "Papa a acheté du pain à la boulangerie.", category: "plosives" },
  { text: "Les trois petits cochons construisaient leurs maisons.", category: "clusters" },
];

interface DiagnosticResult {
  sentence: string;
  spokenText: string;
  similarity: number;
  duration: number;
  issues: string[];
}

function DiagnosticPage() {
  const nav = useNavigate();
  const { data: profile } = useProfile();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [results, setResults] = useState<DiagnosticResult[]>([]);
  const [isListening, setIsListening] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [results_display, setResultsDisplay] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(false);

  useEffect(() => {
    setSpeechSupported(isSpeechSupported());
  }, []);

  const currentSentence = TEST_SENTENCES[currentIndex];

  const speakSentence = async () => {
    speak(currentSentence.text, "fr-FR");
  };

  const detectIssues = (spokenText: string, originalText: string, duration: number): string[] => {
    const issues: string[] = [];
    const norm = (s: string) =>
      s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z\s]/g, "").trim();

    const normalized = norm(spokenText);
    const original = norm(originalText);

    // Check if text was too short (might indicate slurred speech)
    if (duration < 1.5 && originalText.split(" ").length > 3) {
      issues.push("Élocution rapide ou manque de clarté");
    }

    // Check for missing words (might indicate omissions)
    const originalWords = original.split(" ");
    const spokenWords = normalized.split(" ");
    if (spokenWords.length < originalWords.length * 0.7) {
      issues.push("Certains mots peuvent avoir été omis");
    }

    // Check for common speech patterns
    if (spokenText.includes("th") && !originalText.includes("th")) {
      issues.push("Possible sigmatisme (trouble du /s/)");
    }

    if (!normalized.includes("r") && original.includes("r")) {
      issues.push("Possible rhotacisme (trouble du /r/)");
    }

    if (!normalized.includes("l") && original.includes("l")) {
      issues.push("Possible lambdacisme (trouble du /l/)");
    }

    // Check for pronunciation confidence based on similarity
    if (normalized.length > 0 && similarity(spokenText, originalText) < 0.6) {
      issues.push("Prononciation moins claire");
    }

    return issues;
  };

  const handleListen = async () => {
    if (!speechSupported) {
      toast.error("Reconnaissance vocale non supportée");
      return;
    }

    try {
      setIsListening(true);
      const startTime = Date.now();
      const result = await listenOnce("fr-FR");
      const duration = (Date.now() - startTime) / 1000;

      const issues = detectIssues(result.transcript, currentSentence.text, duration);
      const sim = similarity(result.transcript, currentSentence.text);

      const newResult: DiagnosticResult = {
        sentence: currentSentence.text,
        spokenText: result.transcript,
        similarity: sim,
        duration,
        issues,
      };

      setResults([...results, newResult]);

      if (currentIndex < TEST_SENTENCES.length - 1) {
        setCurrentIndex(currentIndex + 1);
        setTimeout(() => {
          toast.success(`Phrase ${currentIndex + 1}/${TEST_SENTENCES.length} complétée`);
        }, 300);
      } else {
        setResultsDisplay(true);
      }
    } catch (err) {
      toast.error("Erreur lors de l'écoute");
    } finally {
      setIsListening(false);
    }
  };

  const getOverallAssessment = (): { level: string; color: string; message: string } => {
    const avgSimilarity = results.reduce((sum, r) => sum + r.similarity, 0) / results.length;
    const totalIssues = results.reduce((sum, r) => sum + r.issues.length, 0);

    if (avgSimilarity > 0.8 && totalIssues === 0) {
      return {
        level: "Excellent",
        color: "text-green-600",
        message: "Prononciation très claire avec peu de problèmes détectés",
      };
    }
    if (avgSimilarity > 0.7) {
      return {
        level: "Bon",
        color: "text-blue-600",
        message: "Bonne prononciation avec quelques points à travailler",
      };
    }
    if (avgSimilarity > 0.5) {
      return {
        level: "À améliorer",
        color: "text-orange-600",
        message: "Prononciation qui pourrait être améliorée",
      };
    }
    return {
      level: "Attention requise",
      color: "text-red-600",
      message: "Plusieurs domaines à travailler avec un professionnel",
    };
  };

  const handleContinue = async () => {
    const assessment = getOverallAssessment();
    if (profile?.id) {
      setIsSaving(true);
      try {
        await analyzeDiagnostic({
          userId: profile.id,
          testResults: results.map((r) => ({
            sentence: r.sentence,
            spokenText: r.spokenText,
            similarity: r.similarity,
            duration: r.duration,
          })),
        });
      } catch (e) {
        console.error("Diagnostic save error", e);
      } finally {
        setIsSaving(false);
      }
    }
    localStorage.setItem("diagnosticResults", JSON.stringify({
      results,
      assessment,
      timestamp: new Date().toISOString(),
    }));
    nav({ to: "/enfant" });
  };

  if (!speechSupported) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-primary/20 to-accent/20 p-4">
        <Card className="max-w-md p-8 text-center">
          <AlertCircle className="mx-auto mb-4 h-12 w-12 text-red-500" />
          <h1 className="mb-2 text-2xl font-bold">Reconnaissance vocale non disponible</h1>
          <p className="mb-6 text-muted-foreground">
            Votre navigateur ne supporte pas la reconnaissance vocale. Veuillez utiliser Chrome, Edge ou Safari.
          </p>
          <Button onClick={() => nav({ to: "/enfant" })}>Accéder à l'espace enfant</Button>
        </Card>
      </div>
    );
  }

  if (results_display) {
    const assessment = getOverallAssessment();
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-gradient-to-br from-primary/20 to-accent/20 p-4">
        <Card className="w-full max-w-2xl p-8">
          <div className="text-center">
            <CheckCircle className={`mx-auto mb-4 h-16 w-16 ${assessment.color}`} />
            <h1 className="mb-2 text-3xl font-bold">Diagnostic vocal complété</h1>
            <p className={`mb-6 text-lg font-semibold ${assessment.color}`}>{assessment.level}</p>
            <p className="mb-8 text-muted-foreground">{assessment.message}</p>
          </div>

          <div className="mb-8 space-y-4">
            <h2 className="font-semibold">Résultats détaillés:</h2>
            {results.map((result, idx) => (
              <div key={idx} className="rounded-lg border p-4">
                <div className="mb-2 flex items-start justify-between">
                  <div>
                    <p className="font-medium">Phrase {idx + 1}</p>
                    <p className="text-sm text-muted-foreground">{result.sentence}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold">Clarté: {Math.round(result.similarity * 100)}%</p>
                  </div>
                </div>
                <p className="mb-2 text-sm">Prononcé: "{result.spokenText}"</p>
                {result.issues.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {result.issues.map((issue, i) => (
                      <span key={i} className="rounded-full bg-orange-100 px-3 py-1 text-xs text-orange-800">
                        {issue}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>

          <Button onClick={handleContinue} className="w-full" disabled={isSaving}>
            {isSaving ? <><Loader className="h-4 w-4 animate-spin mr-2" />Sauvegarde…</> : "Aller à l'espace enfant"}
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-gradient-to-br from-primary/20 to-accent/20 p-4">
      <Card className="w-full max-w-2xl p-8">
        <div className="mb-8 text-center">
          <h1 className="mb-2 text-3xl font-bold">Diagnostic vocal</h1>
          <p className="text-muted-foreground">
            Écoute les phrases et répète-les pour que je puisse t'aider au mieux!
          </p>
        </div>

        <div className="mb-6 flex items-center justify-center gap-2 rounded-lg bg-primary/10 p-4">
          <div className="h-2 w-2 rounded-full bg-primary"></div>
          <span className="text-sm font-semibold">
            Phrase {currentIndex + 1}/{TEST_SENTENCES.length}
          </span>
        </div>

        <div className="mb-8 space-y-6 rounded-lg border-2 border-dashed p-6">
          <p className="text-center text-2xl font-semibold text-foreground">{currentSentence.text}</p>

          <div className="flex justify-center gap-4">
            <Button
              onClick={speakSentence}
              variant="outline"
              size="lg"
              className="gap-2"
              disabled={isListening}
            >
              <Volume2 className="h-5 w-5" />
              Écouter
            </Button>

            <Button
              onClick={handleListen}
              size="lg"
              className="gap-2"
              disabled={isListening}
            >
              {isListening ? (
                <>
                  <Loader className="h-5 w-5 animate-spin" />
                  Écoute en cours...
                </>
              ) : (
                <>
                  <Mic className="h-5 w-5" />
                  Dire la phrase
                </>
              )}
            </Button>
          </div>
        </div>

        {results.length > 0 && (
          <div className="space-y-2">
            <h3 className="font-semibold">Phrases complétées:</h3>
            <div className="space-y-1">
              {results.map((result, idx) => (
                <div key={idx} className="flex items-center gap-2 text-sm">
                  <CheckCircle className="h-4 w-4 text-green-600" />
                  <span className="line-clamp-1">{result.sentence}</span>
                  <span className="ml-auto text-xs text-muted-foreground">
                    {Math.round(result.similarity * 100)}% similaire
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </Card>

      <div className="flex gap-2">
        {currentIndex > 0 && (
          <Button
            onClick={() => {
              setCurrentIndex(currentIndex - 1);
              setResults(results.slice(0, -1));
            }}
            variant="outline"
          >
            Précédent
          </Button>
        )}
        {results.length > 0 && (
          <Button
            onClick={() => setResultsDisplay(true)}
            variant="outline"
          >
            Voir les résultats
          </Button>
        )}
      </div>
    </div>
  );
}
