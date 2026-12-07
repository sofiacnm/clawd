import { useEffect, useMemo, useRef, useState } from "react";

export function useTypewriter(text) {
  const [display, setDisplay] = useState("");
  const [done, setDone] = useState(false);
  const indexRef = useRef(0);
  const timerRef = useRef(null);

  useEffect(() => {
    setDisplay("");
    setDone(false);
    indexRef.current = 0;
    clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      indexRef.current += 1;
      setDisplay(text.slice(0, indexRef.current));
      if (indexRef.current >= text.length) {
        clearInterval(timerRef.current);
        setDone(true);
      }
    }, 28);
    return () => clearInterval(timerRef.current);
  }, [text]);

  const skip = () => {
    clearInterval(timerRef.current);
    setDisplay(text);
    setDone(true);
  };

  return [display, done, skip];
}

function BackButton({ onBack }) {
  if (!onBack) return null;
  return (
    <button
      type="button"
      className="back-btn"
      onClick={(e) => {
        e.stopPropagation();
        onBack();
      }}
      aria-label="Go back"
    >
      <span className="back-btn-glyph">&#9658;</span>
    </button>
  );
}

export function DialogueBox({ text, onAdvance, onBack }) {
  const [display, done, skip] = useTypewriter(text);
  return (
    <div
      className="box dialogue-box"
      onClick={() => {
        if (!done) skip();
        else onAdvance();
      }}
    >
      <BackButton onBack={onBack} />
      <p>{display}</p>
      <div className="advance-indicator">&#9658;</div>
    </div>
  );
}

const MIC_ERROR_MESSAGES = {
  "not-allowed": "Mic access blocked — allow microphone access in your browser and try again.",
  "service-not-allowed": "Mic access blocked — allow microphone access in your browser and try again.",
  "no-speech": "Didn't catch that — try speaking again.",
  "audio-capture": "No microphone found.",
};

export function useSpeechToText(onTranscript) {
  const [listening, setListening] = useState(false);
  const [error, setError] = useState(null);
  const recognitionRef = useRef(null);
  const supported =
    typeof window !== "undefined" && !!(window.SpeechRecognition || window.webkitSpeechRecognition);

  const toggle = () => {
    if (!supported) return;
    if (listening) {
      recognitionRef.current && recognitionRef.current.stop();
      return;
    }
    setError(null);
    const SpeechRecognitionImpl = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognitionImpl();
    recognition.lang = "en-US";
    recognition.interimResults = true;
    recognition.continuous = false;
    recognition.onresult = (e) => {
      const transcript = Array.from(e.results)
        .map((r) => r[0].transcript)
        .join("");
      onTranscript(transcript);
    };
    recognition.onend = () => setListening(false);
    recognition.onerror = (e) => {
      setListening(false);
      setError(MIC_ERROR_MESSAGES[e.error] || "Couldn't hear you — try typing instead.");
    };
    recognitionRef.current = recognition;
    try {
      recognition.start();
      setListening(true);
    } catch {
      setError("Couldn't start the mic — try typing instead.");
    }
  };

  useEffect(() => {
    return () => recognitionRef.current && recognitionRef.current.stop();
  }, []);

  return { listening, toggle, supported, error };
}

export function MicButton({ listening, onClick, supported }) {
  if (!supported) return null;
  return (
    <button
      type="button"
      className={`mic-btn${listening ? " listening" : ""}`}
      onClick={onClick}
      aria-label={listening ? "Stop recording" : "Speak your answer"}
    >
      {listening ? (
        <span className="mic-wave">
          <i />
          <i />
          <i />
          <i />
        </span>
      ) : (
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
          <path
            fill="currentColor"
            d="M12 15a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3Zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.92V21h2v-2.08A7 7 0 0 0 19 12h-2Z"
          />
        </svg>
      )}
    </button>
  );
}

export function InputBox({ text, placeholder, onSubmit, onBack }) {
  const [value, setValue] = useState("");
  const inputRef = useRef(null);
  const { listening, toggle, supported, error: micError } = useSpeechToText(setValue);

  useEffect(() => {
    const t = setTimeout(() => inputRef.current && inputRef.current.focus(), 50);
    return () => clearTimeout(t);
  }, []);

  const submit = () => {
    if (!value.trim()) {
      inputRef.current && inputRef.current.focus();
      return;
    }
    onSubmit(value.trim());
  };

  return (
    <div className="box input-box">
      <BackButton onBack={onBack} />
      {text && <p className="input-prompt">{text}</p>}
      <div className="input-row">
        <input
          ref={inputRef}
          type="text"
          value={value}
          placeholder={placeholder}
          maxLength={120}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") submit();
          }}
        />
        <MicButton listening={listening} onClick={toggle} supported={supported} />
        <button className="pixel-btn" onClick={submit}>SUBMIT</button>
      </div>
      {micError && <p className="mic-error">{micError}</p>}
    </div>
  );
}

export function ChoiceBox({ prompt, options, onSubmit, onBack }) {
  const [selected, setSelected] = useState(-1);
  return (
    <div className="box choice-box">
      <BackButton onBack={onBack} />
      <p className="choice-prompt">{prompt}</p>
      <div className="choice-list">
        {options.map((opt, i) => (
          <button
            key={opt}
            className={`choice-opt${selected === i ? " selected" : ""}`}
            onClick={() => setSelected(i)}
          >
            <span className="mark">{selected === i ? "[+]" : "[ ]"}</span>
            {opt}
          </button>
        ))}
      </div>
      <button
        className="pixel-btn"
        disabled={selected < 0}
        onClick={() => onSubmit(selected)}
      >
        SUBMIT
      </button>
    </div>
  );
}

export function YesNoBox({ text, onYes, onNo, onBack }) {
  return (
    <div className="box yesno-box">
      <BackButton onBack={onBack} />
      <p>{text}</p>
      <div className="yesno-buttons">
        <button className="btn-no" onClick={onNo}>NO</button>
        <button className="btn-yes" onClick={onYes}>YES</button>
      </div>
    </div>
  );
}

export function RainOverlay({ count = 50 }) {
  const drops = useMemo(
    () =>
      Array.from({ length: count }, () => ({
        left: Math.random() * 100,
        duration: 3 + Math.random() * 4,
        delay: Math.random() * 5,
      })),
    [count]
  );
  return (
    <div className="rain">
      {drops.map((d, i) => (
        <i
          key={i}
          style={{
            left: `${d.left}%`,
            animationDuration: `${d.duration}s`,
            animationDelay: `${d.delay}s`,
          }}
        />
      ))}
    </div>
  );
}
