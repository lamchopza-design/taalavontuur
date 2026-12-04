"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { cards, lessonId, stages } from "./course";
import { family, learnerFor, type Avatar } from "./family";

export default function Home() {
  const [user, setUser] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production")
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    if (!family) {
      setReady(true);
      return;
    }
    const { data } = family.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user.id ?? null);
      setReady(true);
    });
    return () => data.subscription.unsubscribe();
  }, []);
  return <Adventure key={user ?? "guest"} signedIn={!!user} ready={ready} />;
}

function Adventure({ signedIn, ready }: { signedIn: boolean; ready: boolean }) {
  const [screen, setScreen] = useState<"map" | "parent" | "lesson" | "finish">(
    "map",
  );
  const [avatar, setAvatar] = useState<Avatar | null>(null);
  const [learner, setLearner] = useState("");
  const [complete, setComplete] = useState(false);
  const [step, setStep] = useState(0);
  const [answer, setAnswer] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [audioHint, setAudioHint] = useState("");
  const [saved, setSaved] = useState(false);
  const prompt = useRef<HTMLHeadingElement>(null);
  const card = cards[step];
  const right = answer === card.letter;
  useEffect(() => {
    if (screen === "lesson" || screen === "finish") prompt.current?.focus();
  }, [step, screen]);
  const change = (next: typeof screen) => {
    setMessage("");
    setAudioHint("");
    setScreen(next);
  };
  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!family) return;
    const values = new FormData(event.currentTarget);
    setBusy(true);
    setMessage("");
    try {
      const { error } = await family.auth.signInWithPassword({
        email: String(values.get("email")).trim(),
        password: String(values.get("password")),
      });
      if (error) throw error;
    } catch {
      setMessage("Sign-in failed. Check your email, password and connection.");
    } finally {
      setBusy(false);
    }
  }
  async function choose(value: Avatar) {
    if (!family) return;
    setBusy(true);
    setMessage("");
    try {
      const id = await learnerFor(value);
      const result = await family
        .from("taalavontuur_completions")
        .select("lesson_id")
        .eq("learner_id", id)
        .eq("lesson_id", lessonId)
        .maybeSingle();
      if (result.error) throw result.error;
      setLearner(id);
      setAvatar(value);
      setComplete(!!result.data);
      change("map");
    } catch {
      setMessage(
        "Could not load this explorer. Check your connection and try again.",
      );
    } finally {
      setBusy(false);
    }
  }
  function start() {
    if (signedIn && !learner) {
      change("parent");
      return;
    }
    setStep(0);
    setAnswer("");
    setSaved(false);
    change("lesson");
  }
  function listen() {
    if (!("speechSynthesis" in window)) {
      setAudioHint("Ask a grown-up to say the word with you.");
      return;
    }
    const voice = speechSynthesis
      .getVoices()
      .find((v) => v.localService && /^af(?:[-_]|$)/i.test(v.lang));
    if (!voice) {
      setAudioHint(
        "This device has no local Afrikaans voice. Ask a grown-up to say the word with you.",
      );
      return;
    }
    const utterance = new SpeechSynthesisUtterance(card.word);
    utterance.voice = voice;
    utterance.lang = voice.lang;
    utterance.rate = 0.8;
    utterance.onerror = () =>
      setAudioHint("Ask a grown-up to say the word with you.");
    speechSynthesis.cancel();
    speechSynthesis.speak(utterance);
  }
  async function save() {
    if (!learner || !family) return;
    setBusy(true);
    setMessage("");
    try {
      const { error } = await family
        .from("taalavontuur_completions")
        .insert({ learner_id: learner, lesson_id: lessonId });
      if (error && error.code !== "23505") throw error;
      setSaved(true);
      setComplete(true);
    } catch {
      setMessage(
        "Your lesson is complete. Reconnect and tap Save again to keep your star.",
      );
    } finally {
      setBusy(false);
    }
  }
  function advance() {
    if (step + 1 < cards.length) {
      setStep(step + 1);
      setAnswer("");
      setAudioHint("");
    } else {
      change("finish");
      void save();
    }
  }
  return (
    <main className="mx-auto max-w-3xl px-5 pb-12">
      <header>
        <span className="brand">
          <img src="/icon-192.png" alt="" width="38" height="38" />
          TaalAvontuur
        </span>
        <button
          className="quiet"
          disabled={!ready || busy}
          onClick={() => change(screen === "parent" ? "map" : "parent")}
        >
          {screen === "parent" ? "Back to map" : (avatar ?? "Parent area")}
        </button>
      </header>
      {screen === "map" && (
        <>
          <div className="hero">
            <p lang="af">Jou avontuur</p>
            <h1>Your Afrikaans trail</h1>
            <p>
              Explore sounds, words and stories, one little lesson at a time.
            </p>
            <div className="hills" aria-hidden="true">
              <i />
              <b />
            </div>
          </div>
          <section className="panel">
            <div className="eyebrow">STAGE 1 OF 8</div>
            <h2 lang="af">Klanke</h2>
            <p>Letter sounds · 3 questions</p>
            <h3>First sounds</h3>
            <div className="tiles" aria-hidden="true">
              {cards.map((c) => (
                <span key={c.letter}>{c.letter}</span>
              ))}
            </div>
            <p>
              Meet <em lang="af">maan</em>, <em lang="af">son</em> and{" "}
              <em lang="af">kat</em>. Find the first sound in each word.
            </p>
            <button className="primary" disabled={!ready} onClick={start}>
              {complete
                ? "Practise again"
                : signedIn && !avatar
                  ? "Choose your explorer"
                  : "Start lesson"}
            </button>
            <small>
              {complete
                ? "★ Star earned"
                : signedIn
                  ? avatar
                    ? "Progress saves for " + avatar + "."
                    : "Choose a profile to save stars."
                  : "Guest practice · Sign in to save stars."}
            </small>
          </section>
          <details className="panel">
            <summary>The full adventure trail</summary>
            <ol>
              {stages.map((s, i) => (
                <li key={s}>
                  <span lang="af">{s}</span>{" "}
                  <small>
                    {i === 0 ? "First lesson available" : "Planned"}
                  </small>
                </li>
              ))}
            </ol>
          </details>
        </>
      )}
      {screen === "parent" && (
        <section className="panel">
          <h1>{signedIn ? "Choose your explorer" : "Parent area"}</h1>
          {signedIn ? (
            <>
              <p>
                Choose an animal for each child. Each explorer keeps their own
                stars.
              </p>
              <div className="actions">
                {(["springbok", "meerkat"] as const).map((a) => (
                  <button
                    key={a}
                    className="primary"
                    disabled={busy}
                    onClick={() => choose(a)}
                  >
                    {a}
                  </button>
                ))}
              </div>
              <button
                className="quiet"
                disabled={busy}
                onClick={async () => {
                  const result = await family?.auth.signOut({ scope: "local" });
                  if (result?.error) setMessage("Sign-out failed. Try again.");
                }}
              >
                Sign out
              </button>
            </>
          ) : family ? (
            <form onSubmit={signIn}>
              <p>
                Use your existing Supabase parent email and password for this
                project.
              </p>
              <label>
                Email
                <input
                  type="email"
                  name="email"
                  autoComplete="username"
                  required
                />
              </label>
              <label>
                Password
                <input
                  type="password"
                  name="password"
                  autoComplete="current-password"
                  required
                />
              </label>
              <button className="primary" disabled={busy}>
                Sign in
              </button>
            </form>
          ) : (
            <p>
              Family sign-in is unavailable in this build. You can practise as a
              guest.
            </p>
          )}
        </section>
      )}
      {screen === "lesson" && (
        <section className="panel lesson">
          <p className="eyebrow">
            KLANKE · {step + 1} OF {cards.length}
          </p>
          <progress
            value={step}
            max={cards.length}
            aria-label="Lesson progress"
          />
          <div className="picture" aria-hidden="true">
            {card.picture}
          </div>
          <h1 ref={prompt} tabIndex={-1}>
            Which sound starts <em lang="af">{card.word}</em>?
          </h1>
          <p>
            <span lang="af">{card.word}</span> means {card.meaning}.
          </p>
          <button className="quiet" onClick={listen}>
            Hear the word
          </button>
          <small role="status">{audioHint}</small>
          <div className="choices">
            {card.choices.map((c) => (
              <button
                disabled={right}
                key={c}
                className={answer === c ? "chosen" : ""}
                onClick={() => setAnswer(c)}
              >
                {c}
              </button>
            ))}
          </div>
          <p role="status">
            {answer
              ? right
                ? "Mooi so! You found it."
                : "Try again. Say the word slowly."
              : "Choose a letter."}
          </p>
          {right && (
            <button className="primary" onClick={advance}>
              {step === cards.length - 1 ? "Finish lesson" : "Next word"}
            </button>
          )}
        </section>
      )}
      {screen === "finish" && (
        <section className="panel lesson">
          <div className="picture">⭐</div>
          <h1 ref={prompt} tabIndex={-1} lang="af">
            Mooi so!
          </h1>
          <p>You found the first sounds in all three words.</p>
          <p>
            {saved
              ? "Your explorer’s star is saved."
              : busy
                ? "Saving your star…"
                : !signedIn
                  ? "You finished your guest lesson."
                  : ""}
          </p>
          {message && learner && (
            <button className="quiet" disabled={busy} onClick={save}>
              Save again
            </button>
          )}
          <button
            className="primary"
            disabled={busy}
            onClick={() => change("map")}
          >
            Back to trail
          </button>
        </section>
      )}
      {message && <p role="alert">{message}</p>}
    </main>
  );
}
